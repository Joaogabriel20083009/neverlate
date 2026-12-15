export function PageHeader({ title, eyebrow }: { title: string; eyebrow?: string }) {
  return (
    <header className="mb-6">
      {eyebrow && <p className="text-sm font-medium text-muted first-letter:uppercase">{eyebrow}</p>}
      <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
    </header>
  );
}
