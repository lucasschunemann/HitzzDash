"use client";

import Link from "next/link";
import { useState } from "react";
import { Onca } from "../brand";
import { C, coat, heart, rnd, SPOTS, type Spot } from "./layouts";
import { SpotField } from "./spots";

const H = 110;
const rest = coat(H, C.ink, { x: 40, y: 78, rx: 66, ry: 40 });
const pts = heart(SPOTS);
const love: Spot[] = rest.map((s, i) => (!pts[i] ? { ...s, o: 0 } : { x: 74 + pts[i].x * 21, y: 26 + pts[i].y * 21, r: pts[i].step * 21 * 0.5, rot: rnd(i) * 60, fill: C.ink, o: 1 }));

/** Entrada da retrospectiva em Hoje. Ao passar o mouse, as pintas formam o coração. */
export function WrappedPromo() {
  const [on, setOn] = useState(false);
  return (
    <Link
      href="/wrapped"
      onMouseEnter={() => setOn(true)}
      onMouseLeave={() => setOn(false)}
      onFocus={() => setOn(true)}
      onBlur={() => setOn(false)}
      className="relative flex min-h-[440px] flex-col justify-end overflow-hidden rounded-[32px] p-6 shadow-md transition-transform duration-500 ease-[var(--ease-out)] active:scale-[0.98] md:p-8"
      style={{ background: C.orange, color: C.ink }}
    >
      <SpotField spots={on ? love : rest} H={H} slice className="absolute inset-0 size-full" />
      <span className="relative">
        <Onca className="mb-4 h-16" />
        <span className="block font-display text-[52px] font-bold leading-[0.9] tracking-[-0.045em] md:text-[60px]">
          Wrapped
          <br />
          2026
        </span>
        <span className="mt-4 block max-w-[30ch] text-[15px] font-medium leading-snug">Os assuntos que dominaram o nicho e onde a UseHitzz se destacou.</span>
        <span className="mt-5 inline-flex h-10 items-center rounded-full px-5 text-[14px] font-medium" style={{ background: C.ink, color: C.cream }}>
          Ver a retrospectiva
        </span>
      </span>
    </Link>
  );
}
