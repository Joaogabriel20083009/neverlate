import { bigint, boolean, date, index, integer, pgTable, smallint, text, timestamp, unique } from "drizzle-orm/pg-core";

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () =>
  timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date());

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  /** Fuso IANA. Instantes são gravados em UTC e exibidos neste fuso. */
  timezone: text("timezone").notNull().default("America/Sao_Paulo"),
  /** Plano de uso (limites em src/lib/plans.ts). Não é editável pelo usuário. */
  plan: text("plan").notNull().default("free"),
  /** Blocos do painel Hoje que o usuário escondeu, separados por vírgula. */
  todayHidden: text("today_hidden").notNull().default(""),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

const userId = () =>
  text("user_id").notNull().references(() => user.id, { onDelete: "cascade" });

export const session = pgTable("session", {
  id: text("id").primaryKey(),
  userId: userId(),
  token: text("token").notNull().unique(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [index("session_user_id_idx").on(t.userId)]);

export const account = pgTable("account", {
  id: text("id").primaryKey(),
  userId: userId(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
  scope: text("scope"),
  password: text("password"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [index("account_user_id_idx").on(t.userId)]);

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [index("verification_identifier_idx").on(t.identifier)]);

/** Limite de tentativas no banco: na Vercel a memória não é compartilhada. */
export const rateLimit = pgTable("rate_limit", {
  id: text("id").primaryKey(),
  key: text("key").notNull().unique(),
  count: integer("count").notNull(),
  lastRequest: bigint("last_request", { mode: "number" }).notNull(),
});

/* ---------- Fase 2: organização ---------- */

export const area = pgTable("area", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  userId: userId(),
  name: text("name").notNull(),
  createdAt: createdAt(),
}, (t) => [index("area_user_id_idx").on(t.userId)]);

export const taskList = pgTable("task_list", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  userId: userId(),
  areaId: text("area_id").references(() => area.id, { onDelete: "set null" }),
  name: text("name").notNull(),
  createdAt: createdAt(),
}, (t) => [index("task_list_user_id_idx").on(t.userId)]);

export const task = pgTable("task", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  userId: userId(),
  listId: text("list_id").references(() => taskList.id, { onDelete: "set null" }),
  title: text("title").notNull(),
  /** Data civil (AAAA-MM-DD), sem fuso: "vence dia 20" vale em qualquer lugar. */
  dueDate: date("due_date", { mode: "string" }),
  /** 0 nenhuma, 1 baixa, 2 média, 3 alta */
  priority: integer("priority").notNull().default(0),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  createdAt: createdAt(),
}, (t) => [index("task_user_id_idx").on(t.userId, t.completedAt)]);

export const calendarEvent = pgTable("calendar_event", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  userId: userId(),
  title: text("title").notNull(),
  location: text("location"),
  startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
  endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
  /** UID do iCalendar, para importar o mesmo arquivo de novo sem duplicar. Nulo em eventos criados aqui. */
  uid: text("uid"),
  createdAt: createdAt(),
}, (t) => [
  index("calendar_event_user_start_idx").on(t.userId, t.startsAt),
  unique("calendar_event_user_uid_uq").on(t.userId, t.uid),
]);

export const inboxItem = pgTable("inbox_item", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  userId: userId(),
  text: text("text").notNull(),
  createdAt: createdAt(),
}, (t) => [index("inbox_item_user_id_idx").on(t.userId)]);

/* ---------- Fase 3: rotina ---------- */

export const habit = pgTable("habit", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  userId: userId(),
  name: text("name").notNull(),
  createdAt: createdAt(),
}, (t) => [index("habit_user_id_idx").on(t.userId)]);

export const habitLog = pgTable("habit_log", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  userId: userId(),
  habitId: text("habit_id").notNull().references(() => habit.id, { onDelete: "cascade" }),
  /** Dia civil no fuso do usuário. */
  day: date("day", { mode: "string" }).notNull(),
}, (t) => [unique("habit_log_habit_day_uq").on(t.habitId, t.day), index("habit_log_user_day_idx").on(t.userId, t.day)]);

export const goal = pgTable("goal", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  userId: userId(),
  title: text("title").notNull(),
  targetDate: date("target_date", { mode: "string" }),
  /** 0 a 100 */
  progress: integer("progress").notNull().default(0),
  createdAt: createdAt(),
}, (t) => [index("goal_user_id_idx").on(t.userId)]);

export const sleepLog = pgTable("sleep_log", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  userId: userId(),
  /** Dia civil em que a pessoa acordou. Uma noite por dia. */
  day: date("day", { mode: "string" }).notNull(),
  minutes: integer("minutes").notNull(),
  /** 1 a 5 */
  quality: smallint("quality"),
}, (t) => [unique("sleep_log_user_day_uq").on(t.userId, t.day)]);

export const focusSession = pgTable("focus_session", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  userId: userId(),
  /** Dia civil em que a sessão foi registrada. */
  day: date("day", { mode: "string" }).notNull(),
  minutes: integer("minutes").notNull(),
  label: text("label"),
  createdAt: createdAt(),
}, (t) => [index("focus_session_user_day_idx").on(t.userId, t.day)]);

/* ---------- Fase 4: compartilhamento ---------- */

/** Link público que mostra só os horários ocupados (nunca títulos). Um link ativo por usuário. */
export const shareLink = pgTable("share_link", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  userId: userId().unique(),
  token: text("token").notNull().unique(),
  createdAt: createdAt(),
});

/* ---------- Fase 5/6: assistente e limites ---------- */

/** Mensagens ao assistente por dia (para o limite do plano). Não guarda o conteúdo das conversas. */
export const assistantUsage = pgTable("assistant_usage", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  userId: userId(),
  day: date("day", { mode: "string" }).notNull(),
  count: integer("count").notNull().default(0),
}, (t) => [unique("assistant_usage_user_day_uq").on(t.userId, t.day)]);
