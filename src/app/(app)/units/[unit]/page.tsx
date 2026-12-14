import { Suspense } from "react";
import { notFound } from "next/navigation";
import { U } from "@/content/course";
import { UnitView } from "@/views/UnitView";

export function generateStaticParams() {
  return U.map((u) => ({ unit: String(u.n) }));
}

export async function generateMetadata({ params }: PageProps<"/units/[unit]">) {
  const { unit } = await params;
  const u = U[Number(unit) - 1];
  return { title: u ? `יחידה ${u.n} · ${u.t}` : "יחידה" };
}

export default async function Page({ params }: PageProps<"/units/[unit]">) {
  const { unit } = await params;
  const n = Number(unit);
  if (!U[n - 1]) notFound();
  return (
    <Suspense>
      <UnitView n={n} />
    </Suspense>
  );
}
