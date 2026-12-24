import type { FAQ } from "@/types";

// Contact details below are placeholders. Replace with confirmed clinic details before launch.
export const clinic = {
  name: "Sundar Arogyam",
  fullName: "Sundar Arogyam Clinic",
  tagline: "Ayurveda & Panchakarma Centre",
  services: "Ayurveda | Panchakarma | Diet & Lifestyle Care",
  phone: "+91 98765 43210",
  phoneHref: "tel:+919876543210",
  whatsappBase: "https://wa.me/919876543210",
  whatsappHref:
    "https://wa.me/919876543210?text=Hello%20Sundar%20Arogyam%2C%20I%20would%20like%20to%20book%20a%20consultation.",
  email: "sundararogyam@gmail.com",
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL ?? "https://sundararogyam.com",
  address: "Address to be confirmed",
  hours: "Timings to be confirmed",
  disclaimer:
    "Information on this website is for general educational purposes and does not replace an individual consultation, diagnosis or treatment plan. Results vary from person to person. Ayurvedic medicines and procedures may have risks, side effects or interactions and should be used only under qualified professional guidance. Do not stop or change prescribed medicines without speaking to the prescribing clinician. In an emergency, seek immediate medical care.",
  philosophy:
    "Our approach places a strong emphasis on healthy lifestyle practices, individualised diet and daily-routine guidance, Panchakarma therapies when appropriate, and supportive natural wellness measures. We support the body's natural healing capacity and promote long-term wellbeing. Medicines are considered thoughtfully and used judiciously when clinically indicated. Every care plan is individualised after assessment by a qualified practitioner.",
  safeCare:
    "Natural therapies and lifestyle measures do not replace necessary medical treatment. Patients should not stop, reduce or substitute prescribed medicines without consulting the clinician responsible for their care. Panchakarma and other procedures are offered only when clinically suitable and within the practitioner's qualifications.",
  intro:
    "Welcome to Sundar Arogyam, Ayurveda & Panchakarma Centre. We aim to provide individualised Ayurvedic consultation and traditional wellness therapies with a focus on holistic assessment, healthy daily routines and patient education. Our approach is tailored to each person's needs, with attention to safety and coordination with other medical care whenever required.",
  stats: [] as { label: string; value: string }[],
};

export const faqs: FAQ[] = [
  { id: "f1", category: "Consultation", question: "What happens in the first consultation?", answer: "A qualified Ayurvedic physician reviews your history, symptoms, current medicines, diet, routine and sleep, and may examine you. Please bring previous reports and a list of the medicines you take." },
  { id: "f2", category: "Consultation", question: "Do I need a referral from another doctor?", answer: "No referral is needed for an Ayurvedic consultation. If your concern needs medical tests or specialist care, your physician will advise you." },
  { id: "f3", category: "Treatments", question: "Are Panchakarma therapies suitable for everyone?", answer: "No. Panchakarma and allied procedures are chosen only after an in-person assessment. Suitability, preparation, contraindications and aftercare vary from person to person." },
  { id: "f4", category: "Treatments", question: "Will I need to stop my current medicines?", answer: "Do not stop or change prescribed medicines without speaking to the clinician responsible for your care. Share all your medicines with us so your plan can be coordinated." },
  { id: "f5", category: "Results", question: "Can Ayurveda guarantee results?", answer: "No. Results vary, and no clinic can guarantee outcomes. Natural therapies and lifestyle measures support wellbeing alongside, not in place of, necessary medical treatment." },
  { id: "f6", category: "Booking", question: "How do I book an appointment?", answer: "Use the booking form, call us or message us on WhatsApp. Our team will confirm your appointment." },
];
