/**
 * Retrospectiva do ano (Wrapped). Funções puras: recebem os vídeos coletados e devolvem os fatos.
 *
 * Regra de justiça: cada conta começou a ser coletada numa data diferente, então as comparações usam
 * só a janela em que TODAS as contas têm dados. O período aparece na tela. O score de outlier não
 * entra aqui: a linha de base dele são os últimos 30 posts, boa para a semana e ruim para o ano.
 */
import type { AccountGroup } from "@/db/schema";
import { median } from "./scoring";
import { hookLabel } from "./taxonomy";

export const DAY = 86_400_000;
/** Brasília, sem horário de verão. */
const TZ = 3 * 3_600_000;
const MIN_VIDEOS = 10;

export type WrappedVideo = {
  id: string;
  handle: string;
  group: AccountGroup;
  publishedAt: number;
  views: number | null;
  likes: number | null;
  comments: number | null;
  isPinned: boolean;
  isDemo: boolean;
  thumb: string | null;
  hookType: string | null;
  format: string | null;
  ctaType: string | null;
  hookText: string | null;
  topic: string | null;
  caption: string | null;
};

export type FollowerPoint = { handle: string; followers: number | null; capturedAt: number };

/** Assuntos concretos do nicho, achados no texto (tema da análise, hook e legenda). */
export const TOPICS = {
  tamanco: { label: "Tamanco", re: /tamanco|\bclogs?\b|\bmules?\b/i },
  plataforma: { label: "Plataforma", re: /plataforma|flatform/i },
  black: { label: "Black Friday", re: /black (friday|hitzz|week|november|pink)|esquenta black/i },
  trancado: { label: "Trançado", re: /tran[çc]ad|palha|r[áa]fia|\bcordas?\b/i },
  transparente: { label: "Transparente", re: /transparen|vinil|\bpvc\b|gummy|acr[ií]lic|\bjelly\b|\bnaked\b/i },
  sapatilha: { label: "Sapatilha", re: /sapatilha/i },
  pedraria: { label: "Brilho", re: /pedraria|strass|cristal|metaliz|cravejad|brilho/i },
  bota: { label: "Bota", re: /\bbotas?\b/i },
} as const;
export type TopicKey = keyof typeof TOPICS;

const dayOf = (t: number) => Math.floor((t - TZ) / DAY);
const dayStart = (d: number) => d * DAY + TZ;
const sum = <T>(xs: T[], f: (x: T) => number | null) => xs.reduce((s, x) => s + (f(x) ?? 0), 0);

/** Interseção dos períodos com dados de cada conta, em dias inteiros. Fixados não contam: são posts antigos. */
export function commonWindow(videos: WrappedVideo[], year: number): { from: number; to: number; days: number } | null {
  const y0 = Date.UTC(year, 0, 1) + TZ;
  const y1 = Date.UTC(year + 1, 0, 1) + TZ;
  const by = new Map<string, number[]>();
  for (const v of videos) {
    if (v.isDemo || v.isPinned || v.publishedAt < y0 || v.publishedAt >= y1) continue;
    by.set(v.handle, [...(by.get(v.handle) ?? []), dayOf(v.publishedAt)]);
  }
  const lists = [...by.values()].filter((l) => l.length >= MIN_VIDEOS);
  if (!lists.length) return null;
  const a = Math.max(...lists.map((l) => Math.min(...l)));
  const b = Math.min(...lists.map((l) => Math.max(...l)));
  if (b < a) return null;
  return { from: dayStart(a), to: dayStart(b + 1), days: b - a + 1 };
}

/** Ganho de seguidores entre a primeira e a última medição, ignorando leituras absurdas (ex.: dados de demonstração). */
export function followerGain(points: FollowerPoint[]): { handle: string; from: number; to: number; gain: number }[] {
  const by = new Map<string, { t: number; n: number }[]>();
  for (const p of points) if (p.followers) by.set(p.handle, [...(by.get(p.handle) ?? []), { t: p.capturedAt, n: p.followers }]);
  return [...by.entries()]
    .flatMap(([handle, list]) => {
      const m = median(list.map((x) => x.n))!;
      const ok = list.filter((x) => Math.abs(x.n - m) / m < 0.5).sort((a, b) => a.t - b.t);
      if (ok.length < 2) return [];
      const from = ok[0].n;
      const to = ok[ok.length - 1].n;
      return [{ handle, from, to, gain: to - from }];
    })
    .sort((a, b) => b.gain - a.gain);
}

