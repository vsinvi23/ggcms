import { BookingForm } from "./booking-form";
import { getTreatments } from "@/lib/data";

/** Server component: passes the treatment list to the client form. */
export async function BookingPanel() {
  const treatments = await getTreatments();
  return <BookingForm treatments={treatments.map((t) => ({ value: t.slug, label: t.name }))} />;
}
