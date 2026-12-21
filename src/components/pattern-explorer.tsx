"use client";

import { useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Segmented, softSpring } from "./ui";

/** Uma dimensão por vez: a troca desliza para o lado em que a aba está. */
export function PatternExplorer({ tabs }: { tabs: { id: string; label: string; content: ReactNode }[] }) {
  const [{ i, dir }, set] = useState({ i: 0, dir: 1 });
  return (
    <div>
      <div className="no-scrollbar sticky top-[60px] z-20 -mx-5 overflow-x-auto px-5 py-1 md:top-[var(--nav-h)] md:mx-0 md:px-0">
        <Segmented label="Dimensão" className="floating !bg-[var(--glass)] !p-1" value={tabs[i].id} onChange={(id) => set({ i: tabs.findIndex((t) => t.id === id), dir: tabs.findIndex((t) => t.id === id) > i ? 1 : -1 })} options={tabs.map((t) => ({ value: t.id, label: t.label }))} />
      </div>
      <AnimatePresence mode="popLayout" initial={false} custom={dir}>
        <motion.div
          key={tabs[i].id}
          custom={dir}
          variants={{ enter: (d: number) => ({ x: d * 80, opacity: 0 }), exit: (d: number) => ({ x: d * -80, opacity: 0, transition: { duration: 0.18 } }) }}
          initial="enter"
          animate={{ x: 0, opacity: 1 }}
          exit="exit"
          transition={softSpring}
          className="mt-6"
        >
          {tabs[i].content}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
