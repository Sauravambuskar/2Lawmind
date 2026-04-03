import gavelImg from "@/assets/gavel-loader.png";

export function PageLoader({ inline }: { inline?: boolean } = {}) {
  return (
    <div className={inline ? "flex items-center justify-center py-16" : "flex items-center justify-center min-h-[70vh]"}>
      <div className="flex flex-col items-center gap-4">
        <img
          src={gavelImg}
          alt="Loading"
          className="w-32 h-32 sm:w-40 sm:h-40 object-contain animate-bounce"
        />
        <p className="text-muted-foreground text-base">Loading...</p>
      </div>
    </div>
  );
}
