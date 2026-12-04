import type { FAQ, Testimonial } from "@/types";

/** Placeholder sample entries only. Replace with consented, real patient reviews. */
export const testimonials: Testimonial[] = [
  { id: "t1", name: "Sample patient A", location: "Varanasi", quote: "Placeholder: the doctor listened carefully and explained each step of the plan clearly.", context: "Consultation", isPlaceholder: true },
  { id: "t2", name: "Sample patient B", location: "Varanasi", quote: "Placeholder: the clinic was calm and the staff were attentive and respectful.", context: "External therapy", isPlaceholder: true },
  { id: "t3", name: "Sample patient C", location: "Online", quote: "Placeholder: the online consultation was easy to schedule and well organised.", context: "Online consultation", isPlaceholder: true },
];

export const faqs: FAQ[] = [
  { id: "f1", category: "Consultation", question: "What happens in the first consultation?", answer: "Your doctor reviews your history, symptoms, diet and routine, examines you, and discusses a personalised plan. Please bring previous reports and a list of current medicines." },
  { id: "f2", category: "Consultation", question: "Can I consult online?", answer: "Yes. Selected doctors offer online consultations by video call. Some therapies require an in-clinic visit." },
  { id: "f3", category: "Treatments", question: "Are Ayurvedic treatments safe?", answer: "Therapies are doctor-supervised after assessment. Some are not suitable in pregnancy, acute illness or certain conditions, so full disclosure of your health history is important." },
  { id: "f4", category: "Treatments", question: "How many sessions will I need?", answer: "It depends on your concern and the therapy. Your doctor will outline a typical course and review it as you progress. Results vary between individuals." },
  { id: "f5", category: "Medicines", question: "Can I continue my current medicines?", answer: "Do not stop or change prescribed medicines without advising your physician. Share all medicines with your Ayurvedic doctor so care can be coordinated." },
  { id: "f6", category: "Booking", question: "How do I book or reschedule?", answer: "Use the booking form, call us or message us on WhatsApp. Our team will confirm your slot by phone." },
  { id: "f7", category: "Booking", question: "Do you guarantee results?", answer: "No. Ayurveda supports health and wellbeing, but no clinic can guarantee outcomes. We aim to give honest, personalised guidance." },
  { id: "f8", category: "Payments", question: "How is pricing decided?", answer: "Consultation fees are listed on doctor profiles. Therapy pricing depends on the plan; use Request pricing and our team will share details." },
];
