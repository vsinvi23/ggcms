import { BookingForm } from "./booking-form";
import { getDoctors, getTreatments } from "@/lib/data";

/** Server component: loads option lists from the data layer for the client form. */
export async function BookingPanel({ defaultDoctor, defaultTreatment }: { defaultDoctor?: string; defaultTreatment?: string }) {
  const [doctors, treatments] = await Promise.all([getDoctors(), getTreatments()]);
  return (
    <BookingForm
      doctors={doctors.map((d) => ({ value: d.slug, label: d.name }))}
      treatments={treatments.map((t) => ({ value: t.slug, label: t.name }))}
      defaultDoctor={defaultDoctor}
      defaultTreatment={defaultTreatment}
    />
  );
}
