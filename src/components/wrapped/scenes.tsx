"use client";

import { useEffect, useState, type ReactNode } from "react";
import { motion } from "motion/react";
import type { WrappedData } from "@/lib/wrapped";
import { cn } from "@/lib/cn";
import { Onca } from "../brand";
import { RollingNumber } from "../ui";
import { ambient, build, C, coat, heart, pack, rnd, SPOTS, type Spot } from "./layouts";

const int = new Intl.NumberFormat("pt-BR");
const long = new Intl.NumberFormat("pt-BR", { notation: "compact", compactDisplay: "long", maximumFractionDigits: 1 });
const round = new Intl.NumberFormat("pt-BR", { notation: "compact", compactDisplay: "long", maximumFractionDigits: 0 });
const pct = (n: number) => `${Math.round(n * 100)}%`;
const times = (n: number) => `${n.toFixed(1).replace(".", ",")}×`;
const TZ = "America/Sao_Paulo";
export const dayMonth = (t: number) => new Date(t).toLocaleDateString("pt-BR", { day: "numeric", month: "long", timeZone: TZ });

export type Scene = {
  id: string;
  /** Lido por leitores de tela quando a cena entra. */
  label: string;
  bg: string;
  fg: string;
  seconds: number;
  /** Espera uma resposta: não avança sozinha. */
  waits?: boolean;
  spots: (H: number) => Spot[];
  /** Camada atrás das pintas. */
  back?: ReactNode;
  render: (p: { next: () => void; H: number }) => ReactNode;
};

/** Texto que sobe palavra por palavra de trás de uma máscara. */
export function Rise({ children, className, delay = 0, as: Tag = "p" }: { children: string; className?: string; delay?: number; as?: "p" | "h1" | "h2" }) {
  return (
    <Tag className={className}>
      {children.split(" ").map((w, i) => (
        <span key={i} className="-mb-[0.16em] inline-block overflow-hidden pb-[0.16em] align-top">
          <motion.span className="inline-block whitespace-pre" initial={{ y: "115%", rotate: 5 }} animate={{ y: 0, rotate: 0 }} transition={{ type: "spring", duration: 0.85, bounce: 0.16, delay: delay + i * 0.045 }}>
            {`${w} `}
          </motion.span>
        </span>
      ))}
    </Tag>
  );
}
function Fade({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  return (
    <motion.div className={className} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ type: "spring", duration: 0.8, bounce: 0.1, delay }}>
      {children}
    </motion.div>
  );
}

const H1 = "font-display font-bold !leading-[0.94] tracking-[-0.045em] text-balance";
const BODY = "font-display font-medium !leading-[1.22] tracking-[-0.01em] text-[5cqw] text-pretty";
const pos = (x: number, y: number) => ({ left: `${x}cqw`, top: `${y}cqw` });

