/**
 * As pintas da onça. São sempre as mesmas 82, uma por dia do período, e em cada cena elas se
 * rearrumam para virar o gráfico: bolhas, grade, calendário, pilhas, barras e, no fim, um coração.
 * Unidades: a coluna central tem 100 de largura e H de altura.
 */
export const SPOTS = 82;

export const C = {
  ink: "#14100e",
  cream: "#f7f3ee",
  caramel: "#a8612c",
  orange: "#ff5a1f",
  pink: "#ffb3c7",
  wine: "#4a0d1f",
  butter: "#ffd36b",
  sky: "#a9d4ff",
} as const;

export type Spot = { x: number; y: number; r: number; rot: number; fill: string; o: number };

/** Pseudoaleatório determinístico: servidor e navegador desenham as mesmas pintas. */
export function rnd(i: number, salt = 0) {
  const s = Math.sin(i * 127.1 + salt * 311.7 + 17.3) * 43758.5453;
  return Math.round((s - Math.floor(s)) * 10_000) / 10_000;
}
const r2 = (n: number) => Math.round(n * 100) / 100;

/** Mancha orgânica fechada, raio ~1 em volta da origem. */
function blob(seed: number) {
  const n = 7;
  const p = Array.from({ length: n }, (_, k) => {
    const a = (k / n) * Math.PI * 2;
    const r = 0.8 + rnd(k, seed + 40) * 0.34;
    return [Math.cos(a) * r, Math.sin(a) * r * 0.92];
  });
  let d = `M${r2(p[0][0])} ${r2(p[0][1])}`;
  for (let k = 0; k < n; k++) {
    const [p0, p1, p2, p3] = [p[(k + n - 1) % n], p[k], p[(k + 1) % n], p[(k + 2) % n]];
    d += `C${r2(p1[0] + (p2[0] - p0[0]) / 6)} ${r2(p1[1] + (p2[1] - p0[1]) / 6)} ${r2(p2[0] - (p3[0] - p1[0]) / 6)} ${r2(p2[1] - (p3[1] - p1[1]) / 6)} ${r2(p2[0])} ${r2(p2[1])}`;
  }
  return d + "Z";
}
export const HEART = "M0 .95C-.15 .82-.95 .32-1.05-.28-1.13-.78-.72-1-.42-.94-.2-.9-.06-.74 0-.58.06-.74.2-.9.42-.94.72-1 1.13-.78 1.05-.28.95.32.15.82 0 .95Z";
const BLOBS = [0, 1, 2, 3, 4, 5].map(blob);
/** Uma em cada nove é a pinta de coração da marca. */
export const shapeOf = (i: number) => (i % 9 === 4 ? HEART : BLOBS[i % BLOBS.length]);

/** Pintas fora do gráfico: ficam nas laterais (visíveis só em telas largas). */
export function ambient(i: number, H: number, fill: string, o = 1): Spot {
  const left = i % 2 === 0;
  const d = 12 + rnd(i, 1) * 95;
  return { x: left ? -d : 100 + d, y: rnd(i, 2) * H, r: 2.2 + rnd(i, 3) * 4.6, rot: rnd(i, 4) * 360, fill, o };
}

export function build(H: number, fill: string, place: (i: number) => Partial<Spot> | null, sideFill = fill, sideO = 1): Spot[] {
  return Array.from({ length: SPOTS }, (_, i) => {
    const p = place(i);
    return p ? { x: 50, y: H / 2, r: 3, rot: (rnd(i, 5) - 0.5) * 40, fill, o: 1, ...p } : ambient(i, H, sideFill, sideO);
  });
}

