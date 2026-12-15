import { Plus } from "lucide-react";

/** Campo de uma linha com botão, usado para criar rápido. */
export function QuickAdd({ action, name, label, placeholder, maxLength = 200, children }: {
  action: (data: FormData) => Promise<void>;
  name: string;
  label: string;
  placeholder: string;
  maxLength?: number;
  children?: React.ReactNode;
}) {
  return (
    <form action={action} className="space-y-2">
      <div className="flex gap-2">
        <input name={name} required maxLength={maxLength} aria-label={label} placeholder={placeholder} className="field flex-1" />
        <button aria-label={`Adicionar: ${label}`} className="btn btn-primary !px-0 w-12"><Plus className="size-5" aria-hidden="true" /></button>
      </div>
      {children}
    </form>
  );
}