export function buildScenes(d: WrappedData): Scene[] {
  const scenes: Scene[] = [];
  const marcas = `${d.accounts} marcas`;

  scenes.push({
    id: "capa",
    label: `UseHitzz Wrapped ${d.year}`,
    bg: C.orange,
    fg: C.ink,
    seconds: 7,
    spots: (H) => coat(H, C.ink, { x: 50, y: H * 0.5, rx: 49, ry: 66 }),
    render: ({ next }) => (
      <div className="flex h-full flex-col items-center justify-center text-center">
        <motion.div initial={{ scale: 0.4, rotate: -14, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ type: "spring", duration: 1, bounce: 0.38 }}>
          <Onca className="h-[34cqw]" />
        </motion.div>
        <Rise as="h1" className={cn(H1, "mt-[4cqw] text-[21cqw]")} delay={0.2}>{`Wrapped ${d.year}`}</Rise>
        <Fade delay={0.6} className={cn(BODY, "mt-[4cqw] max-w-[70cqw]")}>
          Os assuntos que dominaram os Reels de calçado e onde a UseHitzz se destacou.
        </Fade>
        <Fade delay={0.8}>
          <button onClick={next} className="pointer-events-auto mt-[7cqw] rounded-full px-[9cqw] py-[3.6cqw] font-display text-[4.6cqw] font-semibold transition-transform duration-300 active:scale-95" style={{ background: C.ink, color: C.cream }}>
            Começar
          </button>
        </Fade>
      </div>
    ),
  });

  scenes.push({
    id: "volume",
    label: `${int.format(d.reels)} Reels publicados em ${d.window.days} dias`,
    bg: C.ink,
    fg: C.cream,
    seconds: 8,
    spots: (H) => build(H, C.caramel, () => null, C.caramel, 0),
    back: <CoverWall covers={d.covers} />,
    render: () => (
      <>
        <div className="absolute inset-x-0 bottom-0 px-[7cqw] pb-[12cqw]">
          <RollingNumber text={int.format(d.reels)} className={cn(H1, "text-[46cqw] !leading-[0.8]")} />
          <Rise className={cn(H1, "mt-[3cqw] text-[11cqw]")} delay={0.35}>{`Reels em ${d.window.days} dias`}</Rise>
          <Fade delay={0.7} className={cn(BODY, "mt-[4cqw] opacity-80")}>
            Foi o que {marcas} de calçado publicaram de {dayMonth(d.window.from)} a {dayMonth(d.window.to - 1)}. Somados, {long.format(d.views)} de views.
          </Fade>
        </div>
      </>
    ),
  });

  // quiz: só tipos de calçado, para a pergunta ter uma resposta
  const kinds = d.topics.filter((t) => ["tamanco", "sapatilha", "bota"].includes(t.key)).sort((a, b) => b.n - a.n);
  if (kinds.length === 3 && kinds[0].n > kinds[1].n)
    scenes.push({
      id: "quiz",
      label: "Qual tipo de calçado mais apareceu?",
      bg: C.pink,
      fg: C.wine,
      seconds: 9,
      waits: true,
      spots: (H) => coat(H, C.wine, { x: 50, y: H * 0.5, rx: 56, ry: 68 }),
      render: ({ next }) => <Quiz options={[kinds[2], kinds[0], kinds[1]]} answer={kinds[0]} next={next} />,
    });

  const top = d.topics.slice(0, 6);
  const radii = top.map((t) => 27 * Math.sqrt(t.views / top[0].views));
  const packed = pack(radii);
  const span = (axis: "x" | "y") => {
    const lo = Math.min(...packed.map((p, i) => p[axis] - radii[i]));
    const hi = Math.max(...packed.map((p, i) => p[axis] + radii[i]));
    return { mid: (lo + hi) / 2, size: hi - lo };
  };
  const [sx, sy] = [span("x"), span("y")];
  /** O conjunto de bolhas ocupa o espaço que sobra embaixo do título. */
  const bubble = (i: number, H: number) => {
    const [top, bottom] = [64, H - 6];
    const k = Math.min(92 / sx.size, (bottom - top) / sy.size);
    return { x: 50 + (packed[i].x - sx.mid) * k, y: (top + bottom) / 2 + (packed[i].y - sy.mid) * k, r: radii[i] * k };
  };
  scenes.push({
    id: "topicos",
    label: `Os assuntos com mais views: ${top.map((t) => t.label).join(", ")}`,
    bg: C.butter,
    fg: C.ink,
    seconds: 11,
    spots: (H) => build(H, C.ink, (i) => (i < top.length ? { ...bubble(i, H), fill: i === 0 ? C.orange : C.ink, rot: 0 } : null)),
    render: ({ H }) => (
      <>
        <div className="px-[7cqw] pt-[22cqw]">
          <Rise as="h2" className={cn(H1, "text-[11.6cqw]")}>Os assuntos que dominaram</Rise>
          <Fade delay={0.4} className={cn(BODY, "mt-[3cqw] !text-[4.2cqw]")}>
            Quanto maior a pinta, mais views. Um Reel pode falar de mais de um.
          </Fade>
        </div>
        {top.map((t, i) => {
          const p = bubble(i, H);
          return (
            <motion.div key={t.key} className="absolute -translate-x-1/2 -translate-y-1/2 text-center" style={{ ...pos(p.x, p.y), color: i === 0 ? C.ink : C.cream }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.75 + i * 0.09 }}>
              <div className="font-display font-bold leading-none tracking-[-0.03em]" style={{ fontSize: `${Math.min(p.r * 0.36, (p.r * 2.7) / t.label.length)}cqw` }}>
                {t.label}
              </div>
              <div className="mt-[0.6cqw] font-display font-medium leading-none" style={{ fontSize: `${Math.max(2.6, p.r * 0.17)}cqw` }}>
                {long.format(t.views)}
              </div>
            </motion.div>
          );
        })}
      </>
    ),
  });

  const s = d.signature;
  if (s && s.n <= SPOTS && s.ownN / s.n > 0.5) {
    const cols = 9;
    const step = 86 / cols;
    scenes.push({
      id: "assinatura",
      label: `${s.ownN} de ${s.n} Reels sobre ${s.label.toLowerCase()} foram da UseHitzz`,
      bg: C.sky,
      fg: C.ink,
      seconds: 10,
      spots: (H) =>
        build(
          H,
          C.ink,
          (i) => {
            if (i >= s.n) return null;
            const mine = i < s.ownN;
            return { x: 7 + step * ((i % cols) + 0.5), y: H - 8 - step * (Math.ceil(s.n / cols) - Math.floor(i / cols) - 0.5), r: step * 0.46, fill: mine ? C.orange : C.ink, o: mine ? 1 : 0.22 };
          },
          "#ffffff",
          0.6,
        ),
      render: () => (
        <div className="px-[7cqw] pt-[22cqw]">
          <div className={cn(H1, "flex items-baseline gap-[3cqw] text-[30cqw]")}>
            <RollingNumber text={String(s.ownN)} />
            <span className="text-[12cqw]">de {s.n}</span>
          </div>
          <Rise className={cn(H1, "mt-[2cqw] text-[8.6cqw] !leading-[1]")} delay={0.3}>
            {s.key === "transparente" ? "Reels de calçado transparente ou de vinil saíram da UseHitzz" : `Reels sobre ${s.label.toLowerCase()} saíram da UseHitzz`}
          </Rise>
          <Fade delay={0.9} className={cn(BODY, "mt-[3cqw] !text-[4.2cqw]")}>
            Deles vieram {pct(s.ownViews / s.views)} das views do assunto.
          </Fade>
        </div>
      ),
    });
  }

  const cal = d.calendar;
  if (cal.days.length <= SPOTS && cal.days.length >= 28) {
    const cols = 10;
    const step = 86 / cols;
    const blackFriday = new Date(cal.peakDate).getUTCMonth() === 10 && new Date(cal.peakDate).getUTCDate() >= 23;
    scenes.push({
      id: "calendario",
      label: `Teve Reel novo da UseHitzz em ${d.own.activeDays} de ${cal.days.length} dias`,
      bg: C.ink,
      fg: C.cream,
      seconds: 10,
      spots: (H) =>
        build(H, C.caramel, (i) => {
          if (i >= cal.days.length) return null;
          const n = cal.days[i];
          return { x: 7 + step * ((i % cols) + 0.5), y: H - step * (Math.ceil(cal.days.length / cols) - Math.floor(i / cols) - 0.5) - 8, r: n ? step * (0.2 + 0.42 * Math.sqrt(n / cal.peakCount)) : 0.5, fill: i === cal.peakIndex ? C.orange : n ? "#d4995f" : "#6a615a" };
        }),
      render: () => (
        <div className="px-[7cqw] pt-[20cqw]">
          <Rise as="h2" className={cn(H1, "text-[12.5cqw]")}>{`Reel novo em ${d.own.activeDays} de ${cal.days.length} dias`}</Rise>
          <Fade delay={0.5} className={cn(BODY, "mt-[3cqw] !text-[4.4cqw] opacity-80")}>
            Cada pinta é um dia da UseHitzz. A laranja é {dayMonth(cal.peakDate)}{blackFriday ? ", na semana da Black Friday" : ""}: {cal.peakCount} Reels.
          </Fade>
        </div>
      ),
    });
  }

  const b = d.best;
  if (b && b.views > 0)
    scenes.push({
      id: "reel",
      label: `O Reel do ano da UseHitzz: ${int.format(b.views)} views`,
      bg: C.orange,
      fg: C.ink,
      seconds: 10,
      spots: (H) =>
        build(H, C.ink, (i) => {
          const ring = i % 3;
          const a = (Math.floor(i / 3) / Math.ceil(SPOTS / 3)) * Math.PI * 2 + ring * 0.11;
          const R = 47 + ring * 17;
          const [x, y] = [50 + Math.cos(a) * R, H * 0.33 + Math.sin(a) * R];
          const covered = x > -2 && x < 102 && (y < 15 || y > H * 0.33 + 34);
          return { x, y, r: 2 + ring * 1.3, rot: (a * 180) / Math.PI, o: covered ? 0 : 1 };
        }),
      render: ({ H }) => (
        <>
          <div className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2" style={{ top: `${H * 0.33}cqw`, perspective: "120cqw" }}>
            <motion.div initial={{ rotateY: -115, rotateZ: -10, scale: 0.55, opacity: 0 }} animate={{ rotateY: 0, rotateZ: -3, scale: 1, opacity: 1 }} transition={{ type: "spring", duration: 1.4, bounce: 0.3 }} className="w-[42cqw] overflow-hidden rounded-[5cqw] shadow-[0_4cqw_12cqw_rgba(74,13,31,.45)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {b.thumb && <img src={b.thumb} alt="Capa do Reel mais visto da UseHitzz" className="aspect-[9/16] w-full object-cover" />}
            </motion.div>
          </div>
          <div className="absolute inset-x-0 bottom-0 px-[7cqw] pb-[10cqw] text-center">
            <Rise as="h2" className={cn(H1, "text-[14cqw]")} delay={0.5}>{`${round.format(b.views)} de views`.replace("mil de", "mil")}</Rise>
            <Fade delay={0.9} className={cn(BODY, "mt-[3cqw] !text-[4.4cqw]")}>
              {b.topic ? `${b.topic.split(":")[0]}. ` : ""}
              {b.isOverallTop ? `O Reel mais visto entre as ${marcas}` : "O Reel mais visto da UseHitzz"}, com {int.format(b.comments)} comentários.
            </Fade>
            <Fade delay={1.1} className="mt-[2cqw] font-display text-[3.2cqw] font-medium">
              Publicado em {dayMonth(b.publishedAt)}
              {b.isPinned ? " e fixado no perfil" : ""}
            </Fade>
          </div>
        </>
      ),
    });

  const cs = d.comments.total ? d.comments.mine / d.comments.total : 0;
  const rs = d.own.reels / d.reels;
  if (cs > rs)
    scenes.push({
      id: "comentarios",
      label: `${pct(cs)} dos comentários do nicho foram em Reels da UseHitzz`,
      bg: C.wine,
      fg: C.pink,
      seconds: 9,
      spots: (H) =>
        build(H, C.wine, (i) => {
          if (i >= 26) return null;
          const line = H * (1 - cs);
          return { x: 4 + rnd(i, 21) * 92, y: line + 9 + rnd(i, 22) * (H * cs - 52), r: 1.4 + rnd(i, 23) * 3.6, o: 0.9 };
        }, C.pink, 0.9),
      back: <Liquid level={cs} />,
      render: () => (
        <>
          <div className="relative px-[7cqw] pt-[24cqw]">
            <RollingNumber text={pct(cs)} className={cn(H1, "text-[42cqw] !leading-[0.85]")} />
            <Rise className={cn(H1, "mt-[2cqw] text-[8.6cqw] !leading-[1]")} delay={0.3}>dos comentários foram em Reels da UseHitzz</Rise>
          </div>
          <Fade delay={1} className={cn(BODY, "absolute inset-x-[7cqw] bottom-[12cqw] rounded-[5cqw] p-[5cqw] !text-[4.4cqw]")}>
            <span className="absolute inset-0 -z-10 rounded-[5cqw]" style={{ background: C.wine }} />
            São {int.format(d.comments.mine)} dos {int.format(d.comments.total)} comentários, com {pct(rs)} dos Reels publicados.
          </Fade>
        </>
      ),
    });

  const f = d.followers.slice(0, 4);
  if (f.length > 1 && f[0].handle === d.ownHandle && f[0].gain > 0) {
    const unit = Math.max(500, Math.ceil(f.reduce((a, x) => a + Math.abs(x.gain), 0) / (SPOTS - 8) / 500) * 500);
    const piles = f.map((x) => Math.max(1, Math.round(Math.abs(x.gain) / unit)));
    const starts = piles.map((_, k) => piles.slice(0, k).reduce((a, n) => a + n, 0));
    const colW = 86 / f.length;
    const base = (H: number) => H * 0.83;
    const at = (i: number) => starts.findLastIndex((st, k) => i >= st && i < st + piles[k]);
    const second = f[1];
    scenes.push({
      id: "seguidores",
      label: `A UseHitzz ganhou ${int.format(f[0].gain)} seguidores`,
      bg: C.cream,
      fg: C.ink,
      seconds: 10,
      spots: (H) =>
        build(
          H,
          C.ink,
          (i) => {
            const k = at(i);
            if (k < 0) return null;
            const j = i - starts[k];
            const neg = f[k].gain < 0;
            const row = Math.floor(j / 4);
            return { x: 7 + colW * (k + 0.5) + ((j % 4) - 1.5) * 4.9, y: neg ? base(H) + 4 + row * 5 : base(H) - 4 - row * 5, r: 2.35, fill: k === 0 ? C.orange : C.ink, o: k === 0 ? 1 : neg ? 0.28 : 0.85 };
          },
          C.caramel,
        ),
      render: ({ H }) => (
        <>
          <div className="px-[7cqw] pt-[20cqw]">
            <Rise as="h2" className={cn(H1, "text-[13cqw]")}>{`+${round.format(f[0].gain)} seguidores`}</Rise>
            <Fade delay={0.5} className={cn(BODY, "mt-[3cqw] !text-[4.3cqw]")}>
              {f[0].gain >= 2 * second.gain ? "Mais que o dobro da segunda marca. " : ""}Cada pinta vale {unit} seguidores.
            </Fade>
          </div>
          <motion.div className="absolute h-[0.4cqw] origin-left rounded-full bg-current" style={{ ...pos(7, base(H)), width: "86cqw" }} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ type: "spring", duration: 0.9, bounce: 0 }} />
          {f.map((x, k) => {
            const rows = Math.ceil(piles[k] / 4);
            const neg = x.gain < 0;
            return (
              <Fade key={x.handle} delay={0.9 + k * 0.08}>
                <div className="absolute -translate-x-1/2 -translate-y-full text-center font-display text-[4.2cqw] font-bold tracking-[-0.02em]" style={pos(7 + colW * (k + 0.5), base(H) - (neg ? 1.5 : rows * 5 + 2.5))}>
                  {x.gain > 0 ? "+" : "−"}
                  {int.format(Math.abs(x.gain))}
                </div>
                <div className="absolute w-[21cqw] -translate-x-1/2 truncate text-center font-display text-[2.7cqw] font-medium" style={pos(7 + colW * (k + 0.5), base(H) + (neg ? rows * 5 + 3 : 2.5))}>
                  @{x.handle}
                </div>
              </Fade>
            );
          })}
        </>
      ),
    });
  }

  const talk = [
    { v: pct(d.talking.pct), t: "dos Reels com alguém falando para a câmera", ok: d.talking.pct > rs && d.talking.total >= 20 },
    { v: pct(d.askComment.pct), t: "dos Reels que pedem um comentário", ok: d.askComment.pct > rs && d.askComment.total >= 20 },
    { v: pct(cs), t: "dos comentários recebidos no nicho", ok: cs > rs },
  ];
  if (talk.every((x) => x.ok))
    scenes.push({
      id: "perfil",
      label: "O perfil da UseHitzz: a que puxa conversa",
      bg: C.caramel,
      fg: C.cream,
      seconds: 11,
      spots: (H) =>
        build(H, C.cream, (i) => {
          if (i >= 40) return null;
          const a = (i / 40) * Math.PI * 2;
          return { x: 50 + Math.cos(a) * 31, y: H * 0.3 + Math.sin(a) * 31, r: i % 9 === 4 ? 2.6 : 1.7, rot: (a * 180) / Math.PI + 90, fill: i % 9 === 4 ? C.butter : C.cream };
        }, C.ink),
      render: ({ H }) => (
        <>
          <motion.div className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2" style={{ top: `${H * 0.3}cqw` }} initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", duration: 1, bounce: 0.4, delay: 0.15 }}>
            <Onca className="h-[36cqw]" />
          </motion.div>
          <div className="absolute inset-x-0 bottom-0 px-[7cqw] pb-[10cqw]">
            <Fade delay={0.3} className="font-display text-[4.6cqw] font-medium">O perfil da UseHitzz em {d.year}</Fade>
            <Rise as="h2" className={cn(H1, "mt-[1cqw] text-[14.5cqw]")} delay={0.4}>A que puxa conversa</Rise>
            <dl className="mt-[5cqw] space-y-[2.4cqw]">
              {talk.map((x, i) => (
                <motion.div key={x.t} className="flex items-baseline gap-[3cqw]" initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} transition={{ type: "spring", duration: 0.8, bounce: 0.2, delay: 0.85 + i * 0.12 }}>
                  <dt className="w-[17cqw] shrink-0 font-display text-[8cqw] font-bold leading-none tracking-[-0.03em]">{x.v}</dt>
                  <dd className="font-display text-[4cqw] font-medium leading-tight">{x.t}</dd>
                </motion.div>
              ))}
            </dl>
          </div>
        </>
      ),
    });

  if (d.hooks.best.length === 3) {
    const w = d.hooks.worst;
    const rows = [...d.hooks.best, ...(w && w.ratio < 1 && !d.hooks.best.some((h) => h.key === w.key) ? [w] : [])];
    const n = rows.map((h) => Math.round(h.ratio * 10));
    const starts = n.map((_, k) => n.slice(0, k).reduce((a, x) => a + x, 0));
    const unit = 82 / Math.max(...n, 10);
    const y0 = (H: number, k: number) => H * 0.44 + k * 23;
    scenes.push({
      id: "repetir",
      label: `O que mais rendeu: ${rows.map((h) => `${h.label} ${times(h.ratio)}`).join(", ")}`,
      bg: C.pink,
      fg: C.wine,
      seconds: 12,
      spots: (H) =>
        build(H, C.wine, (i) => {
          const k = starts.findLastIndex((st, q) => i >= st && i < st + n[q]);
          if (k < 0) return null;
          return { x: 7 + unit * (i - starts[k] + 0.5), y: y0(H, k) + 9.5, r: unit * 0.47, fill: k === 0 ? C.orange : C.wine, o: rows[k].ratio < 1 ? 0.35 : 1 };
        }),
      render: ({ H }) => (
        <>
          <div className="px-[7cqw] pt-[18cqw]">
            <Rise as="h2" className={cn(H1, "text-[13cqw]")}>{`Para repetir em ${d.year + 1}`}</Rise>
            <Fade delay={0.4} className={cn(BODY, "mt-[3cqw] !text-[4.2cqw]")}>
              As aberturas que mais renderam na UseHitzz. 10 pintas são um Reel típico dela, com {int.format(Math.round((d.own.median ?? 0) / 100) * 100)} views.
            </Fade>
          </div>
          {rows.map((h, k) => (
            <div key={h.key} className="absolute inset-x-[7cqw]" style={{ top: `${y0(H, k)}cqw` }}>
              <Fade delay={0.7 + k * 0.12} className="flex items-baseline justify-between font-display text-[4.8cqw] font-semibold tracking-[-0.01em]">
                <span>{h.label}</span>
                <span className="font-bold">{times(h.ratio)}</span>
              </Fade>
            </div>
          ))}
        </>
      ),
    });
  }

  scenes.push({
    id: "resumo",
    label: "Resumo da retrospectiva",
    bg: C.ink,
    fg: C.cream,
    seconds: 0,
    waits: true,
    spots: (H) => {
      const pts = heart(SPOTS);
      return Array.from({ length: SPOTS }, (_, i) => (pts[i] ? { x: 50 + pts[i].x * 25, y: H * 0.29 + pts[i].y * 25, r: pts[i].step * 25 * 0.5, rot: (rnd(i) - 0.5) * 50, fill: i % 9 === 4 ? C.pink : C.orange, o: 1 } : { ...ambient(i, H, C.caramel), o: 0 }));
    },
    render: () => null,
  });
  return scenes;
}

