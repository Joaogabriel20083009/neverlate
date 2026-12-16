export function PageHeader({ title, eyebrow }: { title: string; eyebrow?: string }) {
  return (
    <header className="mb-6">
      {eyebrow && <p className="text-sm font-medium text-muted first-letter:uppercase">{eyebrow}</p>}
      <h1 className="text-4xl font-semibold tracking-[-0.04em]">{title}</h1>
    </header>
  );
}
