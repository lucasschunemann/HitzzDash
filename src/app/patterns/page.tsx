import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { PageHeader } from "@/components/shell";
import { Card, Pill, SectionTitle, EmptyState } from "@/components/ui";
import { EvidenceBadge } from "@/components/badges";
import { Heatmap } from "@/components/charts";
import { VideoChip } from "@/components/video-card";
import { CoverFan } from "@/components/cover-fan";
import { PatternExplorer } from "@/components/pattern-explorer";
import { RankingCard, TrendList, EvidenceLegend, type LabeledStat } from "@/components/patterns-view";
import { getInsights, labelFor, DIM_LABEL, type Dimension } from "@/server/insights";
import { loadVideos, toClientRow, type ClientVideoRow } from "@/server/data";
import { EVIDENCE_HINT, type GroupStat } from "@/lib/patterns";
import { HOOK_TYPES, THEMES, FORMATS } from "@/lib/taxonomy";
import { fmtPct, fmtScore } from "@/lib/format";
import { isOwner } from "@/server/role";

export const metadata: Metadata = { title: "Padrões" };

export default async function PatternsPage() {
  await connection();
  const ins = await getInsights();
  const owner = await isOwner();
  const { byId } = await loadVideos();
  const rows: Record<string, ClientVideoRow> = {};
  const add = (ids: string[]) => ids.forEach((id) => byId.get(id) && (rows[id] = toClientRow(byId.get(id)!)));
  const lab = (dim: Dimension, list: GroupStat[]): LabeledStat[] => list.map((s) => (add(s.topIds), { ...s, label: labelFor(dim, s.key) }));
  const hooks = lab("hookType", ins.hooks);
  const formats = lab("format", ins.formats);
  const themes = lab("theme", ins.themes);
  const ctas = lab("ctaType", ins.ctas.filter((c) => c.key !== "none" || c.n >= 5));
  const offers = lab("offerType", ins.offers);
  const structures = lab("structure", ins.structures.slice(0, 8));
  ins.topPatterns.forEach((p) => add(p.ids));
  ins.themeTrends.forEach((t) => add(t.ids));
  ins.gaps.forEach((g) => add(g.ids));
  ins.openings.forEach((o) => add(o.ids));
  const themeLabels = Object.fromEntries(Object.entries(THEMES));
  const hookLabels = Object.fromEntries(Object.entries(HOOK_TYPES).map(([k, v]) => [k, v.label]));
  const formatLabels = Object.fromEntries(Object.entries(FORMATS));

  if (ins.totals.analyzed < 3) {
    return (
      <div>
        <PageHeader title="Padrões" />
        <EmptyState title="Ainda não há vídeos analisados suficientes">Adicione contas e rode uma coleta. Os padrões aparecem a partir de alguns vídeos analisados.</EmptyState>
      </div>
    );
  }

  const panel = "p-5 md:p-7";
  const trend = (title: string, hint: string, list: (typeof ins)["hookTrends"], labels: Record<string, string>) => (
    <Card className={panel}>
      <SectionTitle hint={hint}>{title}</SectionTitle>
      <TrendList trends={list} labelOf={labels} rows={rows} />
    </Card>
  );
  const two = "grid items-start gap-5 lg:grid-cols-2";

  const tabs = [
    {
      id: "hooks",
      label: "Hooks",
      content: (
        <div className={two}>
          <RankingCard title="Tipos de hook" hint="Score mediano por tipo de abertura." stats={hooks} rows={rows} scriptParam={owner ? "hook" : undefined} />
          {trend("Hooks em movimento", "Últimas 3 semanas contra as 3 anteriores.", ins.hookTrends, hookLabels)}
        </div>
      ),
    },
    {
      id: "formatos",
      label: "Formatos",
      content: (
        <div className={two}>
          <RankingCard title="Formatos" hint="Score mediano por formato de vídeo." stats={formats} rows={rows} />
          {trend("Formatos em movimento", "Últimas 3 semanas contra as 3 anteriores.", ins.formatTrends, formatLabels)}
        </div>
      ),
    },
    {
      id: "temas",
      label: "Temas",
      content: (
        <div className="space-y-5">
          <div className={two}>
            <RankingCard title="Temas" hint="Score mediano por tema central." stats={themes} rows={rows} scriptParam={owner ? "theme" : undefined} />
            {trend("Temas em movimento", "Volume e score recentes contra os anteriores.", ins.themeTrends, themeLabels)}
          </div>
          <Card className={panel}>
            <SectionTitle hint="Quantos vídeos de cada tema o mercado publicou por semana. Passe o mouse para ver o score médio.">Temas por semana</SectionTitle>
            <Heatmap weeks={ins.heat.weeks} rows={ins.heat.rows} labels={themeLabels} />
          </Card>
        </div>
      ),
    },
    {
      id: "estruturas",
      label: "Estruturas",
      content: (
        <div className={two}>
          <RankingCard title="Estruturas de vídeo" hint="Sequência de partes do vídeo, a partir de 3 vídeos com a mesma sequência." stats={structures} rows={rows} />
          <Card className={panel}>
            <SectionTitle hint="Trechos que se repetem nas aberturas de vídeos acima do normal. Números e preços foram normalizados.">Frases de abertura recorrentes</SectionTitle>
            {ins.openings.length === 0 ? (
              <p className="py-6 text-center text-[13px] text-ink-3">Nenhuma frase se repete em 2 ou mais vídeos acima do normal ainda.</p>
            ) : (
              <div className="divide-y divide-hairline">
                {ins.openings.map((o) => (
                  <div key={o.phrase} className="flex flex-wrap items-center gap-3 py-3">
                    <span className="font-display text-[17px] font-semibold tracking-[-0.01em] text-ink">“{o.phrase}…”</span>
                    <span className="text-[12.5px] text-ink-3 tabular">
                      {o.hits} de {o.total} vídeos com essa abertura foram acima do normal
                    </span>
                    <span className="ml-auto flex gap-1">
                      {o.ids.slice(0, 2).map((id) => (rows[id] ? <VideoChip key={id} row={rows[id]} list={o.ids} /> : null))}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      ),
    },
    {
      id: "ctas",
      label: "CTAs",
      content: (
        <div className={two}>
          <RankingCard title="CTAs por score" hint="Score mediano dos vídeos por tipo de CTA." stats={ctas} rows={rows} />
          <RankingCard title="CTAs por engajamento" hint="Curtidas e comentários por view em cada tipo de CTA." stats={[...ctas].sort((a, b) => (b.medianEngagement ?? 0) - (a.medianEngagement ?? 0))} rows={rows} metric="engagement" />
        </div>
      ),
    },
    { id: "ofertas", label: "Ofertas", content: <RankingCard title="Tipos de oferta" hint="Score mediano por tipo de oferta: desconto, lançamento, frete, parcelamento." stats={offers} rows={rows} /> },
  ];

  return (
    <div className="mx-auto max-w-[1320px] pb-24">
      <PageHeader
        title="Padrões"
        subtitle={
          <>
            Baseado em {ins.totals.market} vídeos de concorrentes e referências{ins.totals.demo ? ` (${ins.totals.demo} de demonstração)` : ""}. A conta própria entra só nas lacunas e comparações.
          </>
        }
      />
      <section>
        <div className="px-page">
          <SectionTitle hint="Em ordem de diferença de score, tamanho da amostra e força da evidência. Padrões que descrevem os mesmos vídeos vêm juntos.">Os padrões que importam agora</SectionTitle>
        </div>
        <div className="shelf shelf-bleed no-scrollbar flex gap-4 overflow-x-auto pb-8 pt-1 md:gap-5">
          {ins.topPatterns.map((p) => {
            const vids = p.ids.map((id) => rows[id]).filter(Boolean);
            return (
              <Card key={p.id} className="flex w-[min(86vw,400px)] shrink-0 flex-col rounded-[32px] p-6 md:p-7">
                <div className="grid place-items-center rounded-[24px] bg-surface-2 pb-2 pt-7">
                  <CoverFan rows={vids} list={p.ids} size={96} />
                </div>
                <p className="mt-6 text-[14px] text-ink-2">{DIM_LABEL[p.dimension]}</p>
                <h3 className="font-display text-[26px] font-semibold leading-[1.1] tracking-[-0.025em] text-ink">{p.label}</h3>
                <p className="mt-3 text-[14.5px] leading-relaxed text-ink-2">{p.statement}</p>
                {p.alsoAs.length > 0 && <p className="mt-2 text-[13px] text-ink-3">Os mesmos vídeos também aparecem como {p.alsoAs.join(", ")}.</p>}
                <p className="mt-4 text-[14.5px] font-medium leading-relaxed text-ink">{p.action}</p>
                <div className="mt-auto flex flex-wrap items-center gap-2 pt-6">
                  <EvidenceBadge level={p.evidence} hint={p.evidenceHint} />
                  <span className="text-[12.5px] text-ink-3 tabular">
                    {p.n} vídeos de {p.nAccounts} {p.nAccounts === 1 ? "conta" : "contas"}, {fmtPct(p.hitRate, 0)} acima do normal
                  </span>
                </div>
              </Card>
            );
          })}
        </div>
        {ins.weakPatterns.length > 0 && (
          <p className="max-w-[90ch] px-page text-[13.5px] leading-relaxed text-ink-2">
            <span className="font-medium text-ink">Abaixo do geral: </span>
            {ins.weakPatterns.map((p) => `${DIM_LABEL[p.dimension].toLowerCase()} "${p.label}" (${fmtScore(p.lift)}, ${p.n} vídeos)`).join("; ")}.
          </p>
        )}
      </section>

      <div className="mt-20 space-y-24 px-page">
        <section>
          <SectionTitle hint="Toque numa barra para ver os vídeos por trás do número.">Compare por dimensão</SectionTitle>
          <PatternExplorer tabs={tabs} />
        </section>

        <section id="lacunas" className="scroll-mt-28">
          <SectionTitle hint="Temas, formatos e hooks que funcionam no mercado e a UseHitzz não usa, ou que quase ninguém explora.">Lacunas</SectionTitle>
          {ins.gaps.length === 0 ? (
            <Card>
              <EmptyState title="Nenhuma lacuna clara">Adicione a conta própria em Configurações para comparar a cobertura.</EmptyState>
            </Card>
          ) : (
            <div className="stagger grid gap-4 lg:grid-cols-2">
              {ins.gaps.slice(0, 10).map((g) => {
                const dim = g.dimension as Dimension;
                const label = labelFor(dim, g.key);
                return (
                  <Card key={`${g.dimension}:${g.key}`} className="p-6">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Pill>{DIM_LABEL[dim]}</Pill>
                      <span className="mr-1 font-display text-[20px] font-semibold tracking-[-0.015em]">{label}</span>
                      <Pill tone={g.kind.startsWith("concorrentes") ? "accent" : "outline"}>{g.kind}</Pill>
                    </div>
                    <p className="mt-1.5 text-[12.5px] text-ink-2 tabular">
                      Mercado: {g.marketN} vídeos ({fmtPct(g.marketShare, 0)}) · UseHitzz: {g.ownN} ({fmtPct(g.ownShare, 0)})
                      {g.medianScore !== null && ` · score mediano no mercado ${fmtScore(g.medianScore)}`}
                    </p>
                    {g.kind === "mercado pouco explora" && <p className="mt-1 text-[12px] text-ink-3">Pouca amostra: é uma aposta de diferenciação, não um padrão comprovado.</p>}
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      {g.ids.map((id) => (rows[id] ? <VideoChip key={id} row={rows[id]} list={g.ids} /> : null))}
                      {owner && (dim === "theme" || dim === "hookType") && (
                        <Link href={`/scripts?new=1&${dim === "theme" ? "theme" : "hook"}=${g.key}`} className="ml-auto inline-flex h-8 items-center rounded-full bg-accent-soft px-3.5 text-[13px] font-medium text-ink transition-[background-color,transform] duration-300 hover:bg-active active:scale-95">
                          Criar roteiro
                        </Link>
                      )}
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </section>

        <section id="metodo" className="scroll-mt-28">
          <Card className="bg-surface-2 p-6 ring-0 md:p-8">
            <SectionTitle>Como ler estes números</SectionTitle>
            <div className="max-w-[75ch] space-y-3 text-[14px] leading-relaxed text-ink-2">
              <p>
                <b className="text-ink">Score</b> compara cada vídeo com a mediana das últimas publicações maduras da própria conta, em escala log₂, dividido pela dispersão típica da conta. 0 é o normal da conta; +1 é cerca de uma “oscilação típica” acima. Assim uma conta pequena e uma grande ficam na mesma régua.
              </p>
              <p>
                <b className="text-ink">Correlação não é causa.</b> Com {ins.totals.accounts} contas, muitos padrões refletem o estilo de uma marca. Por isso cada padrão mostra quantas contas o sustentam e o intervalo de confiança (bootstrap, 90%).
              </p>
            </div>
            <div className="mt-4">
              <EvidenceLegend />
            </div>
            <p className="mt-3 text-[12px] text-ink-3">{EVIDENCE_HINT.anedótica}</p>
          </Card>
        </section>
      </div>
    </div>
  );
}
