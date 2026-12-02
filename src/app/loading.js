export default function Loading() {
  return (
    <main className="site-shell route-loading" aria-busy="true">
      <div className="route-loading-status" role="status">
        Loading page…
      </div>
      <div className="route-loading-heading" aria-hidden="true" />
      <div className="route-loading-grid" aria-hidden="true">
        {Array.from({ length: 8 }, (_, index) => (
          <div className="route-loading-card" key={index}>
            <div className="route-loading-poster" />
            <div className="route-loading-line" />
            <div className="route-loading-line route-loading-line-short" />
          </div>
        ))}
      </div>
    </main>
  );
}
