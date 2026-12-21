import { clsx as cn } from "clsx";

/** The AutoSEO mark: a rounded tile in the brand gradient with a rising search-trend line that ends in an arrow,
 * and a spark where it peaks. Same drawing as public/brand/autoseo-mark.svg and public/favicon.svg. */
export function BrandMark({ className, animated = false }: { className?: string; animated?: boolean }) {
  // The tile is a CSS gradient (not an SVG <linearGradient>): gradient ids shared by several marks break in Chrome
  // when the first one sits in a hidden container (e.g. the sidebar on phones).
  return (
    <span
      className={cn("relative inline-block shrink-0 overflow-hidden rounded-[28%]", animated && "as-mark-anim", className)}
      style={{ background: "linear-gradient(135deg, #8b5cf6 0%, #6d4aff 55%, #3b5bfd 100%)" }}
      aria-hidden
    >
      <svg viewBox="0 0 32 32" className="absolute inset-0 size-full" focusable="false">
        <path className="as-mark-line" d="M7 22.5 12.6 16.8l4.1 3.6L24.2 11" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M19.6 10.6h5v5" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        <circle className="as-mark-spark" cx="24.6" cy="24.2" r="2.1" fill="#a5f3fc" />
      </svg>
    </span>
  );
}

/** Mark + "AutoSEO" wordmark; "SEO" carries the brand gradient. */
export function BrandLogo({ className, size = "md", animated = false }: { className?: string; size?: "sm" | "md" | "lg"; animated?: boolean }) {
  const mark = size === "lg" ? "size-10" : size === "sm" ? "size-6" : "size-8";
  const text = size === "lg" ? "text-[24px]" : size === "sm" ? "text-[15px]" : "text-[19px]";
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <BrandMark className={cn(mark, "shrink-0 drop-shadow-[0_4px_10px_rgba(109,74,255,0.35)]")} animated={animated} />
      <span className={cn(text, "font-extrabold tracking-[-0.03em] text-ink")}>
        Auto<span className="as-gradient-text">SEO</span>
      </span>
    </span>
  );
}
