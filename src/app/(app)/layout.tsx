import { Suspense, type ReactNode } from "react";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/shell/AppShell";
import { HubProvider } from "@/lib/hub/store";
import { getCurrentUser } from "@/lib/session";

// Every screen of the hub sits behind sign-in. The session is read at request
// time, so it streams in behind a Suspense boundary; the shell's skeleton is
// what prerenders.
export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<ShellSkeleton />}>
      <Gate>{children}</Gate>
    </Suspense>
  );
}

async function Gate({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/signin");
  return (
    <HubProvider email={user.email}>
      <AppShell>{children}</AppShell>
    </HubProvider>
  );
}

function ShellSkeleton() {
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[248px_minmax(0,1fr)]" aria-busy="true">
      <div className="hidden border-e border-line bg-surface lg:block" />
      <div className="p-6 lg:p-8">
        <div className="h-8 w-40 rounded-lg bg-surface-2" />
        <div className="mt-6 h-64 rounded-[22px] bg-surface-2" />
      </div>
    </div>
  );
}
