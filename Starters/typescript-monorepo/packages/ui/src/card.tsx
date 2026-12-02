import type { ComponentProps } from "react";

export function Card({ className = "", ...props }: ComponentProps<"div">) {
  return (
    <div
      className={`rounded-xl border border-slate-200 p-6 shadow-sm dark:border-slate-800 ${className}`}
      {...props}
    />
  );
}
