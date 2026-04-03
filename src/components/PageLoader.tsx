import loaderGif from "@/assets/loader.webp";

export function PageLoader() {
  return (
    <div className="flex items-center justify-center py-24">
      <div className="flex flex-col items-center gap-3">
        <img src={loaderGif} alt="Loading" className="w-14 h-14" />
        <p className="text-muted-foreground text-sm">Loading...</p>
      </div>
    </div>
  );
}
