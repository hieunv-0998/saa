// Skeleton state shown while the Sun* Kudos board's Server Component
// resolves its initial data fetch. Mirrors the page's outer chrome
// (shared header lives outside Suspense) and shows a feed-shaped
// placeholder so layout doesn't shift on hydration.

export default function SunKudosLoading() {
  return (
    <main
      id="main"
      aria-busy="true"
      className="relative z-10 flex flex-1 flex-col items-center gap-16 px-6 py-16 sm:gap-24 sm:px-12 sm:py-24 lg:gap-30 lg:px-36"
    >
      <div
        aria-hidden="true"
        className="h-40 w-full max-w-3xl animate-pulse rounded-[var(--radius-kudos-card,16px)] bg-white/10"
      />
      <ul
        aria-hidden="true"
        className="flex w-full max-w-3xl flex-col gap-6"
      >
        {Array.from({ length: 3 }).map((_, i) => (
          <li
            key={i}
            className="h-48 w-full animate-pulse rounded-[var(--radius-kudos-card,16px)] bg-white/10"
          />
        ))}
      </ul>
      <span className="sr-only">Loading Sun* Kudos board…</span>
    </main>
  );
}
