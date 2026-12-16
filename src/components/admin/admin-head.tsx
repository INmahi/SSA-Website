export function AdminHead({ title, intro, action }: { title: string; intro?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-ink pb-4">
      <div>
        <h1 className="headline text-3xl md:text-4xl">{title}</h1>
        {intro && <p className="mt-2 max-w-2xl text-[15px] text-ink-2">{intro}</p>}
      </div>
      {action}
    </div>
  );
}
