import { describe, it, expect } from "vitest";
import { buildWrapped, commonWindow, followerGain, DAY, TOPICS, type WrappedVideo } from "@/lib/wrapped";

const T = (m: number, d: number, h = 12) => Date.UTC(2026, m - 1, d, h + 3);
let seq = 0;
const v = (p: Partial<WrappedVideo>): WrappedVideo => ({
  id: `w${seq++}`, handle: "own", group: "own", publishedAt: T(10, 1), views: 100, likes: 1, comments: 1, isPinned: false, isDemo: false,
  thumb: null, hookType: "pov", format: "try_on", ctaType: "none", hookText: null, topic: null, caption: null, ...p,
});
const run = (handle: string, group: WrappedVideo["group"], from: number, n: number, p: Partial<WrappedVideo> = {}) =>
  Array.from({ length: n }, (_, i) => v({ handle, group, publishedAt: from + i * DAY, ...p }));

describe("janela comum", () => {
  it("é a interseção das contas, em dias inteiros", () => {
    const w = commonWindow([...run("own", "own", T(9, 1), 40), ...run("rival", "competitor", T(9, 20), 40)], 2026)!;
    expect(new Date(w.from).toISOString()).toBe("2026-09-20T03:00:00.000Z");
    expect(w.days).toBe(21); // 20/set a 10/out
    expect(w.to - w.from).toBe(21 * DAY);
  });
  it("ignora fixados, demonstração, outros anos e contas com poucos vídeos", () => {
    const base = run("own", "own", T(10, 1), 12);
    const w = commonWindow([...base, v({ isPinned: true, publishedAt: T(2, 1) }), v({ isDemo: true, publishedAt: T(12, 1) }), v({ publishedAt: Date.UTC(2025, 5, 1) }), v({ handle: "nova", group: "competitor", publishedAt: T(10, 5) })], 2026)!;
    expect(w.days).toBe(12);
  });
  it("sem dados devolve null", () => expect(commonWindow([], 2026)).toBeNull());
  it("um post de 23h em Brasília fica no próprio dia", () => {
    const w = commonWindow([...run("own", "own", T(10, 1), 11), v({ publishedAt: T(10, 12, 23) })], 2026)!;
    expect(w.days).toBe(12);
  });
});

describe("seguidores", () => {
  it("descarta leituras absurdas e ordena por ganho", () => {
    const g = followerGain([
      { handle: "a", followers: 38, capturedAt: 0 },
      { handle: "a", followers: 1000, capturedAt: 1 },
      { handle: "a", followers: 1100, capturedAt: 3 },
      { handle: "a", followers: 1050, capturedAt: 2 },
      { handle: "b", followers: 500, capturedAt: 1 },
      { handle: "b", followers: 490, capturedAt: 2 },
    ]);
    expect(g).toEqual([{ handle: "a", from: 1000, to: 1100, gain: 100 }, { handle: "b", from: 500, to: 490, gain: -10 }]);
  });
});

describe("fatos", () => {
  it("compara só dentro da janela, mas o Reel do ano vale o ano todo", () => {
    const vids = [
      ...run("own", "own", T(10, 1), 20, { comments: 3, topic: "tamanco transparente" }),
      ...run("rival", "competitor", T(10, 1), 20, { comments: 1, topic: "bota preta" }),
      v({ isPinned: true, publishedAt: T(9, 1), views: 9999, comments: 500, topic: "flatform" }),
    ];
    const w = buildWrapped(vids, [], 2026)!;
    expect(w.reels).toBe(40);
    expect(w.comments).toEqual({ mine: 60, total: 80 });
    expect(w.best?.views).toBe(9999);
    expect(w.best?.isOverallTop).toBe(true);
    expect(w.topics.find((t) => t.key === "transparente")).toMatchObject({ n: 20, ownN: 20 });
    expect(w.signature && w.signature.ownN / w.signature.n).toBe(1);
  });
  it("sem conta própria não há retrospectiva", () => expect(buildWrapped(run("rival", "competitor", T(10, 1), 20), [], 2026)).toBeNull());
  it("look all black não conta como Black Friday", () => {
    expect(TOPICS.black.re.test("look all black com tamanco")).toBe(false);
    expect(TOPICS.black.re.test("Black Hitzz com até 70%")).toBe(true);
  });
});
