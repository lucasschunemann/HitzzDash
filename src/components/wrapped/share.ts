import { C, HEART, heart, rnd, shapeOf, SPOTS } from "./layouts";

/** Desenha o cartão final (1080×1920) para salvar ou compartilhar. */
export async function shareCard({ year, lines, period }: { year: number; lines: { value: string; label: string }[]; period: string }): Promise<Blob> {
  const W = 1080;
  const H = 1920;
  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const g = cv.getContext("2d")!;
  const display = getComputedStyle(document.documentElement).getPropertyValue("--font-jost").trim() || "sans-serif";
  await Promise.all([document.fonts.load(`700 80px ${display}`), document.fonts.load(`500 40px ${display}`)]);
  g.fillStyle = C.ink;
  g.fillRect(0, 0, W, H);

  heart(SPOTS)
    .slice(0, SPOTS)
    .forEach((p, i) => {
      g.save();
      g.translate(W / 2 + p.x * 330, 640 + p.y * 330);
      g.rotate((rnd(i) - 0.5) * 0.8);
      const r = p.step * 330 * 0.5;
      g.scale(r, r);
      g.fillStyle = i % 9 === 4 ? C.pink : C.orange;
      g.fill(new Path2D(i % 9 === 4 ? HEART : shapeOf(i)));
      g.restore();
    });

  g.fillStyle = C.cream;
  g.textBaseline = "alphabetic";
  g.font = `700 112px ${display}`;
  g.letterSpacing = "-4px";
  g.textAlign = "center";
  g.fillText(`UseHitzz Wrapped ${year}`, W / 2, 200, W - 120);
  g.textAlign = "left";
  lines.slice(0, 4).forEach((l, i) => {
    const x = 90 + (i % 2) * 470;
    const y = 1260 + Math.floor(i / 2) * 270;
    g.fillStyle = C.orange;
    g.font = `700 120px ${display}`;
    g.letterSpacing = "-4px";
    g.fillText(l.value, x, y, 430);
    g.fillStyle = C.cream;
    g.font = `500 36px ${display}`;
    g.letterSpacing = "0px";
    let row = "";
    let yy = y + 56;
    for (const w of l.label.split(" ")) {
      if (g.measureText(`${row}${w}`).width > 410) {
        g.fillText(row, x, yy);
        row = "";
        yy += 44;
      }
      row += `${w} `;
    }
    g.fillText(row, x, yy);
  });
  g.fillStyle = C.cream;
  g.globalAlpha = 0.7;
  g.font = `500 30px ${display}`;
  g.fillText(period, 90, 1840, W - 180);
  return new Promise((ok, no) => cv.toBlob((b) => (b ? ok(b) : no(new Error("Não foi possível gerar a imagem"))), "image/png"));
}
