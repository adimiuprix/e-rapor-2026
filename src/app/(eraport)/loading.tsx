export default function RouteLoading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((item) => (
          <div
            key={item}
            className="h-24 bg-white border border-neutral-200 rounded-xl"
          />
        ))}
      </div>
      <div className="h-64 bg-white border border-neutral-200 rounded-xl" />
    </div>
  );
}
