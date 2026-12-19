import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from "react";
import { money } from "@/lib/format";

type Variant = "primary" | "secondary" | "ghost" | "danger";

const variants: Record<Variant, string> = {
  primary: "bg-cyan text-[#282a36] font-medium",
  secondary: "border-2 border-border bg-bg text-fg",
  ghost: "border-2 border-border bg-transparent text-fg",
  danger: "border-2 border-red bg-transparent text-red hover:bg-red/10",
};

export function Button({
  variant = "primary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      type="button"
      className={`press inline-flex h-14 w-full items-center justify-center rounded-xl px-4 text-center text-base font-medium disabled:opacity-40 transition-all ${variants[variant]} ${className}`}
      {...props}
    />
  );
}

export function TextInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className="h-14 w-full rounded-xl border-2 border-border bg-bg px-3 text-base text-fg outline-none placeholder:text-muted focus:border-cyan transition-colors"
      {...props}
    />
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm text-muted">{label}</span>
      {children}
    </label>
  );
}

export function Panel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-2xl bg-surface border-2 border-border p-5 shadow-sm ${className}`}>{children}</section>;
}

export function MoneyPair({ gross, net, large = false }: { gross: number; net: number; large?: boolean }) {
  return (
    <div className="flex items-end justify-between gap-4">
      <p
        className={`font-display leading-none tabular-nums tracking-tight ${large ? "text-5xl" : "text-4xl"} text-green`}
      >
        {money(gross)}
      </p>
      <p className="pb-1 text-right text-sm leading-snug tabular-nums">
        <span className="block text-fg">{money(net)}</span>
        <span className="text-muted">after tax</span>
      </p>
    </div>
  );
}

export function Line({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-t border-border py-3 first:border-t-0 first:pt-0">
      <div className="min-w-0">
        <p>{label}</p>
        {hint ? <p className="text-sm text-muted">{hint}</p> : null}
      </div>
      <p className="shrink-0 tabular-nums">{value}</p>
    </div>
  );
}
