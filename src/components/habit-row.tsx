import { Trash2 } from "lucide-react";
import { deleteHabit, toggleHabitDay } from "@/app/(app)/actions-routine";
import { formatDay } from "@/lib/dates";

type Props = { habit: { id: string; name: string }; days: string[]; done: ReadonlySet<string>; streak: number; compact?: boolean };

/** Uma linha de hábito com os últimos dias; cada bolinha marca ou desmarca o dia. */
export function HabitRow({ habit, days, done, streak, compact }: Props) {
  return (
    <li className="px-4 py-3">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate font-medium">{habit.name}</p>
          <p className="text-xs text-muted">Sequência: {streak} {streak === 1 ? "dia" : "dias"}</p>
        </div>
        {!compact && (
          <form action={deleteHabit}>
            <input type="hidden" name="id" value={habit.id} />
            <button aria-label={`Excluir hábito: ${habit.name}`} className="grid size-11 place-items-center text-muted">
              <Trash2 className="size-4" aria-hidden="true" />
            </button>
          </form>
        )}
      </div>
      <ul className="mt-2 flex justify-between gap-1">
        {days.map((day) => {
          const isDone = done.has(day);
          return (
            <li key={day}>
              <form action={toggleHabitDay}>
                <input type="hidden" name="id" value={habit.id} />
                <input type="hidden" name="day" value={day} />
                <button
                  aria-label={`${isDone ? "Desmarcar" : "Marcar"} ${habit.name} em ${formatDay(day, "short")}`}
                  className="grid size-11 place-items-center"
                >
                  <span className={`size-7 rounded-full border-2 ${isDone ? "border-accent bg-accent" : "border-line"}`} />
                </button>
              </form>
            </li>
          );
        })}
      </ul>
    </li>
  );
}
