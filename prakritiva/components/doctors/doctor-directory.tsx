"use client";

import { useMemo, useState } from "react";
import { DoctorCard } from "./doctor-card";
import type { ClinicLocation, Doctor } from "@/types";

const sel =
  "mt-1 w-full rounded-xl border border-primary/25 bg-white px-3 py-2.5 text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold";

export function DoctorDirectory({ doctors, locations }: { doctors: Doctor[]; locations: ClinicLocation[] }) {
  const [spec, setSpec] = useState("");
  const [loc, setLoc] = useState("");
  const [mode, setMode] = useState("");
  const [lang, setLang] = useState("");
  const [avail, setAvail] = useState(false);

  const specs = useMemo(() => Array.from(new Set(doctors.flatMap((d) => d.specializations))).sort(), [doctors]);
  const langs = useMemo(() => Array.from(new Set(doctors.flatMap((d) => d.languages))).sort(), [doctors]);

  const filtered = doctors.filter(
    (d) =>
      (!spec || d.specializations.includes(spec)) &&
      (!loc || d.locationId === loc) &&
      (!mode || d.modes.includes(mode as "online" | "in-clinic")) &&
      (!lang || d.languages.includes(lang)) &&
      (!avail || d.availableToday),
  );

  return (
    <div>
      <form aria-label="Filter doctors" className="grid gap-4 rounded-card border border-primary/10 bg-white p-5 sm:grid-cols-2 lg:grid-cols-5" onSubmit={(e) => e.preventDefault()}>
        <div><label htmlFor="f-spec" className="text-sm font-semibold text-primary">Specialization</label>
          <select id="f-spec" className={sel} value={spec} onChange={(e) => setSpec(e.target.value)}><option value="">All</option>{specs.map((s) => <option key={s}>{s}</option>)}</select></div>
        <div><label htmlFor="f-loc" className="text-sm font-semibold text-primary">Location</label>
          <select id="f-loc" className={sel} value={loc} onChange={(e) => setLoc(e.target.value)}><option value="">All</option>{locations.map((l) => <option key={l.id} value={l.id}>{l.city} — {l.name}</option>)}</select></div>
        <div><label htmlFor="f-mode" className="text-sm font-semibold text-primary">Consultation type</label>
          <select id="f-mode" className={sel} value={mode} onChange={(e) => setMode(e.target.value)}><option value="">All</option><option value="in-clinic">In-clinic</option><option value="online">Online</option></select></div>
        <div><label htmlFor="f-lang" className="text-sm font-semibold text-primary">Language</label>
          <select id="f-lang" className={sel} value={lang} onChange={(e) => setLang(e.target.value)}><option value="">All</option>{langs.map((l) => <option key={l}>{l}</option>)}</select></div>
        <label className="flex items-center gap-2 self-end pb-2.5 text-base">
          <input type="checkbox" className="h-5 w-5 accent-[#1F4D3A]" checked={avail} onChange={(e) => setAvail(e.target.checked)} /> Available today
        </label>
      </form>
      <p className="mt-4 text-sm text-ink/80" role="status" aria-live="polite">{filtered.length} doctor{filtered.length === 1 ? "" : "s"} found</p>
      {filtered.length === 0 ? (
        <p className="mt-6 rounded-card bg-white p-8 text-center">No doctors match these filters. Try clearing a filter.</p>
      ) : (
        <ul className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((d) => (
            <li key={d.slug}><DoctorCard doctor={d} location={locations.find((l) => l.id === d.locationId)} /></li>
          ))}
        </ul>
      )}
    </div>
  );
}
