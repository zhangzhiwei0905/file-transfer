import { cn } from "./cn";

type ToastProps = {
  message: string;
  visible: boolean;
};

export function Toast({ message, visible }: ToastProps) {
  return (
    <div
      className={cn(
        "pointer-events-none fixed right-6 top-6 z-50 rounded-2xl border border-emerald-200 bg-white/95 px-4 py-3 text-sm text-emerald-700 shadow-soft backdrop-blur transition-all duration-300",
        visible ? "translate-y-0 opacity-100" : "-translate-y-2 opacity-0"
      )}
      aria-live="polite"
    >
      {message}
    </div>
  );
}
