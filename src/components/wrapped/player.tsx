"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { animate, AnimatePresence, motion, useMotionValue, useReducedMotion, type AnimationPlaybackControls } from "motion/react";
import { toast, Toaster } from "sonner";
import { ChevronLeft, ChevronRight, Pause, Play, X } from "lucide-react";
import type { WrappedData } from "@/lib/wrapped";
import { Spinner } from "../ui";
import { buildScenes, dayMonth, Rise, summaryLines } from "./scenes";
import { SpotField } from "./spots";
import { shareCard } from "./share";
import { C } from "./layouts";

const round = "grid size-11 place-items-center rounded-full transition-[background-color,transform] duration-300 hover:bg-current/10 active:scale-90";

/** Retrospectiva em cenas: avança sozinha, por toque nas laterais, setas do teclado ou botões. */
export function WrappedPlayer({ data }: { data: WrappedData }) {
  const router = useRouter();
  const reduce = useReducedMotion();
  const scenes = useMemo(() => buildScenes(data), [data]);
  // step cresce sempre: dá a ordem de empilhamento dos fundos mesmo ao voltar
  const [{ i, step }, setAt] = useState({ i: 0, step: 0 });
  const [paused, setPaused] = useState(false);
  const [held, setHeld] = useState(false);
  const [H, setH] = useState(170);
  const stage = useRef<HTMLDivElement>(null);
  const progress = useMotionValue(0);
  const run = useRef<AnimationPlaybackControls | null>(null);
  const pressedAt = useRef(0);
  const scene = scenes[i];
  const last = scenes.length - 1;
  const spots = useMemo(() => scene.spots(H), [scene, H]);

  const go = useCallback((to: number) => setAt((s) => (to < 0 || to > last || to === s.i ? s : { i: to, step: s.step + 1 })), [last]);
  const move = useCallback((d: 1 | -1) => setAt((s) => (s.i + d < 0 || s.i + d > last ? s : { i: s.i + d, step: s.step + 1 })), [last]);

  // avanço pedido pela própria cena: só vale se ela ainda for a cena atual
  const next = useCallback(() => setAt((s) => (s.i === i && i < last ? { i: i + 1, step: s.step + 1 } : s)), [i, last]);

  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setH(Math.round((el.clientHeight / el.clientWidth) * 1000) / 10));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    progress.set(0);
    if (scene.waits || reduce) {
      run.current = null;
      if (scene.waits) progress.set(1);
      return;
    }
    const c = animate(progress, 1, { duration: scene.seconds, ease: "linear", onComplete: () => move(1) });
    run.current = c;
    return () => c.stop();
  }, [step, scene, reduce, move, progress]);

  useEffect(() => {
    if (paused || held) run.current?.pause();
    else run.current?.play();
  }, [paused, held, step]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") move(1);
      else if (e.key === "ArrowLeft") move(-1);
      else if (e.key === "Escape") router.push("/");
      else if (e.key === " " && !(e.target as HTMLElement).closest("button,a,summary")) {
        e.preventDefault();
        setPaused((p) => !p);
      }
    };
    const onHide = () => setHeld(document.hidden);
    window.addEventListener("keydown", onKey);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("visibilitychange", onHide);
    };
  }, [move, router]);

  // toque curto navega; segurar pausa
  const zone = (d: 1 | -1) => ({
    onPointerDown: () => {
      pressedAt.current = Date.now();
      setHeld(true);
    },
    onPointerUp: () => {
      setHeld(false);
      if (Date.now() - pressedAt.current < 260) move(d);
    },
    onPointerLeave: () => setHeld(false),
    onPointerCancel: () => setHeld(false),
  });

  return (
    <div className="fixed inset-0 select-none overflow-hidden" style={{ background: scenes[0].bg }}>
      {/* o fundo novo abre em círculo por cima do anterior */}
      <AnimatePresence>
        <motion.div
          key={step}
          className="absolute inset-0"
          style={{ background: scene.bg, zIndex: 0 }}
          initial={step === 0 ? false : { clipPath: "circle(0% at 50% 62%)" }}
          animate={{ clipPath: "circle(120% at 50% 62%)" }}
          exit={{ opacity: 0.999, transition: { duration: 0.8 } }}
          transition={{ duration: 0.8, ease: [0.32, 0.72, 0, 1] }}
        />
      </AnimatePresence>

      <motion.div className="absolute inset-0 flex justify-center" animate={{ color: scene.fg }} initial={false} transition={{ duration: 0.4 }}>
        <div ref={stage} className="relative h-full w-[min(100vw,60dvh)] [container-type:size]">
          <AnimatePresence>
            {scene.back && (
              <motion.div key={step} className="absolute inset-0" exit={{ opacity: 0, transition: { duration: 0.3 } }}>
                {scene.back}
              </motion.div>
            )}
          </AnimatePresence>
          <SpotField spots={spots} H={H} className="absolute inset-0 size-full" />
          <AnimatePresence initial={false}>
            <motion.div key={step} className="pointer-events-none absolute inset-0 z-10" exit={{ opacity: 0, scale: 0.97, transition: { duration: 0.18 } }}>
              {scene.id === "resumo" ? <Summary data={data} onReplay={() => go(0)} /> : scene.render({ next, H })}
            </motion.div>
          </AnimatePresence>

          {/* áreas de toque */}
          <div className="absolute inset-0 z-[5] flex" aria-hidden>
            <div className="w-[32%]" {...zone(-1)} />
            <div className="flex-1" {...zone(1)} />
          </div>

          <div className="absolute inset-x-[4cqw] top-[calc(max(12px,env(safe-area-inset-top)))] z-20">
            <div className="flex gap-1" aria-hidden>
              {scenes.map((s, k) => (
                <span key={s.id} className="h-[3px] flex-1 overflow-hidden rounded-full bg-current/25">
                  <motion.span className="block h-full origin-left rounded-full bg-current" style={{ scaleX: k < i ? 1 : k === i ? progress : 0 }} />
                </span>
              ))}
            </div>
            <div className="mt-1 flex justify-end">
              {!reduce && !scene.waits && (
                <button onClick={() => setPaused(!paused)} className={round} aria-label={paused ? "Continuar" : "Pausar"}>
                  {paused ? <Play className="size-5 fill-current" /> : <Pause className="size-5 fill-current" />}
                </button>
              )}
              <Link href="/" className={round} aria-label="Fechar a retrospectiva">
                <X className="size-6" />
              </Link>
            </div>
          </div>
        </div>

        {/* setas: em telas largas ficam ao lado da coluna */}
        <button onClick={() => move(-1)} disabled={i === 0} className={`${round} absolute left-[max(8px,calc(50%-30dvh-76px))] top-1/2 z-20 hidden !size-14 disabled:opacity-0 md:grid`} style={scene.bg === C.ink ? { background: C.cream, color: C.ink } : { background: C.ink, color: C.cream }} aria-label="Cena anterior">
          <ChevronLeft className="size-6" />
        </button>
        <button onClick={() => move(1)} disabled={i === last} className={`${round} absolute right-[max(8px,calc(50%-30dvh-76px))] top-1/2 z-20 hidden !size-14 disabled:opacity-0 md:grid`} style={scene.bg === C.ink ? { background: C.cream, color: C.ink } : { background: C.ink, color: C.cream }} aria-label="Próxima cena">
          <ChevronRight className="size-6" />
        </button>
      </motion.div>

      <p className="sr-only" aria-live="polite">
        {`Cena ${i + 1} de ${scenes.length}: ${scene.label}`}
      </p>
      <Toaster position="top-center" />
    </div>
  );
}

