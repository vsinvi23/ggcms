import { Suspense } from "react";
import { BookingFromQuery } from "./booking-from-query";
import { getDoctors, getTreatments } from "@/lib/data";

/** Server component: loads option lists from the data layer for the client form. */
export async function BookingPanel() {
  const [doctors, treatments] = await Promise.all([getDoctors(), getTreatments()]);
  return (
    <Suspense fallback={<p className="text-ink/70">Loading form…</p>}>
      <BookingFromQuery
        doctors={doctors.map((d) => ({ value: d.slug, label: d.name }))}
        treatments={treatments.map((t) => ({ value: t.slug, label: t.name }))}
      />
    </Suspense>
  );
}
