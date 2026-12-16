import Link from "next/link";

export function FieldTag({ field, link = true }: { field: { id: string; name: string; color: string } | null; link?: boolean }) {
  if (!field) return null;
  const inner = (
    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.08em] text-ink-2">
      <span className="h-2 w-2 shrink-0" style={{ background: field.color }} aria-hidden />
      {field.name}
    </span>
  );
  return link ? (
    <Link href={`/magazine?field=${field.id}`} className="relative z-10 hover:text-signal">
      {inner}
    </Link>
  ) : (
    inner
  );
}