function Summary({ data, onReplay }: { data: WrappedData; onReplay: () => void }) {
  const [busy, setBusy] = useState(false);
  const lines = summaryLines(data);
  const period = `Reels de ${dayMonth(data.window.from)} a ${dayMonth(data.window.to - 1)} de ${data.year}, ${data.accounts} marcas`;
  const save = async () => {
    setBusy(true);
    try {
      const blob = await shareCard({ year: data.year, lines, period });
      const file = new File([blob], `usehitzz-wrapped-${data.year}.png`, { type: "image/png" });
      if (window.matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] });
      else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = file.name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 5000);
        toast.success("Imagem salva em Downloads");
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError") toast.error("Não foi possível gerar a imagem. Tente de novo.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="absolute inset-x-0 bottom-0 px-[7cqw] pb-[max(6cqw,env(safe-area-inset-bottom))]">
      <Rise as="h2" className="font-display text-[9.4cqw] font-bold leading-none tracking-[-0.045em]">{`UseHitzz em ${data.year}`}</Rise>
      <dl className="mt-[4cqw] grid grid-cols-2 gap-x-[4cqw] gap-y-[3.4cqw]">
        {lines.map((l, k) => (
          <motion.div key={l.label} className="flex flex-col-reverse justify-end" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ type: "spring", duration: 0.8, bounce: 0.2, delay: 0.3 + k * 0.08 }}>
            <dt className="mt-[0.8cqw] font-display text-[3.6cqw] font-medium leading-tight opacity-80">{l.label}</dt>
            <dd className="font-display text-[10cqw] font-bold leading-none tracking-[-0.045em]" style={{ color: C.orange }}>
              {l.value}
            </dd>
          </motion.div>
        ))}
      </dl>
      <div className="pointer-events-auto mt-[5cqw] flex gap-[2cqw] font-display text-[4cqw] font-semibold">
        <button onClick={save} disabled={busy} className="flex h-[13cqw] flex-1 items-center justify-center gap-2 rounded-full transition-transform duration-300 active:scale-95" style={{ background: C.orange, color: C.ink }}>
          {busy && <Spinner />} Salvar imagem
        </button>
        <button onClick={onReplay} className="h-[13cqw] flex-1 rounded-full transition-transform duration-300 active:scale-95" style={{ background: C.cream, color: C.ink }}>
          Ver de novo
        </button>
      </div>
      <details className="pointer-events-auto mt-[4cqw] text-[3.1cqw] leading-relaxed">
        <summary className="cursor-pointer font-medium opacity-80">Como contamos</summary>
        <p className="mt-[1cqw] opacity-80">
          {period}. É o trecho do ano em que o painel tem dados de todas as marcas. Seguidores: da primeira à última coleta do ano. Reel do ano: o mais visto entre todos os coletados em {data.year}. Assuntos: palavras na legenda, no hook e no tema.
        </p>
      </details>
    </div>
  );
}
