export default function Loading() {
  return (
    <main className="mx-auto max-w-[1440px] px-5 pb-24 pt-14 md:px-10" aria-busy aria-label="Loading">
      <div className="skeleton h-28 w-2/3" />
      <div className="mt-4 h-1 bg-ink" />
      <div className="mt-10 grid gap-10 md:grid-cols-12">
        <div className="skeleton aspect-[16/10] md:col-span-7" />
        <div className="space-y-4 md:col-span-5 md:pt-24">
          <div className="skeleton h-3 w-24" />
          <div className="skeleton h-14 w-full" />
          <div className="skeleton h-14 w-4/5" />
          <div className="skeleton h-5 w-2/3" />
        </div>
      </div>
      <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i}>
            <div className="skeleton aspect-[4/3]" />
            <div className="skeleton mt-4 h-3 w-20" />
            <div className="skeleton mt-3 h-6 w-full" />
          </div>
        ))}
      </div>
    </main>
  );
}
