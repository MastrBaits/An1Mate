export default function AnimeLoading() {
  return (
    <main className="site-shell route-loading browse-loading" aria-busy="true">
      <div className="route-loading-status" role="status">
        Loading anime…
      </div>
      <div className="browse-loading-filters" aria-hidden="true">
        <div />
        <div />
        <div />
        <div />
      </div>
      <div className="route-loading-grid" aria-hidden="true">
        {Array.from({ length: 12 }, (_, index) => (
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
