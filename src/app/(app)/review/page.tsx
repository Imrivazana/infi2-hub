import { Suspense } from "react";
import { ReviewView } from "@/views/ReviewView";

export const metadata = { title: "חזרה" };

export default function Page() {
  return (
    <Suspense>
      <ReviewView />
    </Suspense>
  );
}