export function buildWrapped(videos: WrappedVideo[], followers: FollowerPoint[], year: number) {
  const win = commonWindow(videos, year);
  if (!win) return null;
  const inWin = videos.filter((v) => !v.isDemo && v.publishedAt >= win.from && v.publishedAt < win.to);
  const own = inWin.filter((v) => v.group === "own");
  if (!own.length) return null;
  const ownHandle = own[0].handle;
  const share = (k: (v: WrappedVideo) => boolean) => {
    const total = inWin.filter(k).length;
    const mine = own.filter(k).length;
    return { mine, total, pct: total ? mine / total : 0 };
  };

  const topics = (Object.keys(TOPICS) as TopicKey[])
    .map((key) => {
      const hit = inWin.filter((v) => TOPICS[key].re.test([v.topic, v.hookText, v.caption].join(" ")));
      const mine = hit.filter((v) => v.group === "own");
      return { key, label: TOPICS[key].label, n: hit.length, views: sum(hit, (v) => v.views), ownN: mine.length, ownViews: sum(mine, (v) => v.views) };
    })
    .filter((t) => t.n > 0)
    .sort((a, b) => b.views - a.views);
  // assinatura: o assunto (com amostra mínima) em que a conta própria tem a maior fatia dos vídeos.
  // Black Friday é data de calendário, não assunto de produto, e fica de fora.
  const signature = topics.filter((t) => t.n >= 20 && t.key !== "black").sort((a, b) => b.ownN / b.n - a.ownN / a.n)[0] ?? null;

  const days = Array.from({ length: win.days }, () => 0);
  for (const v of own) days[dayOf(v.publishedAt) - dayOf(win.from)]++;
  const peak = days.indexOf(Math.max(...days));

  const ownMedian = median(own.map((v) => v.views).filter((x): x is number => Boolean(x)));
  const hooks = [...new Set(own.map((v) => v.hookType))]
    .flatMap((k) => {
      const list = own.filter((v) => v.hookType === k);
      const m = median(list.map((v) => v.views).filter((x): x is number => Boolean(x)));
      return k && k !== "other" && list.length >= 10 && m && ownMedian ? [{ key: k, label: hookLabel(k), n: list.length, median: m, ratio: m / ownMedian }] : [];
    })
    .sort((a, b) => b.ratio - a.ratio);

  // Reel do ano: vale o ano inteiro coletado, inclusive fora da janela comum
  const yearVideos = videos.filter((v) => !v.isDemo && new Date(v.publishedAt - TZ).getUTCFullYear() === year);
  const byViews = [...yearVideos].sort((a, b) => (b.views ?? 0) - (a.views ?? 0));
  const best = byViews.find((v) => v.group === "own") ?? null;
  const covers = [...inWin].filter((v) => v.thumb).sort((a, b) => (b.views ?? 0) - (a.views ?? 0));

  return {
    year,
    ownHandle,
    window: win,
    accounts: new Set(inWin.map((v) => v.handle)).size,
    reels: inWin.length,
    views: sum(inWin, (v) => v.views),
    own: { reels: own.length, views: sum(own, (v) => v.views), median: ownMedian, activeDays: days.filter(Boolean).length },
    topics,
    signature,
    calendar: { days, peakIndex: peak, peakDate: win.from + peak * DAY, peakCount: days[peak] },
    best: best && { id: best.id, thumb: best.thumb, topic: best.topic, views: best.views ?? 0, comments: best.comments ?? 0, likes: best.likes, publishedAt: best.publishedAt, isPinned: best.isPinned, isOverallTop: byViews[0]?.id === best.id },
    comments: { mine: sum(own, (v) => v.comments), total: sum(inWin, (v) => v.comments) },
    talking: share((v) => v.format === "talking_head"),
    askComment: share((v) => v.ctaType === "comment"),
    followers: followerGain(followers),
    hooks: { best: hooks.slice(0, 3), worst: hooks.at(-1) ?? null },
    covers: covers.slice(0, 27).map((v) => v.thumb as string),
  };
}

export type WrappedData = NonNullable<ReturnType<typeof buildWrapped>>;
