import { cn } from "./cn";

type BadgeProps = {
  label: string;
  tone?: "default" | "success" | "warning" | "muted";
};

const toneClassMap: Record<NonNullable<BadgeProps["tone"]>, string> = {
  default: "bg-slate-100 text-slate-700",
  success: "bg-emerald-100 text-emerald-700",
  warning: "bg-amber-100 text-amber-700",
  muted: "bg-slate-200 text-slate-600"
};

export function Badge({ label, tone = "default" }: BadgeProps) {
  return <span className={cn("rounded-full px-2.5 py-1 text-xs font-medium", toneClassMap[tone])}>{label}</span>;
}
