import "server-only";
import { env, features } from "./env";

export async function sendEmail(to: string, subject: string, text: string) {
  if (!features.email) throw new Error("Envio de e-mail não configurado");
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: env.EMAIL_FROM, to, subject, text }),
  });
  if (!response.ok) throw new Error(`Falha ao enviar e-mail (${response.status})`);
}
