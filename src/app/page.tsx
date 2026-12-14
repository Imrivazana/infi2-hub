import { Suspense } from "react";
import { redirect } from "next/navigation";
import HubApp from "@/hub/HubApp";
import { getCurrentUser } from "@/lib/session";

export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <Gate />
    </Suspense>
  );
}

async function Gate() {
  const user = await getCurrentUser();
  if (!user) redirect("/signin");
  return <HubApp email={user.email} />;
}

function Loading() {
  return (
    <main className="band graph min-h-dvh">
      <div className="wrap">
        <p className="muted">טוען את מרכז הקורס…</p>
      </div>
    </main>
  );
}
