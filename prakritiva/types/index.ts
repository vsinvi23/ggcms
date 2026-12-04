export type ConsultationMode = "in-clinic" | "online";
export type ImageKey = "herbs" | "room" | "doctor-a" | "doctor-b" | "therapy" | "oils" | "mortar" | "lotus" | "diya";

export interface ClinicLocation {
  id: string;
  slug: string;
  name: string;
  address: string;
  city: string;
  phone: string;
  whatsapp: string;
  email: string;
  timings: string[];
}

export interface Testimonial {
  id: string;
  name: string;
  location: string;
  quote: string;
  context: string;
  /** Placeholder entries must be replaced with consented, real patient reviews. */
  isPlaceholder: boolean;
}

export interface Doctor {
  slug: string;
  name: string;
  qualification: string;
  registrationNumber: string;
  specializations: string[];
  conditionSlugs: string[];
  treatmentSlugs: string[];
  articleSlugs: string[];
  yearsExperience: number;
  education: string[];
  languages: string[];
  modes: ConsultationMode[];
  locationId: string;
  consultationFee: string;
  availability: string[];
  availableToday: boolean;
  bio: string;
  image: ImageKey;
  reviews: Testimonial[];
}

export interface Treatment {
  slug: string;
  name: string;
  sanskritName: string;
  summary: string;
  category: string;
  concerns: string[];
  suitableFor: string[];
  sessionSteps: string[];
  duration: string;
  durationBucket: "under-1-hour" | "1-2-hours" | "multi-day";
  course: string;
  preparation: string[];
  safety: string[];
  price: string | null;
  locationIds: string[];
  doctorSlugs: string[];
  articleSlugs: string[];
  image: ImageKey;
}

export interface Condition {
  slug: string;
  name: string;
  summary: string;
  symptoms: string[];
  approach: string;
  treatmentSlugs: string[];
  doctorSlugs: string[];
  articleSlugs: string[];
  icon: "bone" | "leaf" | "sparkles" | "moon" | "activity" | "flower" | "wind" | "heart";
}

export interface ArticleSection {
  id: string;
  heading: string;
  paragraphs: string[];
}

export interface Article {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  featured: boolean;
  image: ImageKey;
  authorName: string;
  authorCredentials: string;
  reviewedBy: string;
  publishedAt: string;
  updatedAt: string;
  readingMinutes: number;
  sections: ArticleSection[];
  references: { label: string; url?: string }[];
  treatmentSlugs: string[];
  doctorSlugs: string[];
}

export interface FAQ {
  id: string;
  question: string;
  answer: string;
  category: string;
}

export interface AppointmentRequest {
  name: string;
  phone: string;
  email: string;
  preferredDoctor?: string;
  preferredTreatment?: string;
  preferredDate: string;
  preferredTime: string;
  consultationType: ConsultationMode;
  message?: string;
  consent: boolean;
}
