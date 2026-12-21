"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, MotionConfig, useScroll, useTransform } from "motion/react";
import * as TooltipPrimitive from "@radix-ui/react-tooltip";
import * as Popover from "@radix-ui/react-popover";
import { toast, Toaster } from "sonner";
import { Search, AlertTriangle, RefreshCw, CircleCheck, CircleAlert, LogOut, Bell, KeyRound, CircleUserRound, Settings } from "lucide-react";
import { cn } from "@/lib/cn";
import { Spinner, Tip, spring } from "./ui";
import { CommandMenu } from "./command-menu";
import { NAV, navFor } from "./nav";
import { PeekProvider } from "./peek";
import { ThemeProvider, ThemeSegment } from "./theme";
import { HeartSpot, Onca, Wordmark } from "./brand";
import { fmtAgo } from "@/lib/format";
import { WEEKLY_UPDATE_LABEL, fmtNextWeeklyUpdate } from "@/lib/schedule";

export { NAV };

export type ShellStatus = {
  missing: { env: string; label: string; purpose: string }[];
  ffmpeg: boolean;
  /** sse = servidor local com processo contínuo; poll = Vercel (consulta periódica). */
  live: "sse" | "poll";
  auth: boolean;
  /** Dono (Lucas): coleta, pede IA e configura. A equipe só consulta. */
  owner: boolean;
};

const OwnerCtx = createContext(true);
/** true para o dono do dashboard; a equipe vê tudo, mas sem ações que gastam tokens ou créditos. */
export const useOwner = () => useContext(OwnerCtx);

type Live = { version: number; status: QueueStatus | null; refreshStatus: () => void };
const LiveCtx = createContext<Live>({ version: 0, status: null, refreshStatus: () => {} });
export const useLive = () => useContext(LiveCtx);

export type QueueStatus = {
  running: { id: number; type: string; key: string; progress: string | null; label: string }[];
  queued: number;
  failed24h: number;
  lastScrape: number | null;
  unread: number;
  notifications: { id: number; title: string; body: string | null; videoId: string | null; read: boolean; createdAt: number; kind: string }[];
  version: number;
  workerHost: boolean;
  workerLastSeenAt: number | null;
};

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

