
export default function Loader({
  size = "h-8 w-8",
  color = "border-violet-600",
  text = "",
  fullScreen = false,
  className = "",
}) {
  return (
    <div
      className={`flex items-center justify-center gap-3 ${
        fullScreen
          ? "fixed inset-0 z-[100] min-h-screen bg-white/80 px-4 backdrop-blur-md"
          : "w-full py-5"
      } ${className}`}
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      {/* Spinner */}
      <div
        className={`relative ${size} shrink-0`}
        aria-hidden="true"
      >
        <div
          className={`absolute inset-0 animate-spin rounded-full border-[3px] border-slate-200 border-t-transparent`}
        />

        <div
          className={`absolute inset-0 animate-spin rounded-full border-[3px] ${color} border-t-transparent`}
          style={{
            animationDuration: "0.8s",
          }}
        />
      </div>

      {/* Loading text */}
      {text && (
        <span className="text-sm font-semibold tracking-tight text-slate-600">
          {text}
        </span>
      )}

      {/* Screen reader text */}
      <span className="sr-only">
        {text || "Loading, please wait..."}
      </span>
    </div>
  );
}
