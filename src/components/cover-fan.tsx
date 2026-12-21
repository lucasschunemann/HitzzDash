"use client";

import { useRef, useState } from "react";
import { motion } from "motion/react";
import type { ClientVideoRow } from "@/server/data";
import { fmtRatio } from "@/lib/format";
import { cn } from "@/lib/cn";
import { spring } from "./ui";
import { useOpenVideo } from "./video-card";

/** Capas em leque: abrem ao passar o mouse, e cada uma leva ao vídeo que sustenta o texto ao lado. */
export function CoverFan({ rows, list, size = 92, className }: { rows: ClientVideoRow[]; list?: string[]; size?: number; className?: string }) {
  const [open, setOpen] = useState(false);
  const shown = rows.slice(0, 3);
  const mid = (shown.length - 1) / 2;
  return (
    <div className={cn("relative", className)} style={{ height: size * 1.78 + 14, width: size * (1 + (shown.length - 1) * 0.86) }} onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      {shown.map((r, i) => (
        <Cover key={r.id} row={r} list={list} size={size} x={(i - mid) * size * (open ? 0.86 : 0.52)} rotate={(i - mid) * (open ? 4 : 9)} y={Math.abs(i - mid) * (open ? 4 : 9)} z={shown.length - Math.round(Math.abs(i - mid))} />
      ))}
    </div>
  );
}

function Cover({ row, list, size, x, y, rotate, z }: { row: ClientVideoRow; list?: string[]; size: number; x: number; y: number; rotate: number; z: number }) {
  const ref = useRef<HTMLButtonElement>(null);
  const openVideo = useOpenVideo();
  return (
    <motion.button
      ref={ref}
      onClick={(e) => {
        e.stopPropagation();
        openVideo(row, ref.current, list);
      }}
      initial={{ x: 0, y: 24, rotate: 0, opacity: 0 }}
      whileInView={{ opacity: 1 }}
      viewport={{ once: true }}
      animate={{ x, y, rotate }}
      whileHover={{ scale: 1.06 }}
      whileTap={{ scale: 0.95 }}
      transition={spring}
      className="absolute left-1/2 top-0 overflow-hidden rounded-[14px] bg-surface-3 shadow-[0_6px_20px_rgba(30,18,10,.24)]"
      style={{ width: size, height: size * 1.78, marginLeft: -size / 2, zIndex: z }}
      aria-label={`Abrir vídeo de @${row.handle}${row.score?.ratio ? `, ${fmtRatio(row.score.ratio)} da mediana` : ""}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {row.thumb && <img src={row.thumb} alt="" className="size-full object-cover" />}
    </motion.button>
  );
}
