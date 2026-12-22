"use client";

import Link from "next/link";
import { useState } from "react";
import { clinic } from "@/lib/data/clinic";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/primitives";
import { appointmentSchema, type AppointmentInput } from "@/lib/validation";

type Option = { value: string; label: string };
type Props = { doctors: Option[]; treatments: Option[]; defaultDoctor?: string; defaultTreatment?: string };

const field =
  "mt-1 w-full rounded-xl border border-primary/25 bg-white px-4 py-3 text-base text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold";

function Field({ label, error, children, id }: { label: string; error?: string; children: React.ReactNode; id: string }) {
  return (
    <div>
      <label htmlFor={id} className="text-sm font-semibold text-primary">{label}</label>
      {children}
      {error && <p id={`${id}-error`} role="alert" className="mt-1 text-sm text-danger">{error}</p>}
    </div>
  );
}

export function BookingForm({ doctors, treatments, defaultDoctor, defaultTreatment }: Props) {
  const [status, setStatus] = useState<"idle" | "success" | "error">("idle");
  const {
    register, handleSubmit, reset, formState: { errors, isSubmitting },
  } = useForm<AppointmentInput>({
    resolver: zodResolver(appointmentSchema),
    defaultValues: { preferredDoctor: defaultDoctor ?? "", preferredTreatment: defaultTreatment ?? "", consultationType: "in-clinic" },
  });
  const today = new Date().toISOString().split("T")[0];

  async function onSubmit(values: AppointmentInput) {
    setStatus("idle");
    try {
      // Static site: no server. If a form-service URL is configured (e.g. Formspree) post there;
      // otherwise hand the request over to WhatsApp with the details prefilled.
      const endpoint = process.env.NEXT_PUBLIC_FORM_ENDPOINT;
      if (endpoint) {
        const res = await fetch(endpoint, {
          method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(values),
        });
        if (!res.ok) throw new Error("failed");
      } else {
        const lines = [
          "Appointment request — Sundar Arogyam",
          `Name: ${values.name}`, `Phone: ${values.phone}`, `Email: ${values.email}`,
          `Type: ${values.consultationType}`,
          `Doctor: ${doctors.find((d) => d.value === values.preferredDoctor)?.label ?? "No preference"}`,
          `Treatment: ${treatments.find((t) => t.value === values.preferredTreatment)?.label ?? "Not sure yet"}`,
          `Date: ${values.preferredDate}`, `Time: ${values.preferredTime}`,
          ...(values.message ? [`Message: ${values.message}`] : []),
        ];
        window.open(`${clinic.whatsappBase}?text=${encodeURIComponent(lines.join("\n"))}`, "_blank", "noopener,noreferrer");
      }
      setStatus("success");
      reset();
    } catch {
      setStatus("error");
    }
  }

  if (status === "success") {
    return (
      <div role="status" className="rounded-card border border-trust/30 bg-trust/10 p-8 text-center">
        <CheckCircle2 aria-hidden className="mx-auto h-10 w-10 text-trust" />
        <h3 className="mt-3 font-serif text-2xl text-primary">Request received</h3>
        <p className="mt-2 text-ink/85">
          {process.env.NEXT_PUBLIC_FORM_ENDPOINT
            ? "Thank you. Our team will contact you shortly to confirm your appointment."
            : "WhatsApp has opened with your details. Please press Send to share your request; our team will then confirm your appointment."}
        </p>
        <Button variant="secondary" className="mt-5" onClick={() => setStatus("idle")}>Make another request</Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-4 sm:grid-cols-2" aria-label="Appointment request form">
      <Field id="name" label="Full name *" error={errors.name?.message}>
        <input id="name" autoComplete="name" className={field} aria-invalid={!!errors.name} aria-describedby={errors.name ? "name-error" : undefined} {...register("name")} />
      </Field>
      <Field id="phone" label="Phone *" error={errors.phone?.message}>
        <input id="phone" type="tel" autoComplete="tel" inputMode="tel" className={field} aria-invalid={!!errors.phone} aria-describedby={errors.phone ? "phone-error" : undefined} {...register("phone")} />
      </Field>
      <Field id="email" label="Email *" error={errors.email?.message}>
        <input id="email" type="email" autoComplete="email" className={field} aria-invalid={!!errors.email} aria-describedby={errors.email ? "email-error" : undefined} {...register("email")} />
      </Field>
      <Field id="consultationType" label="Consultation type *" error={errors.consultationType?.message}>
        <select id="consultationType" className={field} {...register("consultationType")}>
          <option value="in-clinic">In-clinic</option>
          <option value="online">Online</option>
        </select>
      </Field>
      <Field id="preferredDoctor" label="Preferred doctor">
        <select id="preferredDoctor" className={field} {...register("preferredDoctor")}>
          <option value="">No preference</option>
          {doctors.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
        </select>
      </Field>
      <Field id="preferredTreatment" label="Preferred treatment">
        <select id="preferredTreatment" className={field} {...register("preferredTreatment")}>
          <option value="">Not sure yet</option>
          {treatments.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
        </select>
      </Field>
      <Field id="preferredDate" label="Preferred date *" error={errors.preferredDate?.message}>
        <input id="preferredDate" type="date" min={today} className={field} aria-invalid={!!errors.preferredDate} aria-describedby={errors.preferredDate ? "preferredDate-error" : undefined} {...register("preferredDate")} />
      </Field>
      <Field id="preferredTime" label="Preferred time *" error={errors.preferredTime?.message}>
        <select id="preferredTime" className={field} {...register("preferredTime")}>
          <option value="">Select a time</option>
          <option>Morning (9 AM – 12 PM)</option>
          <option>Afternoon (12 PM – 4 PM)</option>
          <option>Evening (4 PM – 7 PM)</option>
        </select>
      </Field>
      <div className="sm:col-span-2">
        <Field id="message" label="Message (optional)" error={errors.message?.message}>
          <textarea id="message" rows={4} className={field} {...register("message")} />
        </Field>
      </div>
      <div className="sm:col-span-2">
        <label className="flex items-start gap-3 text-sm text-ink">
          <input type="checkbox" className="mt-1 h-5 w-5 accent-[#1F4D3A]" aria-describedby={errors.consent ? "consent-error" : undefined} {...register("consent")} />
          <span>I agree to be contacted about my appointment and accept the <Link href="/privacy-policy" className="underline">Privacy Policy</Link>. *</span>
        </label>
        {errors.consent && <p id="consent-error" role="alert" className="mt-1 text-sm text-danger">{errors.consent.message}</p>}
      </div>
      {status === "error" && (
        <p role="alert" className="sm:col-span-2 rounded-xl bg-danger/10 p-3 text-sm text-danger">
          Something went wrong. Please try again or call us directly.
        </p>
      )}
      <div className="sm:col-span-2">
        <Button type="submit" size="lg" disabled={isSubmitting} className="w-full sm:w-auto">
          {isSubmitting ? (<><Loader2 aria-hidden className="h-4 w-4 animate-spin" /> Sending…</>) : process.env.NEXT_PUBLIC_FORM_ENDPOINT ? "Request Appointment" : "Request via WhatsApp"}
        </Button>
        <p className="mt-3 text-xs text-ink/70">This is a request, not a confirmed booking. Do not use this form for emergencies.</p>
      </div>
    </form>
  );
}
