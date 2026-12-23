import Image from "next/image";
import Link from "next/link";
import type { ButtonHTMLAttributes, ComponentProps, HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { asset } from "@/lib/utils/asset";
import type { ImageKey } from "@/types";

const variants = {
  primary: "bg-primary text-white hover:bg-primary-700",
  secondary: "bg-white text-primary border border-primary/30 hover:bg-primary-50",
  gold: "bg-gold text-ink hover:bg-[#b8892f]",
  ghost: "text-primary hover:bg-primary-50",
} as const;
const sizes = { sm: "h-9 px-4 text-sm", md: "h-11 px-6 text-base", lg: "h-12 px-8 text-base" } as const;

type Variant = keyof typeof variants;
type Size = keyof typeof sizes;

const base =
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-pill font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 disabled:opacity-60 disabled:pointer-events-none";

export function Button({
  variant = "primary", size = "md", className, ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size }) {
  return <button className={cn(base, variants[variant], sizes[size], className)} {...props} />;
}

export function ButtonLink({
  variant = "primary", size = "md", className, href, ...props
}: Omit<ComponentProps<typeof Link>, "href"> & { href: string; variant?: Variant; size?: Size }) {
  const external = /^(https?:|tel:|mailto:)/.test(href);
  const cls = cn(base, variants[variant], sizes[size], className);
  if (external) {
    const { children, onClick, "aria-label": ariaLabel } = props as {
      children?: ReactNode; onClick?: () => void; "aria-label"?: string;
    };
    return (
      <a
        href={href}
        className={cls}
        onClick={onClick}
        aria-label={ariaLabel}
        {...(href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      >
        {children}
      </a>
    );
  }
  return <Link href={href} className={cls} {...props} />;
}

export function Badge({ className, ...props }: HTMLAttributes<HTMLSpanElement>) {
  return (
    <span className={cn("inline-flex items-center rounded-pill bg-sage-100 px-3 py-1 text-xs font-semibold text-primary", className)} {...props} />
  );
}

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("rounded-card border border-primary/10 bg-surface p-6 shadow-soft", className)} {...props} />;
}

export function SectionHeading({
  eyebrow, title, description, align = "left", as: Tag = "h2",
}: { eyebrow?: string; title: string; description?: string; align?: "left" | "center"; as?: "h1" | "h2" }) {
  return (
    <div className={cn("mb-10 max-w-2xl", align === "center" && "mx-auto text-center")}>
      {eyebrow && <p className="mb-2 text-sm font-semibold uppercase tracking-widest text-gold-700">{eyebrow}</p>}
      <Tag className="font-serif text-3xl font-semibold text-primary md:text-4xl">{title}</Tag>
      {description && <p className="mt-3 text-lg text-ink/80">{description}</p>}
    </div>
  );
}

export function SiteImage({
  name, alt, className, priority = false, sizes = "(min-width: 1024px) 33vw, 100vw",
}: { name: ImageKey; alt: string; className?: string; priority?: boolean; sizes?: string }) {
  return (
    <div className={cn("relative aspect-[4/3] overflow-hidden bg-sage-100", className)}>
      <Image src={asset(`/images/${name}.svg`)} alt={alt} fill sizes={sizes} priority={priority} className="object-cover" unoptimized />
    </div>
  );
}

export function Container({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8", className)} {...props} />;
}

export function JsonLd({ data }: { data: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}

export function Disclaimer({ className }: { className?: string }) {
  return (
    <p role="note" className={cn("rounded-xl border border-gold/40 bg-gold/10 p-4 text-sm text-ink", className)}>
      This information is educational and does not replace medical advice.
    </p>
  );
}
