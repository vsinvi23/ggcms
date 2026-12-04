import { z } from "zod";

export const appointmentSchema = z.object({
  name: z.string().trim().min(2, "Please enter your full name").max(100),
  phone: z.string().trim().regex(/^(\+91[\s-]?)?[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number"),
  email: z.string().trim().email("Enter a valid email address"),
  preferredDoctor: z.string().optional(),
  preferredTreatment: z.string().optional(),
  preferredDate: z.string().min(1, "Choose a preferred date").refine(
    (v) => new Date(v) >= new Date(new Date().toDateString()),
    "Date cannot be in the past",
  ),
  preferredTime: z.string().min(1, "Choose a preferred time"),
  consultationType: z.enum(["in-clinic", "online"], { errorMap: () => ({ message: "Select a consultation type" }) }),
  message: z.string().max(1000, "Keep your message under 1000 characters").optional(),
  consent: z.literal(true, { errorMap: () => ({ message: "Please provide consent to be contacted" }) }),
});

export type AppointmentInput = z.infer<typeof appointmentSchema>;
