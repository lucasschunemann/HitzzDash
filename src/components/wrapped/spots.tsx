"use client";

import { motion } from "motion/react";
import { shapeOf, type Spot } from "./layouts";

export function SpotField({ spots, H, className, slice }: { spots: Spot[]; H: number; className?: string; slice?: boolean }) {
  return (
    <svg viewBox={`0 0 100 ${H}`} preserveAspectRatio={slice ? "xMidYMid slice" : undefined} className={className} style={{ overflow: "visible" }} aria-hidden>
      {spots.map((s, i) => (
        <motion.path
          key={i}
          d={shapeOf(i)}
          initial={false}
          animate={{ x: s.x, y: s.y, scale: s.r, rotate: s.rot, fill: s.fill, opacity: s.o }}
          transition={{ type: "spring", duration: 1.15, bounce: 0.24, delay: (i % 14) * 0.018, fill: { duration: 0.5 }, opacity: { duration: 0.4 } }}
        />
      ))}
    </svg>
  );
}
