import "server-only";
import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { sendEmail } from "./email";
import { env, features } from "./env";
import { DEFAULT_TIMEZONE, isValidTimezone } from "./timezone";

function assertTimezone(data: Record<string, unknown>) {
  if (data.timezone !== undefined && !isValidTimezone(data.timezone)) {
    throw new APIError("BAD_REQUEST", { message: "Fuso horário inválido" });
  }
}

export const auth = betterAuth({
  appName: "NeverLate",
  baseURL: env.BETTER_AUTH_URL,
  // Aceita os endereços do próprio projeto na Vercel (alias e URL de cada deploy).
  trustedOrigins: ["https://neverlate-*-joo13.vercel.app", "https://neverlate-chi.vercel.app"],
  secret: env.BETTER_AUTH_SECRET,
  database: drizzleAdapter(db, { provider: "pg", schema }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 10,
    maxPasswordLength: 128,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: features.email
      ? async ({ user, url }) => {
          await sendEmail(
            user.email,
            "Redefina sua senha da NeverLate",
            `Para criar uma nova senha, abra: ${url}\n\nSe não foi você, ignore este e-mail.`,
          );
        }
      : undefined,
  },
  socialProviders: features.google
    ? { google: { clientId: env.GOOGLE_CLIENT_ID!, clientSecret: env.GOOGLE_CLIENT_SECRET! } }
    : {},
  user: {
    additionalFields: {
      timezone: { type: "string", required: false, defaultValue: DEFAULT_TIMEZONE, input: true },
    },
    deleteUser: { enabled: true },
  },
  databaseHooks: {
    user: {
      create: { before: async (user) => assertTimezone(user) },
      update: { before: async (user) => assertTimezone(user) },
    },
  },
  rateLimit: { storage: "database" },
  plugins: [nextCookies()], // precisa ser o último
});
