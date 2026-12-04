"use client";

import { useMemo, useState } from "react";
import { TreatmentCard } from "./treatment-card";
import type { ClinicLocation, Treatment } from "@/types";

const sel =
  "mt-1 w-full rounded-xl border border-primary/25 bg-white px-3 py-2.5 text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold";
const durations = [
  { value: "under-1-hour", label: "Under 1 hour" },
  { value: "1-2-hours", label: "1–2 hours" },
  { value: "multi-day", label: "Multi-day programme" },
];

export function TreatmentDirectory({ treatments, locations }: { treatments: Treatment[]; locations: ClinicLocation[] }) {
  const [concern, setConcern] = useState("");
  const [cat, setCat] = useState("");
  const [dur, setDur] = useState("");
  const [loc, setLoc] = useState("");
  const concerns = useMemo(() => Array.from(new Set(treatments.flatMap((t) => t.concerns))).sort(), [treatments]);
  const cats = useMemo(() => Array.from(new Set(treatments.map((t) => t.category))).sort(), [treatments]);

  const filtered = treatments.filter(
    (t) =>
      (!concern || t.concerns.includes(concern)) &&
      (!cat || t.category === cat) &&
      (!dur || t.durationBucket === dur) &&
      (!loc || t.locationIds.includes(loc)),
  );

  return (
    <div>
      <form aria-label="Filter treatments" className="grid gap-4 rounded-card border border-primary/10 bg-white p-5 sm:grid-cols-2 lg:grid-cols-4" onSubmit={(e) => e.preventDefault()}>
        <div><label htmlFor="t-concern" className="text-sm font-semibold text-primary">Health concern</label>
          <select id="t-concern" className={sel} value={concern} onChange={(e) => setConcern(e.target.value)}><option value="">All</option>{concerns.map((c) => <option key={c}>{c}</option>)}</select></div>
        <div><label htmlFor="t-cat" className="text-sm font-semibold text-primary">Therapy category</label>
          <select id="t-cat" className={sel} value={cat} onChange={(e) => setCat(e.target.value)}><option value="">All</option>{cats.map((c) => <option key={c}>{c}</option>)}</select></div>
        <div><label htmlFor="t-dur" className="text-sm font-semibold text-primary">Duration</label>
          <select id="t-dur" className={sel} value={dur} onChange={(e) => setDur(e.target.value)}><option value="">All</option>{durations.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}</select></div>
        <div><label htmlFor="t-loc" className="text-sm font-semibold text-primary">Location</label>
          <select id="t-loc" className={sel} value={loc} onChange={(e) => setLoc(e.target.value)}><option value="">All</option>{locations.map((l) => <option key={l.id} value={l.id}>{l.city} — {l.name}</option>)}</select></div>
      </form>
      <p className="mt-4 text-sm text-ink/80" role="status" aria-live="polite">{filtered.length} treatment{filtered.length === 1 ? "" : "s"} found</p>
      {filtered.length === 0 ? (
        <p className="mt-6 rounded-card bg-white p-8 text-center">No treatments match these filters.</p>
      ) : (
        <ul className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((t) => <li key={t.slug}><TreatmentCard treatment={t} /></li>)}
        </ul>
      )}
    </div>
  );
}