/** Os quatro números do cartão final, na ordem de importância. */
export function summaryLines(d: WrappedData) {
  const own = d.followers.find((x) => x.handle === d.ownHandle);
  const cs = d.comments.total ? d.comments.mine / d.comments.total : 0;
  return [
    d.best && { value: round.format(d.best.views), label: "views no Reel do ano" },
    own && own.gain > 0 && { value: `+${round.format(own.gain)}`, label: "seguidores" },
    { value: pct(cs), label: "dos comentários do nicho" },
    d.signature && { value: `${d.signature.ownN} de ${d.signature.n}`, label: `Reels de calçado ${d.signature.label.toLowerCase()}` },
  ].filter((x): x is { value: string; label: string } => Boolean(x));
}

/** Parede de capas: cobre a tela toda, com colunas subindo e descendo. */
function CoverWall({ covers }: { covers: string[] }) {
  const cols = Array.from({ length: 9 }, (_, k) => Array.from({ length: 5 }, (_, j) => covers[(k * 5 + j) % covers.length]));
  return (
    <div className="absolute inset-y-0 left-1/2 w-screen -translate-x-1/2 overflow-hidden" aria-hidden>
      <motion.div className="absolute left-1/2 top-[-14cqw] flex h-[150cqw] w-[330cqw] gap-[2.4cqw]" initial={{ x: "-50%", opacity: 0, scale: 1.25, rotate: -14 }} animate={{ x: "-50%", opacity: 1, scale: 1.08, rotate: -7 }} transition={{ type: "spring", duration: 1.6, bounce: 0.1 }}>
        {cols.map((c, k) => (
          <div key={k} className={cn("wall-col flex-1", k % 2 === 1 && "wall-col-rev")}>
            {[...c, ...c].map((src, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={i} src={src} alt="" className="mb-[2.4cqw] aspect-[9/14] w-full rounded-[3cqw] object-cover" />
            ))}
          </div>
        ))}
      </motion.div>
      <div className="absolute inset-0" style={{ background: `linear-gradient(to top, ${C.ink} 46%, transparent 82%)` }} />
    </div>
  );
}

