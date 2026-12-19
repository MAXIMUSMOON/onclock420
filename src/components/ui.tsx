import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from "react";
import { money } from "@/lib/format";

type Variant = "primary" | "secondary" | "ghost" | "danger";

const variants: Record<Variant, string> = {
  primary: "bg-cyan text-bg font-medium",
  secondary: "border border-border bg-surface-2 text-fg",
  ghost: "bg-transparent text-muted",
  danger: "border border-border bg-transparent text-danger",
};

export function Button({
  variant = "primary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      type="button"
      className={`press inline-flex h-12 w-full items-center justify-center rounded-lg px-4 text-center text-base font-medium disabled:opacity-40 ${variants[variant]} ${className}`}
      {...props}
    />
  );
}

export function TextInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className="h-12 w-full rounded-lg border border-border bg-bg px-3 text-base text-fg outline-none placeholder:text-muted"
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
  return <section className={`rounded-2xl bg-surface p-4 ${className}`}>{children}</section>;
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
