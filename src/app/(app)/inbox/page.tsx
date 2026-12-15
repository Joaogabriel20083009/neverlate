import { desc, eq } from "drizzle-orm";
import { ListPlus, Trash2 } from "lucide-react";
import type { Metadata } from "next";
import { addInboxItem, deleteInboxItem, inboxToTask } from "../actions";
import { PageHeader } from "@/components/page-header";
import { QuickAdd } from "@/components/quick-add";
import { db } from "@/db";
import { inboxItem } from "@/db/schema";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Inbox" };

export default async function InboxPage() {
  const user = await requireUser();
  const items = await db.select().from(inboxItem).where(eq(inboxItem.userId, user.id)).orderBy(desc(inboxItem.createdAt));
  return (
    <>
      <PageHeader title="Inbox" />
      <div className="space-y-5">
        <QuickAdd action={addInboxItem} name="text" maxLength={500} label="Anotação" placeholder="Anote agora, organize depois" />
        {items.length === 0 ? (
          <p className="card p-6 text-center text-muted">Inbox vazia.</p>
        ) : (
          <ul className="card divide-y divide-line">
            {items.map((item) => (
              <li key={item.id} className="flex items-center gap-1 px-4">
                <p className="min-w-0 flex-1 break-words py-3">{item.text}</p>
                <form action={inboxToTask}>
                  <input type="hidden" name="id" value={item.id} />
                  <button aria-label={`Virar tarefa: ${item.text}`} className="grid size-11 place-items-center text-accent">
                    <ListPlus className="size-5" aria-hidden="true" />
                  </button>
                </form>
                <form action={deleteInboxItem}>
                  <input type="hidden" name="id" value={item.id} />
                  <button aria-label={`Excluir: ${item.text}`} className="grid size-11 place-items-center text-muted">
                    <Trash2 className="size-4" aria-hidden="true" />
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
