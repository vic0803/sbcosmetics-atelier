export default function ProductLoading() {
  return (
    <div
      data-header-theme="parchment"
      className="min-h-[100dvh] bg-parchment pt-[124px] pb-24 lg:pt-[148px]"
    >
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        <div className="h-4 w-56 animate-pulse bg-line/60" />
        <div className="mt-4 h-px w-full bg-line" />
        <div className="mt-8 grid gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="aspect-[4/5] w-full animate-pulse bg-surface-soft/70 lg:col-span-7 xl:col-span-5" />
          <div className="space-y-4 lg:col-span-5 xl:col-span-4">
            <div className="h-3 w-28 animate-pulse bg-line/70" />
            <div className="h-12 w-3/4 animate-pulse bg-line/60" />
            <div className="h-4 w-1/2 animate-pulse bg-line/50" />
            <div className="mt-6 h-px w-full bg-line" />
            <div className="h-24 w-full animate-pulse bg-line/40" />
          </div>
          <div className="hidden space-y-4 border-l border-line pl-8 xl:col-span-3 xl:block">
            <div className="h-10 w-full animate-pulse bg-line/50" />
            <div className="h-14 w-full animate-pulse bg-[#7CCBE0]/40" />
          </div>
        </div>
      </div>
    </div>
  );
}
