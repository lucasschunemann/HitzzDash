"use client";

import { forwardRef, useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
import * as Tooltip from "@radix-ui/react-tooltip";
import { cn } from "@/lib/cn";

/** Molas do app: resposta rápida sem quique, suave para superfícies grandes, e com um leve quique para o que a pessoa acabou de tocar. */
export const spring = { type: "spring" as const, duration: 0.38, bounce: 0.12 };
export const softSpring = { type: "spring" as const, duration: 0.6, bounce: 0.08 };
export const bouncy = { type: "spring" as const, duration: 0.55, bounce: 0.34 };

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md";
  loading?: boolean;
  icon?: ReactNode;
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "secondary", size = "md", loading, icon, className, children, disabled, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={cn(
        "inline-flex select-none items-center justify-center gap-1.5 whitespace-nowrap rounded-full font-medium transition-[background-color,color,box-shadow,transform] duration-300 ease-[var(--ease-out)] active:scale-[0.95] active:duration-100 disabled:pointer-events-none disabled:opacity-45 [&_svg]:shrink-0",
        size === "sm" ? "h-7 px-2.5 text-[12.5px]" : "h-9 px-4 text-[13.5px]",
        variant === "primary" && "bg-accent text-on-accent shadow-sm hover:bg-accent-hover",
        variant === "secondary" && "bg-accent-soft text-ink hover:bg-active",
        variant === "ghost" && "text-ink-2 hover:bg-hover hover:text-ink",
        variant === "danger" && "bg-bad/10 text-bad hover:bg-bad/16",
        className,
      )}
      {...rest}
    >
      {loading ? <Spinner /> : icon}
      {children}
    </button>
  );
});

export function Spinner({ className }: { className?: string }) {
  return (
    <svg className={cn("size-3.5 animate-spin", className)} viewBox="0 0 16 16" aria-hidden>
      <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeOpacity=".25" strokeWidth="2" />
      <path d="M14 8a6 6 0 0 0-6-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function Card({ className, children, ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("rounded-[var(--radius-card)] bg-surface shadow-sm", className)} {...rest}>
      {children}
    </div>
  );
}

export function SectionTitle({ children, hint, action, id }: { children: ReactNode; hint?: ReactNode; action?: ReactNode; id?: string }) {
  return (
    <div className="mb-4 flex items-end justify-between gap-3">
      <div className="min-w-0">
        <h2 id={id} className="font-display text-[24px] font-semibold leading-tight tracking-[-0.015em] md:text-[28px] text-ink">
          {children}
        </h2>
        {hint && <p className="mt-1.5 max-w-[62ch] text-[14px] leading-relaxed text-ink-2">{hint}</p>}
      </div>
      {action}
    </div>
  );
}

export function Pill({ children, tone = "neutral", className, title }: { children: ReactNode; tone?: "neutral" | "accent" | "good" | "warn" | "bad" | "blue" | "outline"; className?: string; title?: string }) {
  return (
    <span
      title={title}
      className={cn(
        "inline-flex h-5 items-center gap-1 whitespace-nowrap rounded-full px-2 text-[12px] font-medium leading-none",
        tone === "neutral" && "bg-accent-soft text-ink-2",
        tone === "accent" && "bg-brand-soft text-brand ring-1 ring-inset ring-brand/20",
        tone === "good" && "bg-good/12 text-good",
        tone === "warn" && "bg-warn/14 text-warn",
        tone === "bad" && "bg-bad/12 text-bad",
        tone === "blue" && "bg-[var(--band-below)]/14 text-[var(--band-below)]",
        tone === "outline" && "text-ink-3 ring-1 ring-inset ring-hairline-strong",
        className,
      )}
    >
      {children}
    </span>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("skeleton", className)} aria-hidden />;
}

const DIGITS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];

