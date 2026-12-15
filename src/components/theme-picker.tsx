"use client";
import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";

const options = [
  { value: "light", label: "Claro", Icon: Sun },
  { value: "dark", label: "Escuro", Icon: Moon },
  { value: "system", label: "Automático", Icon: Monitor },
];

const subscribe = () => () => {};

export function ThemePicker() {
  const { theme, setTheme } = useTheme();
  // No servidor o tema é desconhecido; evita divergência na hidratação.
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);

  return (
    <div role="group" aria-label="Tema" className="grid grid-cols-3 gap-1 rounded-2xl bg-surface-2 p-1">
      {options.map(({ value, label, Icon }) => {
        const active = mounted && theme === value;
        return (
          <button
            key={value}
            type="button"
            aria-pressed={active}
            onClick={() => setTheme(value)}
            className={`flex min-h-11 items-center justify-center gap-2 rounded-xl text-sm font-medium ${active ? "bg-surface shadow-sm" : "text-muted"}`}
          >
            <Icon className="size-4" aria-hidden="true" />
            {label}
          </button>
        );
      })}
    </div>
  );
}
