export function PageHeader({ title, eyebrow }: { title: string; eyebrow?: string }) {
  return (
    <header className="mb-10 mt-2">
      {eyebrow && <p className="mb-1.5 text-sm text-muted first-letter:uppercase">{eyebrow}</p>}
      <h1 className="text-[2.5rem] font-semibold leading-tight tracking-[-0.045em]">{title}</h1>
    </header>
  );
}
