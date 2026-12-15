/** Barras simples (CSS puro) com o valor também em texto, para leitura sem depender da cor. */
export function MiniBars({ rows, max }: { rows: { label: string; value: number; text: string }[]; max: number }) {
  return (
    <ul className="space-y-1.5">
      {rows.map((r) => (
        <li key={r.label} className="flex items-center gap-3 text-sm">
          <span className="w-14 shrink-0 text-muted">{r.label}</span>
          <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-surface-2" aria-hidden="true">
            <span className="block h-full rounded-full bg-accent" style={{ width: `${max > 0 ? Math.min(100, (r.value / max) * 100) : 0}%` }} />
          </span>
          <span className="w-16 shrink-0 text-right tabular-nums">{r.text}</span>
        </li>
      ))}
    </ul>
  );
}
