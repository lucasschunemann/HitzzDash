"use client";

import { useState, type ReactNode } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";
import { softSpring } from "./ui";

/** Cartão que cresce até virar a matéria completa e volta para o lugar ao fechar. */
export function StoryCard({ id, title, teaser, art, meta, children }: { id: string; title: string; teaser: ReactNode; art?: ReactNode; meta?: ReactNode; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <motion.article
        layoutId={`story-${id}`}
        transition={softSpring}
        whileTap={{ scale: 0.985 }}
        onClick={() => setOpen(true)}
        style={{ borderRadius: 32 }}
        className="relative flex h-full min-h-[440px] cursor-pointer flex-col overflow-hidden bg-surface p-6 shadow-md md:p-9"
      >
        <div className="flex flex-1 flex-col-reverse justify-end gap-6 sm:flex-row sm:justify-between">
          <motion.div layout="position" className="max-w-[34ch] text-[14px] leading-relaxed text-ink-2">
            {meta}
          </motion.div>
          <div className="shrink-0 max-sm:self-center">{art}</div>
        </div>
        <motion.div layout="position">
          <h2 className="mt-6 max-w-[24ch] text-balance font-display text-[28px] font-semibold leading-[1.08] tracking-[-0.025em] text-ink md:text-[40px]">{title}</h2>
          <div className="mt-3 line-clamp-2 max-w-[62ch] text-[15px] leading-relaxed text-ink-2">{teaser}</div>
          <button type="button" className="mt-5 h-10 rounded-full bg-accent px-5 text-[14px] font-medium text-on-accent transition-transform duration-300 active:scale-95">
            Ler o resumo
          </button>
        </motion.div>
      </motion.article>

      <AnimatePresence>
        {open && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild forceMount>
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }} className="glass fixed inset-0 z-50" />
            </Dialog.Overlay>
            <Dialog.Content asChild forceMount aria-describedby={undefined}>
              <div className="fixed inset-0 z-50 flex justify-center overflow-y-auto overscroll-contain outline-none md:py-12" onClick={(e) => e.target === e.currentTarget && setOpen(false)}>
                <motion.div layoutId={`story-${id}`} transition={softSpring} style={{ borderRadius: 32 }} className="relative h-fit min-h-full w-full max-w-[760px] bg-surface shadow-lg max-md:!rounded-none md:min-h-0">
                  <motion.div layout="position" className="px-6 pb-14 pt-20 md:px-14 md:pb-16 md:pt-16">
                    <Dialog.Title className="max-w-[24ch] text-balance pr-10 font-display text-[32px] font-semibold leading-[1.06] tracking-[-0.025em] text-ink md:text-[46px]">{title}</Dialog.Title>
                    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ delay: 0.14, duration: 0.4 }}>
                      {children}
                    </motion.div>
                  </motion.div>
                  <Dialog.Close className="absolute right-4 top-4 grid size-10 place-items-center rounded-full bg-accent-soft text-ink transition-[background-color,transform] duration-300 hover:bg-active active:scale-90" aria-label="Fechar resumo">
                    <X className="size-[18px]" />
                  </Dialog.Close>
                </motion.div>
              </div>
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}
