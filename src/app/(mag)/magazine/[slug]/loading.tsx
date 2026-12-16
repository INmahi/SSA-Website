export default function Loading() {
  return (
    <main className="mx-auto max-w-4xl px-5 pb-24 pt-16 text-center" aria-busy aria-label="Loading article">
      <div className="skeleton mx-auto h-3 w-28" />
      <div className="skeleton mx-auto mt-6 h-16 w-full" />
      <div className="skeleton mx-auto mt-3 h-16 w-3/4" />
      <div className="skeleton mx-auto mt-8 h-5 w-1/2" />
      <div className="skeleton mt-12 aspect-[16/9] w-full" />
      <div className="mx-auto mt-12 max-w-2xl space-y-3 text-left">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="skeleton h-4" style={{ width: `${92 - (i % 3) * 9}%` }} />
        ))}
      </div>
    </main>
  );
}