/** Número em que cada algarismo rola até o lugar, da direita para a esquerda. */
export function RollingNumber({ text, className, delay = 0 }: { text: string; className?: string; delay?: number }) {
  const [ref, seen] = useInView<HTMLSpanElement>("0px");
  const reduce = useReducedMotion();
  const chars = [...text];
  return (
    <span ref={ref} className={cn("tabular inline-flex leading-none", className)}>
      <span className="sr-only">{text}</span>
      {chars.map((c, i) => {
        const d = DIGITS.indexOf(c);
        const key = chars.length - i;
        if (d < 0 || reduce)
          return (
            <span key={key} aria-hidden className="whitespace-pre">
              {c}
            </span>
          );
        return (
          <span key={key} aria-hidden className="relative -mt-[0.1em] inline-block overflow-hidden pt-[0.1em]">
            <span className="invisible">{c}</span>
            <motion.span
              className="absolute inset-x-0 top-[0.1em] flex flex-col items-center"
              initial={{ y: "0%" }}
              animate={{ y: seen ? `${-d * 10}%` : "0%" }}
              transition={{ type: "spring", duration: 1.1, bounce: 0.14, delay: delay + (chars.length - i) * 0.05 }}
            >
              {DIGITS.map((n) => (
                <span key={n} className="block h-[1em] leading-none">
                  {n}
                </span>
              ))}
            </motion.span>
          </span>
        );
      })}
    </span>
  );
}

const defaultFormat = (n: number) => new Intl.NumberFormat("pt-BR").format(Math.round(n));

export function AnimatedNumber({ value, format = defaultFormat, className }: { value: number; format?: (n: number) => string; className?: string }) {
  return <RollingNumber text={format(value)} className={className} />;
}

export function Tip({ content, children, side = "top" }: { content: ReactNode; children: ReactNode; side?: "top" | "bottom" | "left" | "right" }) {
  if (!content) return <>{children}</>;
  return (
    <Tooltip.Root delayDuration={250}>
      <Tooltip.Trigger asChild>{children}</Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content
          side={side}
          sideOffset={6}
          className="tooltip z-[80] max-w-72 rounded-[16px] px-2.5 py-1 text-[12px] font-medium leading-snug"
        >
          {content}
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}

export function Segmented<T extends string>({ value, onChange, options, className, label }: { value: T; onChange: (v: T) => void; options: { value: T; label: ReactNode; icon?: ReactNode }[]; className?: string; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className={cn("relative inline-flex rounded-full bg-accent-soft p-0.5", className)}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={cn("relative z-10 inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-medium transition-colors", active ? "text-ink" : "text-ink-3 hover:text-ink-2")}
          >
            {active && <motion.span layoutId={`seg-${label}`} transition={spring} className="absolute inset-0 -z-10 rounded-full bg-surface shadow-[0_1px_4px_rgba(20,16,14,.14)]" />}
            {o.icon}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export function EmptyState({ icon, title, children, action }: { icon?: ReactNode; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="page-in flex flex-col items-center justify-center px-6 py-16 text-center">
      {icon && <div className="mb-4 grid size-12 place-items-center rounded-full bg-brand-soft text-brand [&_svg]:size-5.5">{icon}</div>}
      <p className="font-display text-[17px] font-semibold text-ink">{title}</p>
      {children && <div className="mt-1.5 max-w-sm text-[13.5px] leading-relaxed text-ink-2">{children}</div>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="rounded-[4px] bg-accent-soft px-1.5 py-px font-sans text-[11px] font-medium text-ink-3">{children}</kbd>;
}

export function Stat({ label, value, sub, format }: { label: string; value: number | null; sub?: ReactNode; format?: (n: number) => string }) {
  return (
    <div>
      <div className="text-[14px] text-ink-2">{label}</div>
      <div className="mt-2 font-display text-[48px] font-semibold leading-none tracking-[-0.03em] text-ink md:text-[60px]">{value === null ? "Sem dados" : <AnimatedNumber value={value} format={format} />}</div>
      {sub && <div className="mt-2 text-[13px] text-ink-3">{sub}</div>}
    </div>
  );
}

/** Revela o conteúdo na primeira vez que entra na tela (gráficos que "desenham" na entrada). */
export function useInView<T extends Element>(margin = "-40px") {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || seen) return;
    const io = new IntersectionObserver(
      (e) => {
        if (e.some((x) => x.isIntersecting)) {
          setSeen(true);
          io.disconnect();
        }
      },
      { rootMargin: margin },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [seen, margin]);
  return [ref, seen] as const;
}
