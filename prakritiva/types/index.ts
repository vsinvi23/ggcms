export type ImageKey = "herbs" | "room" | "oils" | "therapy" | "mortar" | "lotus" | "diya";

export interface Condition {
  slug: string;
  name: string;
  summary: string;
  concerns: string[];
  approach: string;
  /** Other sections of the website that relate to this condition. */
  related: string[];
  icon: "bone" | "leaf" | "sparkles" | "moon" | "activity" | "flower" | "wind" | "heart" | "baby" | "user";
  disclaimer?: string;
}

export interface Treatment {
  slug: string;
  name: string;
  sanskritName: string;
  summary: string;
  category: string;
  duration: string;
  image: ImageKey;
  /** Illustrative photo from the clinic content directory, stored under public/images/therapies. */
  photo?: string;
  safety: string[];
}

export interface FAQ {
  id: string;
  question: string;
  answer: string;
  category: string;
}
