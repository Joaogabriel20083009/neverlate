import type { LucideIcon } from "lucide-react";

export function ComingSoon({ Icon, text }: { Icon: LucideIcon; text: string }) {
  return (
    <div className="card flex flex-col items-center gap-3 px-6 py-14 text-center">
      <Icon className="size-9 text-accent" aria-hidden="true" />
      <p className="font-semibold">Chega na próxima fase</p>
      <p className="max-w-sm text-sm text-muted">{text}</p>
    </div>
  );
}
