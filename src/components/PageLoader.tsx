import gavelImg from "@/assets/gavel-loader.png";

export function PageLoader() {
  return (
    <div className="flex items-center justify-center py-32 min-h-[60vh]">
      <div className="flex flex-col items-center gap-4">
        <img
          src={gavelImg}
          alt="Loading"
          className="w-36 h-36 object-contain animate-bounce"
        />
        <p className="text-muted-foreground text-lg">Loading...</p>
      </div>
    </div>
  );
}
