export function PageHead({ title, intro }: { n?: string; kicker?: string; title: React.ReactNode; intro?: React.ReactNode }) {
  return (
    <header className="mx-auto max-w-[1440px] px-5 pt-[calc(var(--header-h)+3rem)] md:px-10 md:pt-[calc(var(--header-h)+5rem)]">
      <div className="border-b border-ink pb-6">
        <h1 className="display text-[14vw] md:text-[7rem]">{title}</h1>
        {intro && <div className="mt-5 max-w-2xl text-lg leading-snug text-ink-2 md:text-xl">{intro}</div>}
      </div>
    </header>
  );
}
