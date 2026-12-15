import { Check, Trash2 } from "lucide-react";
import { deleteTask, toggleTask } from "@/app/(app)/actions";
import { formatDay } from "@/lib/dates";

type Props = {
  task: { id: string; title: string; dueDate: string | null; priority: number; completedAt: Date | null };
  today: string;
};

const priorityLabel = ["", "Baixa", "Média", "Alta"];

export function TaskRow({ task, today }: Props) {
  const done = Boolean(task.completedAt);
  const overdue = !done && task.dueDate !== null && task.dueDate < today;
  return (
    <li className="flex items-center gap-1 px-2">
      <form action={toggleTask}>
        <input type="hidden" name="id" value={task.id} />
        <button
          aria-label={done ? `Reabrir: ${task.title}` : `Concluir: ${task.title}`}
          className="grid size-11 place-items-center"
        >
          <span className={`grid size-6 place-items-center rounded-full border-2 ${done ? "border-accent bg-accent text-accent-contrast" : "border-muted"}`}>
            {done && <Check className="size-4" aria-hidden="true" />}
          </span>
        </button>
      </form>
      <div className="min-w-0 flex-1 py-2">
        <p className={`truncate ${done ? "text-muted line-through" : ""}`}>{task.title}</p>
        {(task.dueDate || task.priority > 0) && (
          <p className={`text-xs ${overdue ? "text-danger" : "text-muted"}`}>
            {task.dueDate && (overdue ? "Atrasada · " : "") + formatDay(task.dueDate, "short")}
            {task.dueDate && task.priority > 0 && " · "}
            {task.priority > 0 && `Prioridade ${priorityLabel[task.priority].toLowerCase()}`}
          </p>
        )}
      </div>
      <form action={deleteTask}>
        <input type="hidden" name="id" value={task.id} />
        <button aria-label={`Excluir: ${task.title}`} className="grid size-11 place-items-center text-muted">
          <Trash2 className="size-4" aria-hidden="true" />
        </button>
      </form>
    </li>
  );
}