export function Shell({ children, status }: { children: ReactNode; status: ShellStatus }) {
  const pathname = usePathname();
  const router = useRouter();
  const [cmdOpen, setCmdOpen] = useState(false);
  const [version, setVersion] = useState(0);
  const [queue, setQueue] = useState<QueueStatus | null>(null);
  const refreshTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastNotif = useRef<number | null>(null);
  const lastVersion = useRef<number | null>(null);
  // login e retrospectiva ocupam a tela inteira: sem navegação nem consultas de status
  const bare = pathname === "/login" || pathname === "/wrapped";
  const refreshStatus = useCallback(async () => {
    try {
      const r = await fetch("/api/status", { cache: "no-store" });
      if (!r.ok) return;
      const s = (await r.json()) as QueueStatus;
      setQueue(s);
      // modo poll: a versão do banco mudou desde a última consulta → re-renderiza a página
      if (status.live === "poll" && lastVersion.current !== null && s.version !== lastVersion.current) {
        setVersion((v) => v + 1);
        router.refresh();
      }
      lastVersion.current = s.version;
      const newest = s.notifications[0];
      if (newest && lastNotif.current !== null && newest.id > lastNotif.current && newest.kind === "outlier") {
        toast(newest.title, {
          description: newest.body ?? undefined,
          action: newest.videoId ? { label: "Ver", onClick: () => router.push(`/videos/${encodeURIComponent(newest.videoId!)}`) } : undefined,
        });
      }
      lastNotif.current = newest?.id ?? 0;
    } catch {}
  }, [router, status.live]);

  // Atualização ao vivo: o servidor avisa via SSE quando algo muda; a página se re-renderiza sem recarregar.
  useEffect(() => {
    if (bare) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- status inicial da fila; depois só via SSE
    refreshStatus();
    if (status.live === "poll") {
      const t = setInterval(() => document.visibilityState === "visible" && refreshStatus(), 20_000);
      return () => clearInterval(t);
    }
    let es: EventSource | null = null;
    let retry: ReturnType<typeof setTimeout>;
    const connect = () => {
      es = new EventSource("/api/events");
      es.addEventListener("change", () => {
        setVersion((v) => v + 1);
        refreshStatus();
        if (refreshTimer.current) clearTimeout(refreshTimer.current);
        refreshTimer.current = setTimeout(() => router.refresh(), 600);
      });
      es.onerror = () => {
        es?.close();
        retry = setTimeout(connect, 4000);
      };
    };
    connect();
    return () => {
      es?.close();
      clearTimeout(retry);
    };
  }, [router, refreshStatus, status.live, bare]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (bare)
    return (
      <MotionConfig reducedMotion="user">
        <ThemeProvider>
          <main>{children}</main>
        </ThemeProvider>
      </MotionConfig>
    );

  return (
    <MotionConfig reducedMotion="user">
    <ThemeProvider>
      <TooltipPrimitive.Provider delayDuration={300}>
        <LiveCtx.Provider value={{ version, status: queue, refreshStatus }}>
          <OwnerCtx.Provider value={status.owner}>
          <PeekProvider>
            <TopBar pathname={pathname} status={status} queue={queue} onSearch={() => setCmdOpen(true)} onRead={refreshStatus} />
            <div className="min-h-dvh pb-[calc(96px+env(safe-area-inset-bottom))] pt-[60px] md:pb-0 md:pt-[var(--nav-h)]">
              {status.owner && status.missing.length > 0 && <EnvBanner status={status} />}
              <main key={pathname} className="page-in min-w-0 overflow-x-clip">
                {children}
              </main>
            </div>
            <TabBar pathname={pathname} onSearch={() => setCmdOpen(true)} />
          </PeekProvider>
          <CommandMenu open={cmdOpen} onOpenChange={setCmdOpen} owner={status.owner} />
          <Toaster
            position="bottom-right"
            offset={16}
            mobileOffset={{ bottom: 96 }}
            toastOptions={{ className: "!rounded-[20px] !bg-[var(--menu)] !text-ink !border-0 !shadow-[var(--shadow-lg)] !font-sans !text-[13.5px]" }}
          />
          </OwnerCtx.Provider>
        </LiveCtx.Provider>
      </TooltipPrimitive.Provider>
    </ThemeProvider>
    </MotionConfig>
  );
}

const PRIMARY = NAV.filter((n) => n.href !== "/settings");
const iconBtn = "relative grid size-9 place-items-center rounded-full text-ink-2 transition-[background-color,color,transform] duration-300 ease-[var(--ease-out)] hover:bg-hover hover:text-ink active:scale-90 data-[state=open]:bg-active data-[state=open]:text-ink";

type BarProps = { pathname: string; status: ShellStatus; queue: QueueStatus | null; onSearch: () => void; onRead: () => void };

/** Navegação flutuante. No celular o título da página aparece aqui quando o título grande sai de cena. */
function TopBar({ pathname, status, queue, onSearch, onRead }: BarProps) {
  const { scrollY } = useScroll();
  const titleOpacity = useTransform(scrollY, [44, 84], [0, 1]);
  const titleY = useTransform(scrollY, [44, 84], [8, 0]);
  const markOpacity = useTransform(scrollY, [20, 60], [1, 0]);
  const current = navFor(pathname);
  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-40">
      <div className="scroll-edge absolute inset-x-0 top-0 h-[72px] md:h-[92px]" aria-hidden />
      <div className="relative mx-auto grid h-[60px] max-w-[1440px] grid-cols-[1fr_auto_1fr] items-center px-4 md:h-[var(--nav-h)] md:px-6">
        <Link href="/" className="group/logo pointer-events-auto flex items-center gap-2 justify-self-start rounded-full" aria-label="UseHitzz, início">
          <Onca className="h-9 shrink-0 text-ink transition-transform duration-500 ease-[var(--ease-out)] group-hover/logo:-rotate-12 group-active/logo:scale-90" />
          <motion.span style={{ opacity: markOpacity }} className="md:hidden">
            <Wordmark className="h-[22px] text-ink" />
          </motion.span>
          <Wordmark className="hidden h-[24px] text-ink lg:block" />
        </Link>

        <motion.span style={{ opacity: titleOpacity, y: titleY }} className="font-display text-[17px] font-semibold text-ink md:hidden" aria-hidden>
          {current?.label}
        </motion.span>
        <nav aria-label="Navegação principal" className="floating pointer-events-auto hidden rounded-full p-1 md:flex">
          {PRIMARY.map((n) => {
            const active = isActive(pathname, n.href);
            return (
              <Link
                key={n.href}
                href={n.href}
                aria-current={active ? "page" : undefined}
                className={cn("relative flex h-9 items-center rounded-full px-3.5 text-[14px] font-medium transition-[color,transform] duration-300 active:scale-95 lg:px-[18px]", active ? "text-on-accent" : "text-ink-2 hover:text-ink")}
              >
                {active && <motion.span layoutId="nav-active" transition={spring} className="absolute inset-0 rounded-full bg-accent" />}
                <span className="relative">{n.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="floating pointer-events-auto flex items-center justify-self-end rounded-full p-1">
          <Tip content={<span>Buscar <span className="opacity-60">⌘K</span></span>} side="bottom">
            <button onClick={onSearch} className={cn(iconBtn, "hidden md:grid")} aria-label="Buscar (⌘K)">
              <Search className="size-[18px]" />
            </button>
          </Tip>
          <NotificationsButton status={queue} onRead={onRead} />
          <AccountMenu status={status} queue={queue} />
        </div>
      </div>
    </header>
  );
}

function TabBar({ pathname, onSearch }: { pathname: string; onSearch: () => void }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex items-center gap-2 px-3 pb-[calc(12px+env(safe-area-inset-bottom))] md:hidden">
      <nav className="floating pointer-events-auto flex min-w-0 flex-1 rounded-full p-1" aria-label="Navegação">
        {PRIMARY.map((n) => {
          const active = isActive(pathname, n.href);
          const Icon = n.icon;
          return (
            <Link key={n.href} href={n.href} aria-current={active ? "page" : undefined} className={cn("relative flex h-[52px] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-full text-[10px] font-medium transition-[color,transform] duration-300 active:scale-90", active ? "text-brand" : "text-ink-2")}>
              {active && <motion.span layoutId="tab-active" transition={spring} className="absolute inset-0 rounded-full bg-active" />}
              <motion.span animate={active ? { scale: [1, 1.22, 1] } : { scale: 1 }} transition={{ duration: 0.4 }} className="relative">
                <Icon className="size-[21px]" strokeWidth={active ? 2.3 : 1.9} />
              </motion.span>
              <span className="relative">{n.short}</span>
            </Link>
          );
        })}
      </nav>
      <button onClick={onSearch} className="floating pointer-events-auto grid size-[60px] shrink-0 place-items-center rounded-full text-ink transition-transform duration-300 active:scale-90" aria-label="Buscar">
        <Search className="size-[21px]" />
      </button>
    </div>
  );
}

/** Conta: o que não é conteúdo (fila, aparência, ajustes, sessão). */
function AccountMenu({ status, queue }: { status: ShellStatus; queue: QueueStatus | null }) {
  const [open, setOpen] = useState(false);
  const busy = queue ? queue.running.length + queue.queued : 0;
  const row = "flex h-10 items-center gap-3 rounded-[12px] px-3 text-[14px] text-ink transition-colors hover:bg-hover active:bg-active [&_svg]:size-[17px] [&_svg]:text-ink-2";
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger className={iconBtn} aria-label={busy ? `Conta e ajustes, ${busy} tarefas na fila` : "Conta e ajustes"}>
        {busy ? <Spinner className="size-[18px] text-brand" /> : <CircleUserRound className="size-[19px]" />}
        {!busy && Boolean(queue?.failed24h) && <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-warn" />}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content side="bottom" align="end" sideOffset={12} collisionPadding={12} className="menu-surface z-[70] w-[min(300px,calc(100vw-24px))] rounded-[24px] p-2">
          <div className="px-3 pb-2 pt-2">
            <div className="font-display text-[17px] font-semibold text-ink">{status.owner ? "Administrador" : "Equipe"}</div>
            <div className="text-[12.5px] text-ink-3">{status.owner ? "Coleta, análises e roteiros liberados" : "Acesso de consulta"}</div>
          </div>
          <Link href="/settings#fila" onClick={() => setOpen(false)} className="block">
            <QueueWidget status={queue} />
          </Link>
          <div className="mt-2" onClick={() => setOpen(false)}>
            <Link href="/wrapped" className={row}>
              <HeartSpot className="size-[15px] text-brand" /> Wrapped 2026
            </Link>
            <Link href="/settings" className={row}>
              <Settings /> Configurações
            </Link>
            {status.auth && !status.owner && (
              <a href="/api/logout?modo=admin" className={row}>
                <KeyRound /> Entrar como administrador
              </a>
            )}
            {status.auth && (
              <a href="/api/logout" className={row}>
                <LogOut /> Sair
              </a>
            )}
          </div>
          <div className="mt-2 p-1">
            <ThemeSegment />
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

function Badge({ n, className }: { n?: number; className?: string }) {
  return (
    <AnimatePresence>
      {n ? (
        <motion.span
          key={n}
          initial={{ scale: 0.4, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.4, opacity: 0 }}
          transition={{ type: "spring", stiffness: 520, damping: 20 }}
          className={cn("absolute grid h-4 min-w-4 place-items-center rounded-full bg-bad px-1 text-[10px] font-semibold leading-none text-white tabular", className)}
        >
          {n > 9 ? "9+" : n}
        </motion.span>
      ) : null}
    </AnimatePresence>
  );
}

function EnvBanner({ status }: { status: ShellStatus }) {
  return (
    <div role="status" className="page-in px-page mt-4">
      <div className="flex items-start gap-3 rounded-[16px] bg-warn/10 px-4 py-3 text-[13px] leading-relaxed text-ink">
        <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warn" />
        <div className="min-w-0">
          <span className="font-semibold">Falta configurar: </span>
          {status.missing.map((m, i) => (
            <span key={m.env}>
              <code className="rounded-[4px] bg-accent-soft px-1 font-mono text-[12px] text-bad">{m.env}</code>
              <span className="text-ink-2"> ({m.purpose.toLowerCase()})</span>
              {i < status.missing.length - 1 ? ", " : ". "}
            </span>
          ))}
          {!status.ffmpeg && <span>ffmpeg não encontrado (frames e áudio ficam indisponíveis). </span>}
          <span className="text-ink-2">
            {status.live === "poll" ? (
              <>Configure em Settings → Environment Variables do projeto na Vercel e faça um novo deploy.{" "}</>
            ) : (
              <>Preencha o <code className="font-mono">.env</code> e reinicie. Enquanto isso, o app funciona com os dados de demonstração.{" "}</>
            )}
            <Link href="/settings" className="link-underline font-medium text-ink">
              Ver integrações
            </Link>
          </span>
        </div>
      </div>
    </div>
  );
}

function QueueWidget({ status }: { status: QueueStatus | null }) {
  if (!status) return <div className="skeleton h-14" />;
  const busy = status.running.length + status.queued;
  return (
    <div className="rounded-[16px] bg-accent-soft px-3 py-3 text-ink-2">
      <div className="flex items-center gap-2 text-[12.5px] font-medium text-ink">
        {busy && status.running.length ? <Spinner className="text-ink" /> : busy ? <RefreshCw className="size-3.5 text-ink-3" /> : status.failed24h ? <CircleAlert className="size-3.5 text-warn" /> : <CircleCheck className="size-3.5 text-good" />}
        <span className="truncate">{busy ? `${busy} ${busy === 1 ? "tarefa" : "tarefas"} na fila` : status.failed24h ? `${status.failed24h} falha(s) nas últimas 24h` : "Tudo processado"}</span>
      </div>
      <AnimatePresence initial={false}>
        {status.running.slice(0, 2).map((r) => (
          <motion.div key={r.id} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="mt-1 truncate pl-5.5 text-[11.5px] text-ink-3">
            {r.label}
            {r.progress ? ` · ${r.progress}` : ""}
          </motion.div>
        ))}
      </AnimatePresence>
      <div className="mt-1 truncate pl-5.5 text-[11.5px] text-ink-3">{status.lastScrape ? `Última coleta ${fmtAgo(status.lastScrape)}` : "Nenhuma coleta real ainda"}</div>
      {!status.workerHost && (
        <div className="truncate pl-5.5 text-[11.5px] text-ink-3" title={`Atualização semanal na nuvem (${WEEKLY_UPDATE_LABEL}): coleta, análise, resumo e 10 roteiros`}>
          {status.workerLastSeenAt ? `Atualizado ${fmtAgo(status.workerLastSeenAt)}` : "Ainda não atualizado"} · próxima {fmtNextWeeklyUpdate().replace("segunda, ", "seg. ")}
        </div>
      )}
    </div>
  );
}

function NotificationsButton({ status, onRead, }: { status: QueueStatus | null; onRead: () => void }) {
  const unread = status?.unread ?? 0;
  const markRead = async () => {
    await fetch("/api/notifications", { method: "POST" });
    onRead();
  };
  return (
    <Popover.Root onOpenChange={(o) => !o && unread && markRead()}>
      <Popover.Trigger asChild>
        <button className={iconBtn} aria-label={`Notificações${unread ? ` (${unread} novas)` : ""}`}>
          <Bell className="size-[18px]" />
          <Badge n={unread} className="right-0.5 top-0.5" />
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content side="bottom" align="end" sideOffset={12} collisionPadding={12} className="menu-surface z-[70] w-[min(360px,calc(100vw-24px))] rounded-[24px] p-2">
          <div className="flex items-center justify-between px-2.5 pb-1 pt-2">
            <span className="font-display text-[17px] font-semibold text-ink">Notificações</span>
            {unread > 0 && <span className="text-[12px] text-ink-3">{unread} nova{unread > 1 ? "s" : ""}</span>}
          </div>
          <div className="scrollbar-thin max-h-[60vh] overflow-auto">
            {!status?.notifications.length && (
              <div className="px-3 py-10 text-center">
                <Onca className="mx-auto mb-3 h-12 text-ink-3" />
                <p className="text-[13px] text-ink-3">Nada por aqui ainda.</p>
              </div>
            )}
            {status?.notifications.map((n) => {
              const body = (
                <div className="flex gap-2.5 rounded-[11px] px-2.5 py-2 transition-colors hover:bg-hover">
                  <span className={cn("mt-1.5 size-1.5 shrink-0 rounded-full", n.read ? "bg-transparent" : "bg-[var(--band-below)]")} />
                  <div className="min-w-0">
                    <div className="text-[13px] font-medium text-ink">{n.title}</div>
                    {n.body && <div className="text-[12.5px] text-ink-2">{n.body}</div>}
                    <div className="mt-0.5 text-[11.5px] text-ink-3">{fmtAgo(n.createdAt)}</div>
                  </div>
                </div>
              );
              return n.videoId ? (
                <Link key={n.id} href={`/videos/${encodeURIComponent(n.videoId)}`}>
                  {body}
                </Link>
              ) : (
                <div key={n.id}>{body}</div>
              );
            })}
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

/** Título grande da página. No celular ele encolhe para a barra do topo conforme a rolagem. */
export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="px-page pb-7 pt-5 md:pb-10 md:pt-12">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
        <div className="min-w-0 max-w-[720px]">
          <h1 className="font-display text-[40px] font-semibold leading-[1.02] tracking-[-0.03em] text-ink md:text-[64px]">{title}</h1>
          {subtitle && <div className="mt-2.5 text-[15px] leading-relaxed text-ink-2 md:text-[17px]">{subtitle}</div>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </header>
  );
}
