import { AppNav } from "@/components/app-nav";
import { requireUser } from "@/lib/session";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  await requireUser();
  return (
    <>
      <AppNav />
      <main className="px-5 pb-28 pt-[max(2.5rem,env(safe-area-inset-top))] md:ml-60 md:px-10 md:pb-16 md:pt-14">
        <div className="mx-auto max-w-2xl">{children}</div>
      </main>
    </>
  );
}
