import Link from "next/link";
import { connection } from "next/server";
import { RefreshCw, Sparkles, PenLine, CircleAlert, CircleCheck, Clock3, Loader } from "lucide-react";
import { PageHeader } from "@/components/shell";
import { Card, Pill, SectionTitle, EmptyState, Stat } from "@/components/ui";
import { EvidenceBadge } from "@/components/badges";
import { ApiButton } from "@/components/actions";
import { VideoCard, VideoChip } from "@/components/video-card";
import { OutlierScatter } from "@/components/charts";
import { getInsights } from "@/server/insights";
import { latestDigest } from "@/server/digest";
import { loadVideos, toClientRow, requestNow, type ClientVideoRow } from "@/server/data";
import { CoverFan } from "@/components/cover-fan";
import { StoryCard } from "@/components/story-card";
import { WrappedPromo } from "@/components/wrapped/promo";
import { db, schema } from "@/db";
import { EVIDENCE_HINT } from "@/lib/patterns";
import { GROUPS } from "@/lib/taxonomy";
import { fmtAgo } from "@/lib/format";
import { hasKey, analyzerMode } from "@/server/env";
import { ccSummary } from "@/server/claude-code";
import { ClaudeCodeCard } from "@/components/claude-code-card";
import { isOwner } from "@/server/role";

