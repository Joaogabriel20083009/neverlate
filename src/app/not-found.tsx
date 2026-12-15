import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-center">
      <h1 className="text-2xl font-semibold">Página não encontrada</h1>
      <Link href="/" className="btn btn-primary">Voltar ao início</Link>
    </main>
  );
}
