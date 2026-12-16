export default function Loading() {
  return (
    <main className="mx-auto max-w-[1100px] px-5 pt-10 md:px-10" aria-busy aria-label="Loading">
      <div className="skeleton h-16 w-1/2" />
      <div className="mt-4 h-1 bg-ink" />
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="border-b border-line py-5">
          <div className="skeleton h-3 w-24" />
          <div className="skeleton mt-3 h-6 w-2/3" />
        </div>
      ))}
    </main>
  );
}