function Liquid({ level }: { level: number }) {
  return (
    <motion.div className="absolute bottom-0 left-1/2 w-screen -translate-x-1/2" style={{ height: `${level * 100}%` }} initial={{ y: "100%" }} animate={{ y: 0 }} transition={{ type: "spring", duration: 2, bounce: 0.16 }} aria-hidden>
      <div className="wave absolute inset-x-0 bottom-full h-[5cqw]" />
      <div className="size-full" style={{ background: C.pink }} />
    </motion.div>
  );
}

function Quiz({ options, answer, next }: { options: { key: string; label: string; n: number }[]; answer: { key: string; label: string; n: number }; next: () => void }) {
  const [pick, setPick] = useState<string | null>(null);
  const right = pick === answer.key;
  // avança sozinho depois da resposta; se a pessoa passar antes, o temporizador morre com a cena
  useEffect(() => {
    if (!pick) return;
    const t = setTimeout(next, 2600);
    return () => clearTimeout(t);
  }, [pick, next]);
  return (
    <div className="flex h-full flex-col justify-center px-[7cqw]">
      <Rise as="h2" className={cn(H1, "text-[13cqw]")}>Que calçado mais apareceu nos Reels?</Rise>
      <div className="pointer-events-auto mt-[8cqw] space-y-[3cqw]">
        {options.map((o, i) => {
          const isAnswer = o.key === answer.key;
          return (
            <motion.button
              key={o.key}
              disabled={Boolean(pick)}
              onClick={() => setPick(o.key)}
              initial={{ opacity: 0, x: 40 }}
              animate={{ opacity: pick && !isAnswer ? 0.45 : 1, x: 0, scale: pick && isAnswer ? 1.03 : 1 }}
              whileTap={{ scale: 0.96 }}
              transition={{ type: "spring", duration: 0.6, bounce: 0.3, delay: pick ? 0 : 0.4 + i * 0.09 }}
              className="relative flex h-[17cqw] w-full items-center justify-between overflow-hidden rounded-full px-[7cqw] font-display text-[6cqw] font-semibold"
              style={{ background: C.cream, color: C.wine }}
            >
              <motion.span className="absolute inset-y-0 left-0" style={{ background: isAnswer ? C.orange : "#ead9cf" }} initial={{ width: 0 }} animate={{ width: pick ? `${(o.n / answer.n) * 100}%` : 0 }} transition={{ type: "spring", duration: 1, bounce: 0 }} />
              <span className="relative">{o.label}</span>
              {pick && <span className="relative">{o.n}</span>}
            </motion.button>
          );
        })}
      </div>
      <div className={cn(BODY, "mt-[6cqw] min-h-[14cqw]")} aria-live="polite">
        {pick && <Fade>{`${right ? "Acertou." : `Foi o ${answer.label.toLowerCase()}.`} Ele está em ${answer.n} Reels do período.`}</Fade>}
      </div>
    </div>
  );
}