type Hole = { x: number; y: number; rx: number; ry: number };
/** Pelagem: grade embaralhada que cobre a tela e abre espaço para o texto, sem pinta em cima de pinta. */
export function coat(H: number, fill: string, text: Hole): Spot[] {
  const cols = 12;
  const out = Array.from({ length: SPOTS }, (_, i) => {
    const row = Math.floor(i / cols);
    return {
      x: -62 + ((i % cols) + (row % 2) * 0.5 + (rnd(i, 6) - 0.5) * 0.5) * 20,
      y: ((row + 0.5 + (rnd(i, 7) - 0.5) * 0.5) * H) / Math.ceil(SPOTS / cols),
      r: 3.4 + rnd(i, 8) * 3.6,
      rot: rnd(i, 9) * 360,
      fill,
      o: 1,
    };
  });
  // faixa do progresso e dos botões, no alto da coluna; em telas baixas ela se junta ao texto
  const bar: Hole = { x: 50, y: 0, rx: 52, ry: 17 };
  const holes = text.y - text.ry < 32 ? [{ ...text, y: (text.y + text.ry) / 2 - 10, ry: (text.y + text.ry) / 2 + 10 }] : [text, bar];
  // superelipse: mais perto do retângulo do texto do que uma elipse
  const clear = (s: Spot) => holes.forEach((hole) => {
    const dx = (s.x - hole.x) / (hole.rx + s.r);
    const dy = (s.y - hole.y) / (hole.ry + s.r);
    const d = Math.pow(dx ** 4 + dy ** 4, 0.25) || 0.01;
    if (d >= 1) return;
    s.x = hole.x + (s.x - hole.x) / d;
    s.y = hole.y + (s.y - hole.y) / d;
  });
  for (let n = 0; n < 40; n++) {
    out.forEach(clear);
    for (let a = 0; a < SPOTS; a++)
      for (let b = a + 1; b < SPOTS; b++) {
        const [p, q] = [out[a], out[b]];
        const [dx, dy] = [q.x - p.x, q.y - p.y];
        const d = Math.hypot(dx, dy) || 0.01;
        const push = (p.r + q.r + 1.6 - d) / 2;
        if (push <= 0) continue;
        p.x -= (dx / d) * push;
        p.y -= (dy / d) * push;
        q.x += (dx / d) * push;
        q.y += (dy / d) * push;
      }
  }
  out.forEach(clear);
  return out.map((s) => ({ ...s, x: r2(s.x), y: r2(s.y), r: r2(s.r), rot: r2(s.rot) }));
}

/** Empacota círculos: cada um encosta nos anteriores no ponto livre mais perto do centro. */
export function pack(radii: number[], gap = 1.6): { x: number; y: number }[] {
  const out: { x: number; y: number }[] = [];
  radii.forEach((r, i) => {
    if (i === 0) return out.push({ x: 0, y: 0 });
    let best = { x: 0, y: 0, cost: Infinity };
    out.forEach((q, k) => {
      const reach = r + radii[k] + gap;
      for (let a = 0; a < 90; a++) {
        const t = (a / 90) * Math.PI * 2 + i;
        const p = { x: q.x + Math.cos(t) * reach, y: q.y + Math.sin(t) * reach };
        const cost = Math.hypot(p.x, p.y);
        if (cost < best.cost && out.every((o, m) => m === k || Math.hypot(p.x - o.x, p.y - o.y) >= r + radii[m] + gap)) best = { ...p, cost };
      }
    });
    out.push({ x: best.x, y: best.y });
  });
  return out;
}

const inHeart = (x: number, y: number) => Math.pow(x * x + y * y - 1, 3) - x * x * y * y * y <= 0;
/** Pontos de uma grade dentro do coração: a grade mais cheia que não passa de n pontos. */
export function heart(n: number): { x: number; y: number; step: number }[] {
  let best: { x: number; y: number; step: number }[] = [];
  for (let step = 0.34; step > 0.12; step -= 0.004) {
    const pts: typeof best = [];
    // colunas espelhadas a partir do eixo, para o coração sair simétrico
    for (let y = -1.02, row = 0; y < 1.3; y += step * 0.88, row++)
      for (let k = -10; k <= 10; k++) {
        const x = (k + (row % 2) / 2) * step;
        if (inHeart(x, y)) pts.push({ x: r2(x), y: r2(-y), step });
      }
    if (pts.length <= n && pts.length > best.length) best = pts;
  }
  return best;
}
