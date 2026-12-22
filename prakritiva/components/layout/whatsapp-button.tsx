import { MessageCircle } from "lucide-react";
import { clinic } from "@/lib/data/clinic";

export function WhatsAppButton() {
  return (
    <a
      href={clinic.whatsappHref}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with Sundar Arogyam on WhatsApp"
      className="fixed bottom-4 right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-trust text-white shadow-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 md:hidden"
    >
      <MessageCircle aria-hidden className="h-7 w-7" />
    </a>
  );
}