export default async function TodayPage() {
  await connection();
  const ins = await getInsights();
  const digest = await latestDigest();
  const { rows, byId } = await loadVideos();
  const accounts = await db.select().from(schema.accounts).all();
  const scriptCount = (await db.select({ id: schema.scripts.id }).from(schema.scripts).all()).length;
  const client = (id: string) => {
    const r = byId.get(id);
    return r ? toClientRow(r) : null;
  };
  const outliers = (ins.outliersWeek.length >= 3 ? ins.outliersWeek : ins.outliersRecent).map(toClientRow);
  const outlierIds = outliers.map((o) => o.id);
  const recent = rows.filter((r) => r.publishedAt > requestNow() - 60 * 86_400_000).map(toClientRow);
  const storyCovers = [...new Set(digest.data.patterns.flatMap((p) => p.videoIds))].map(client).filter((r): r is ClientVideoRow => Boolean(r?.thumb)).slice(0, 3);
  const owner = await isOwner();
  const today = new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });

  return (
    <div className="mx-auto max-w-[1320px] pb-24">
      <PageHeader
        title="Hoje"
        subtitle={
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
            <span className="first-letter:uppercase">{today}</span>
            {ins.totals.demo > 0 && <Pill tone="warn">inclui {ins.totals.demo} vídeos de demonstração</Pill>}
          </span>
        }
        actions={
          <>
            {owner && (
              <ApiButton url="/api/refresh" icon={<RefreshCw className="size-3.5" />} success="Coleta iniciada para {accounts} contas">
                Atualizar agora
              </ApiButton>
            )}
            {owner && (
              <Link href="/scripts?new=1" className="inline-flex h-9 items-center gap-1.5 rounded-full bg-accent px-4 text-[13.5px] font-medium text-on-accent shadow-sm transition-[background-color,transform] duration-150 hover:bg-accent-hover active:scale-[0.97]">
                <PenLine className="size-3.5" /> Gerar roteiro
              </Link>
            )}
          </>
        }
      />

      {/* Destaques: resumo da semana e retrospectiva */}
      <div className="grid gap-4 px-page md:gap-5 xl:grid-cols-[1.75fr_1fr]">
        <StoryCard
          id="resumo"
          title={digest.data.headline}
          teaser={digest.data.summary}
          meta={
            <>
              <span className="block font-medium text-ink">Resumo da semana</span>
              {digest.saved ? `Escrito ${fmtAgo(digest.createdAt)}${digest.generator === "heuristic" ? ", sem IA" : digest.generator === "claude-code" ? " pelo Claude Code" : ""}` : "Calculado agora, sem IA"}
            </>
          }
          art={<CoverFan rows={storyCovers} list={storyCovers.map((r) => r.id)} size={104} />}
        >
          <p className="mt-6 text-[17px] leading-[1.65] text-ink-2 md:text-[19px]">{digest.data.summary}</p>
          <div className="mt-12 space-y-12">
            {digest.data.patterns.map((p, i) => (
              <section key={i}>
                <h3 className="font-display text-[22px] font-semibold leading-snug tracking-[-0.015em] text-ink">{p.title}</h3>
                <p className="mt-2 text-[15.5px] leading-relaxed text-ink-2">{p.insight}</p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <EvidenceBadge level={p.strength} hint={EVIDENCE_HINT[p.strength]} />
                  <span className="text-[13px] text-ink-3 tabular">{p.evidence}</span>
                </div>
                <p className="mt-4 rounded-[20px] bg-brand-soft px-5 py-4 text-[15px] font-medium leading-relaxed text-ink">{p.action}</p>
                {p.videoIds.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {p.videoIds.map((id) => {
                      const r = client(id);
                      return r ? <VideoChip key={id} row={r} list={p.videoIds} /> : null;
                    })}
                  </div>
                )}
              </section>
            ))}
          </div>
          {digest.data.watchOut.length > 0 && (
            <div className="mt-12 rounded-[24px] bg-surface-2 p-6">
              <h3 className="font-display text-[18px] font-semibold text-ink">Cuidado com</h3>
              <ul className="mt-2 space-y-2 text-[15px] leading-relaxed text-ink-2">
                {digest.data.watchOut.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            </div>
          )}
          {owner && (
            <div className="mt-10">
              <ApiButton url="/api/digest" success="Resumo na fila; aparece aqui quando ficar pronto">
                Gerar de novo
              </ApiButton>
            </div>
          )}
        </StoryCard>
        <WrappedPromo />
      </div>

      {/* Números */}
      <div className="mx-5 mt-14 grid grid-cols-2 gap-y-10 md:mx-10 xl:mx-[72px] xl:grid-cols-4 xl:divide-x xl:divide-hairline-strong">
        {[
          { label: "Vídeos analisados", value: ins.totals.analyzed, sub: `de ${ins.totals.videos} coletados` },
          { label: "Outliers em 7 dias", value: ins.outliersWeek.length, sub: "acima do normal da própria conta" },
          { label: "Contas monitoradas", value: accounts.filter((a) => a.active).length, sub: `${accounts.filter((a) => a.group === "competitor").length} concorrentes diretos` },
          { label: "Roteiros prontos", value: scriptCount, sub: "no histórico" },
        ].map((k) => (
          <div key={k.label} className="pr-4 xl:px-8 xl:first:pl-0">
            <Stat {...k} />
          </div>
        ))}
      </div>

      {/* Oportunidades */}
      <section className="mt-20" aria-labelledby="opps">
        <div className="px-page">
          <SectionTitle id="opps" hint="Onde há mais chance de um Reel ir bem agora, com os vídeos que sustentam cada uma.">
            O que gravar a seguir
          </SectionTitle>
        </div>
        {ins.opportunities.length === 0 ? (
          <div className="px-page">
            <Card>
              <EmptyState icon={<Sparkles className="size-5" />} title="Sem oportunidades claras ainda">
                Colete e analise mais vídeos para os padrões aparecerem.
              </EmptyState>
            </Card>
          </div>
        ) : (
          <div className="shelf shelf-bleed no-scrollbar flex gap-4 overflow-x-auto pb-8 pt-1 md:gap-5">
            {ins.opportunities.map((o) => {
              const q = new URLSearchParams({ new: "1", ...(o.seed.theme ? { theme: o.seed.theme } : {}), ...(o.seed.hookType ? { hook: o.seed.hookType } : {}) });
              const covers = o.ids.map(client).filter((r): r is ClientVideoRow => Boolean(r?.thumb));
              return (
                <article key={o.id} className="flex w-[min(340px,82vw)] shrink-0 flex-col rounded-[28px] bg-surface p-6 shadow-sm">
                  <CoverFan rows={covers} list={o.ids} size={84} className="mx-auto mb-5" />
                  <h3 className="font-display text-[20px] font-semibold leading-[1.2] tracking-[-0.015em] text-ink">{o.title}</h3>
                  <p className="mt-2 text-[14px] leading-relaxed text-ink-2">{o.why}</p>
                  <p className="mt-3 text-[14px] font-medium leading-relaxed text-ink">{o.action}</p>
                  <div className="mt-auto flex items-center justify-between gap-2 pt-5">
                    <EvidenceBadge level={o.evidence} hint={EVIDENCE_HINT[o.evidence]} />
                    {owner && (
                      <Link href={`/scripts?${q}`} className="inline-flex h-8 items-center rounded-full bg-accent-soft px-3.5 text-[13px] font-medium text-ink transition-[background-color,transform] duration-300 hover:bg-active active:scale-95">
                        Gerar roteiro
                      </Link>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Outliers */}
      <section className="mt-14" aria-labelledby="outliers">
        <div className="px-page"><SectionTitle
          id="outliers"
          hint={ins.outliersWeek.length >= 3 ? "Publicados nos últimos 7 dias, acima do normal da própria conta" : "Poucos outliers nesta semana; mostrando breakouts dos últimos 30 dias"}
          action={<SeeAll href="/videos?band=breakout">Ver todos</SeeAll>}
        >
          Outliers {ins.outliersWeek.length >= 3 ? "da semana" : "recentes"}
        </SectionTitle></div>
        {outliers.length ? (
          <div className="shelf shelf-bleed no-scrollbar flex gap-4 overflow-x-auto pb-6 pt-1 md:gap-5">
            {outliers.map((r) => (
              <VideoCard key={r.id} row={r} list={outlierIds} size="lg" />
            ))}
          </div>
        ) : (
          <Card className="mx-5 md:mx-10">
            <EmptyState title="Nenhum outlier recente">Quando um vídeo passar de 2× a mediana da conta, ele aparece aqui e você recebe uma notificação.</EmptyState>
          </Card>
        )}
      </section>

      <section className="mt-20 px-page" aria-labelledby="scatter">
        <SectionTitle id="scatter" hint="Cada ponto é um Reel. Acima de 0 = melhor que a mediana da própria conta.">
          Desempenho ao longo do tempo
        </SectionTitle>
        <Card className="p-5 md:p-8">
          <OutlierScatter rows={recent} now={requestNow()} />
        </Card>
      </section>

      {owner && analyzerMode() === "claude_code" && (
        <div className="mt-20 px-page">
          <ClaudeCodeCard {...(await ccSummary())} />
        </div>
      )}

      {/* Status */}
      <section className="mt-20 px-page" aria-labelledby="status">
        <SectionTitle
          id="status"
          hint={hasKey("apify") ? "Coleta automática configurada em Configurações" : "Configure APIFY_TOKEN para coletar dados reais"}
          action={owner ? <SeeAll href="/accounts#gerenciar">Gerenciar contas</SeeAll> : undefined}
        >
          Última atualização
        </SectionTitle>
        <div className="overflow-hidden rounded-[24px] bg-surface shadow-sm">
          {accounts.map((a) => {
            const vids = rows.filter((r) => r.accountId === a.id);
            const pending = vids.filter((r) => ["pending", "running", "blocked", "failed"].some((s) => Object.values(r.status).includes(s as never))).length;
            const Icon = a.lastScrapeStatus === "running" ? Loader : a.lastScrapeStatus === "error" ? CircleAlert : a.lastScrapedAt ? CircleCheck : Clock3;
            return (
              <div key={a.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-hairline px-5 py-4 text-[14px] last:border-0">
                <Icon className={`size-4 ${a.lastScrapeStatus === "error" ? "text-bad" : a.lastScrapedAt ? "text-good" : "text-ink-3"} ${a.lastScrapeStatus === "running" ? "animate-spin" : ""}`} />
                <Link href={`/videos?account=${a.id}`} className="link-underline min-w-32 font-medium text-ink">
                  @{a.handle}
                </Link>
                <span className="text-ink-3">{GROUPS[a.group]}</span>
                <span className="text-ink-2">{a.lastScrapedAt ? `coletado ${fmtAgo(a.lastScrapedAt)}` : a.isDemo ? "só dados de demonstração" : "nunca coletado"}</span>
                <span className="ml-auto text-[13px] text-ink-3 tabular">
                  {vids.length} vídeos{pending ? ` · ${pending} com etapas pendentes` : ""}
                </span>
                {a.lastError && <span className="w-full pl-8 text-[12.5px] text-bad">{a.lastError}</span>}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function SeeAll({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="group inline-flex shrink-0 items-center gap-1 rounded-full bg-accent-soft px-3.5 py-1.5 text-[13px] font-medium text-ink transition-[background-color,transform] duration-300 hover:bg-active active:scale-95">
      {children}
    </Link>
  );
}
