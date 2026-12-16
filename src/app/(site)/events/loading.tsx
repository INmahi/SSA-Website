export default function Loading() {
  return (
    <main className="mx-auto max-w-[1440px] px-5 pb-24 pt-[calc(var(--header-h)+5rem)] md:px-10" aria-busy>
      <div className="skeleton h-4 w-32" />
      <div className="skeleton mt-6 h-24 w-2/3" />
      <div className="mt-16 space-y-6">
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="grid grid-cols-[160px_1fr] gap-8">
            <div className="skeleton aspect-[4/3]" />
            <div className="space-y-3 pt-2">
              <div className="skeleton h-3 w-40" />
              <div className="skeleton h-6 w-3/4" />
              <div className="skeleton h-4 w-1/2" />
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}
