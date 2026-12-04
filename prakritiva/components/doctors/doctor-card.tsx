import Link from "next/link";
import { Globe, MapPin, Video } from "lucide-react";
import { Badge, ButtonLink, Card, SiteImage } from "@/components/ui/primitives";
import type { ClinicLocation, Doctor } from "@/types";

export function DoctorCard({ doctor, location }: { doctor: Doctor; location?: ClinicLocation }) {
  return (
    <Card className="flex h-full flex-col overflow-hidden p-0">
      <SiteImage name={doctor.image} alt={`Portrait placeholder of ${doctor.name}`} />
      <div className="flex flex-1 flex-col p-6">
        <h3 className="font-serif text-2xl font-semibold text-primary">
          <Link href={`/doctors/${doctor.slug}`}>{doctor.name}</Link>
        </h3>
        <p className="text-sm text-ink/80">{doctor.qualification}</p>
        <p className="mt-2 font-medium">{doctor.specializations.join(" · ")}</p>
        <p className="text-sm text-ink/80">{doctor.yearsExperience} years of experience</p>
        <ul className="mt-3 space-y-1 text-sm text-ink/85">
          <li className="flex items-center gap-2"><Globe aria-hidden className="h-4 w-4" /> {doctor.languages.join(", ")}</li>
          <li className="flex items-center gap-2"><Video aria-hidden className="h-4 w-4" /> {doctor.modes.map((m) => (m === "online" ? "Online" : "In-clinic")).join(" · ")}</li>
          {location && <li className="flex items-center gap-2"><MapPin aria-hidden className="h-4 w-4" /> {location.name}, {location.city}</li>}
        </ul>
        {doctor.availableToday && <Badge className="mt-3 w-fit">Available today</Badge>}
        <div className="mt-5 flex flex-wrap gap-2">
          <ButtonLink href={`/doctors/${doctor.slug}`} variant="secondary" size="sm">View Profile</ButtonLink>
          <ButtonLink href={`/book?doctor=${doctor.slug}`} size="sm">Book with {doctor.name}</ButtonLink>
        </div>
      </div>
    </Card>
  );
}
