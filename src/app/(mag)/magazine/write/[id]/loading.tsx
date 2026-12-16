export default function Loading() {
  return (
    <main className="mx-auto max-w-[1100px] px-5 pt-16" aria-busy aria-label="Loading editor">
      <div className="skeleton h-14 w-2/3" />
      <div className="skeleton mt-4 h-6 w-1/2" />
      <div className="skeleton mt-10 h-10 w-full" />
      <div className="skeleton mt-6 h-72 w-full" />
    </main>
  );
}
