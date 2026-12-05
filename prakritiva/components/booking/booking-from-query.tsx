"use client";

import { useSearchParams } from "next/navigation";
import { BookingForm } from "./booking-form";

type Option = { value: string; label: string };

/** Reads ?doctor= and ?treatment= in the browser, so the page itself stays fully static. */
export function BookingFromQuery({ doctors, treatments }: { doctors: Option[]; treatments: Option[] }) {
  const params = useSearchParams();
  const doctor = params.get("doctor") ?? undefined;
  const treatment = params.get("treatment") ?? undefined;
  return (
    <BookingForm
      key={`${doctor}-${treatment}`}
      doctors={doctors}
      treatments={treatments}
      defaultDoctor={doctors.some((d) => d.value === doctor) ? doctor : undefined}
      defaultTreatment={treatments.some((t) => t.value === treatment) ? treatment : undefined}
    />
  );
}
