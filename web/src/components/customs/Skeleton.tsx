export function Skeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="dp-skeleton-wrap">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="dp-skeleton-line" style={{ width: `${95 - (i % 3) * 12}%` }} />
      ))}
    </div>
  );
}
