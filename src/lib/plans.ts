/** Limites por plano. Só o gratuito existe; não há cobrança implementada. */
export const PLANS = {
  free: { label: "Gratuito", assistantPerDay: 30 },
} as const;

export type PlanId = keyof typeof PLANS;
export const planOf = (value: string | null | undefined) => PLANS[(value as PlanId) in PLANS ? (value as PlanId) : "free"];
export const TODAY_WIDGETS = [
  { key: "compromissos", label: "Compromissos" },
  { key: "tarefas", label: "Tarefas de hoje" },
  { key: "habitos", label: "Hábitos" },
  { key: "inbox", label: "Inbox" },
] as const;
