import { getSession } from "@/lib/session";

/** Exportação dos dados do próprio usuário (nunca inclui senha ou tokens). */
export async function GET() {
  const session = await getSession();
  if (!session) return Response.json({ error: "Não autenticado" }, { status: 401 });
  const { name, email, timezone, createdAt } = session.user;
  return Response.json(
    { exportedAt: new Date().toISOString(), profile: { name, email, timezone, createdAt } },
    {
      headers: {
        "Content-Disposition": 'attachment; filename="neverlate-dados.json"',
        "Cache-Control": "no-store",
      },
    },
  );
}
