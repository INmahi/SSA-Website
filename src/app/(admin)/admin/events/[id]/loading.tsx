export default function Loading() {
  return (
    <div aria-busy aria-label="Loading">
      <div className="skeleton h-10 w-64" />
      <div className="skeleton mt-6 h-5 w-96 max-w-full" />
      <div className="mt-10 space-y-3">
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="skeleton h-14" />
        ))}
      </div>
    </div>
  );
}
