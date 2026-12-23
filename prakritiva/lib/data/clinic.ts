import type { ClinicLocation } from "@/types";

export const clinic = {
  name: "Sundar Arogyam",
  tagline: "Personalised Ayurvedic Care for Lasting Balance",
  phone: "+91 98765 43210",
  phoneHref: "tel:+919876543210",
  whatsappBase: "https://wa.me/919876543210",
  whatsappHref:
    "https://wa.me/919876543210?text=Hello%20Sundar%20Arogyam%2C%20I%20would%20like%20to%20book%20a%20consultation.",
  email: "sundararogyam@gmail.com",
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.sundararogyam.com",
  social: [
    { label: "Instagram", href: "https://instagram.com/" },
    { label: "Facebook", href: "https://facebook.com/" },
    { label: "YouTube", href: "https://youtube.com/" },
  ],
  stats: [
    { label: "Qualified doctors", value: "4" },
    { label: "Years of combined experience", value: "50+" },
    { label: "Treatments offered", value: "8" },
    { label: "Clinic locations", value: "2" },
  ],
  disclaimer:
    "Information on this website is educational and does not replace medical advice, diagnosis or treatment. Consult a qualified doctor before starting any therapy. Individual results vary.",
};

export const locations: ClinicLocation[] = [
  {
    id: "varanasi-lanka",
    slug: "lanka",
    name: "Sundar Arogyam Lanka",
    address: "B-12/45, Lanka Road, near BHU Singh Dwar, Lanka (placeholder address)",
    city: "Varanasi",
    phone: "+91 98765 43210",
    whatsapp: "919876543210",
    email: "sundararogyam@gmail.com",
    timings: ["Mon–Sat: 9:00 AM – 7:00 PM", "Sun: 10:00 AM – 1:00 PM"],
  },
  {
    id: "varanasi-sigra",
    slug: "sigra",
    name: "Sundar Arogyam Sigra",
    address: "27, Sigra Main Road, near Rathyatra Crossing, Sigra (placeholder address)",
    city: "Varanasi",
    phone: "+91 98765 43211",
    whatsapp: "919876543211",
    email: "sundararogyam@gmail.com",
    timings: ["Mon–Sat: 9:30 AM – 6:30 PM", "Sun: Closed"],
  },
];
