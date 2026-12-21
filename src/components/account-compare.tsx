"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { AccountStat } from "@/server/accounts";
import { fmtCompact, fmtPct } from "@/lib/format";
import { cn } from "@/lib/cn";
import { Card, RollingNumber, Segmented, softSpring, useInView } from "./ui";

type Row = Pick<AccountStat, "id" | "handle" | "group" | "avatar" | "followers" | "medianViews" | "postsPerWeek" | "outlierRate" | "medianEngagement" | "viewsPerFollower">;
const dec = (d: number) => (n: number) => n.toFixed(d).replace(".", ",");

const METRICS = {
  medianViews: { label: "Views típicas", fmt: (n: number) => fmtCompact(n), hint: "Mediana das últimas 30 publicações com mais de 48 horas, sem as fixadas." },
  postsPerWeek: { label: "Posts por semana", fmt: dec(1), hint: "Publicações das últimas 8 semanas, divididas por 8." },
  outlierRate: { label: "Outliers", fmt: (n: number) => fmtPct(n, 0), hint: "Parcela dos vídeos que passaram do normal da própria conta." },
  medianEngagement: { label: "Engajamento", fmt: (n: number) => fmtPct(n), hint: "Curtidas e comentários por view, na mediana dos vídeos." },
  viewsPerFollower: { label: "Views por seguidor", fmt: dec(2), hint: "Quantas views um vídeo típico faz para cada seguidor da conta." },
  followers: { label: "Seguidores", fmt: (n: number) => fmtCompact(n), hint: "Número da última coleta." },
} as const;
type Metric = keyof typeof METRICS;

/** Todas as contas numa régua só. Ao trocar a métrica, as linhas mudam de lugar conforme o ranking. */
export function AccountCompare({ accounts }: { accounts: Row[] }) {
  const [metric, setMetric] = useState<Metric>("medianViews");
  const [ref, seen] = useInView<HTMLDivElement>();
  const m = METRICS[metric];
  // referências costumam ser muito maiores: em views e seguidores elas achatariam as outras barras
  const big = metric === "medianViews" || metric === "followers";
  const rows = accounts.filter((a) => !big || a.group !== "reference").sort((a, b) => (b[metric] ?? -1) - (a[metric] ?? -1));
  const max = Math.max(1e-9, ...rows.map((r) => r[metric] ?? 0));
  const own = accounts.find((a) => a.group === "own");
  const mine = own?.[metric] ?? null;
  const rivals = accounts.filter((a) => a.group === "competitor").flatMap((a) => (a[metric] === null ? [] : [a[metric] as number]));
  const avg = rivals.length ? rivals.reduce((a, b) => a + b, 0) / rivals.length : null;
  const diff = mine !== null && avg ? Math.round((mine / avg - 1) * 100) : null;
  const place = own ? rows.findIndex((r) => r.id === own.id) + 1 : 0;

  return (
    <div ref={ref}>
      <div className="no-scrollbar -mx-5 overflow-x-auto px-5 md:mx-0 md:px-0">
        <Segmented label="Métrica" value={metric} onChange={setMetric} options={(Object.keys(METRICS) as Metric[]).map((k) => ({ value: k, label: METRICS[k].label }))} />
      </div>
      <Card className="mt-5 grid gap-8 p-6 md:p-9 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)] lg:gap-12">
        <div className="flex flex-col">
          {own && (
            <>
              <p className="text-[15px] font-medium text-ink">@{own.handle}</p>
              <div className="mt-2 font-display text-[60px] font-semibold leading-none tracking-[-0.04em] md:text-[76px]">{mine === null ? "Sem dados" : <RollingNumber text={m.fmt(mine)} />}</div>
              {diff !== null && avg !== null && (
                <p className="mt-4 text-[15px] leading-relaxed text-ink-2">
                  <span className={cn("font-semibold", diff >= 0 ? "text-good" : "text-bad")}>
                    {diff === 0 ? "Igual à" : `${Math.abs(diff)}% ${diff > 0 ? "acima da" : "abaixo da"}`}
                  </span>{" "}
                  média dos concorrentes, que é {m.fmt(avg)}. {place}º lugar entre {rows.length}.
                </p>
              )}
            </>
          )}
          <AnimatePresence mode="wait" initial={false}>
            <motion.p key={metric} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }} className="mt-4 text-[13px] leading-relaxed text-ink-3 lg:mt-auto lg:pt-6">
              {m.hint}
              {big && accounts.some((a) => a.group === "reference") && " As contas de referência ficam só na tabela."}
            </motion.p>
          </AnimatePresence>
        </div>

        <ul className="space-y-5">
          {rows.map((r) => {
            const v = r[metric];
            const isOwn = r.group === "own";
            return (
              <motion.li key={r.id} layout transition={softSpring} className="flex items-center gap-4">
                <Avatar src={r.avatar} handle={r.handle} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className={cn("truncate text-[14px]", isOwn ? "font-semibold text-ink" : "text-ink-2")}>@{r.handle}</span>
                    <span className="shrink-0 font-display text-[20px] font-semibold tracking-[-0.02em] tabular">{v === null ? "sem dados" : m.fmt(v)}</span>
                  </div>
                  <div className="mt-1.5 h-3 rounded-full bg-surface-2">
                    <motion.div className="h-full min-w-3 rounded-full" style={{ background: isOwn ? "var(--brand)" : "var(--band-normal)" }} initial={{ width: "0%" }} animate={{ width: seen ? `${((v ?? 0) / max) * 100}%` : "0%" }} transition={softSpring} />
                  </div>
                </div>
              </motion.li>
            );
          })}
        </ul>
      </Card>
    </div>
  );
}

/** Foto do perfil; os links do Instagram expiram, então a inicial fica por baixo. */
export function Avatar({ src, handle, className }: { src: string | null; handle: string; className?: string }) {
  const [broken, setBroken] = useState(false);
  return (
    <span className={cn("grid size-12 shrink-0 place-items-center overflow-hidden rounded-full bg-surface-3 font-display text-[18px] font-semibold text-ink-2", className)} aria-hidden>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {src && !broken ? <img src={src} alt="" className="size-full object-cover" onError={() => setBroken(true)} /> : handle[0]?.toUpperCase()}
    </span>
  );
}
