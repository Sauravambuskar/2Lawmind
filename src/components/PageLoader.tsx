import gavelImg from "@/assets/gavel-loader.png";

export function PageLoader() {
  return (
    <div className="flex items-center justify-center py-24">
      <div className="flex flex-col items-center gap-3">
        <img
          src={gavelImg}
          alt="Loading"
          className="w-20 h-20 object-contain animate-bounce"
        />
        <p className="text-muted-foreground text-sm">Loading...</p>
      </div>
    </div>
  );
}
