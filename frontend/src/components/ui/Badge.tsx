import * as React from "react"
import { cn } from "@/lib/utils"

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "default" | "secondary" | "outline" | "destructive" | "success" | "warning";
}

function Badge({ className, variant = "default", ...props }: BadgeProps) {
  return (
    <div
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
        {
          "border-transparent bg-primary text-white hover:bg-primary/80": variant === "default",
          "border-transparent bg-slate-800 text-slate-100 hover:bg-slate-700": variant === "secondary",
          "text-slate-200 border-slate-700": variant === "outline",
          "border-transparent bg-red-900/50 text-red-400 border border-red-900": variant === "destructive",
          "border-transparent bg-emerald-900/30 text-emerald-400 border border-emerald-900/50": variant === "success",
          "border-transparent bg-amber-900/30 text-amber-400 border border-amber-900/50": variant === "warning",
        },
        className
      )}
      {...props}
    />
  )
}

export { Badge }
