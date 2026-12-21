import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { PageHeader } from "@/components/shell";
import { Card, SectionTitle, Pill } from "@/components/ui";
import { MixBars } from "@/components/charts";
import { AccountCompare } from "@/components/account-compare";
import { AddAccountForm, AccountTable } from "@/components/account-manager";
import { accountStats } from "@/server/accounts";
import { GROUPS, FORMATS, hookLabel } from "@/lib/taxonomy";
import { fmtCompact, fmtPct } from "@/lib/format";
import { ApiButton } from "@/components/actions";
import { RefreshCw } from "lucide-react";
import { isOwner } from "@/server/role";

export const metadata: Metadata = { title: "Concorrentes" };

export default async function AccountsPage() {
  await connection();
  const stats = await accountStats();
  const owner = await isOwner();
  const order = { own: 0, competitor: 1, reference: 2 } as const;
  const sorted = [...stats].sort((a, b) => order[a.group] - order[b.group] || (b.medianViews ?? 0) - (a.medianViews ?? 0));
  return (
    <div className="mx-auto max-w-[1320px] pb-24">
      <PageHeader
        title="Concorrentes"
        subtitle="A UseHitzz ao lado das outras contas, uma métrica por vez."
        actions={
          owner && (
            <ApiButton url="/api/refresh" icon={<RefreshCw className="size-3.5" />} success="Coleta iniciada para {accounts} contas">
              Coletar todas
            </ApiButton>
          )
        }
      />
      <div className="space-y-20 px-page">
        <section aria-label="Comparação entre as contas">
          <AccountCompare accounts={sorted.map(({ id, handle, group, avatar, followers, medianViews, postsPerWeek, outlierRate, medianEngagement, viewsPerFollower }) => ({ id, handle, group, avatar, followers, medianViews, postsPerWeek, outlierRate, medianEngagement, viewsPerFollower }))} />
        </section>

        <section>
          <SectionTitle hint="Os três formatos mais usados no conjunto das contas. O resto entra em Outros.">Formatos de cada conta</SectionTitle>
          <Card className="p-6 md:p-9">
            <MixBars rows={sorted.map((s) => ({ key: String(s.id), label: `@${s.handle}`, mix: s.formatMix }))} labels={FORMATS} />
          </Card>
        </section>

        <section>
          <SectionTitle>Todos os números</SectionTitle>
          <div className="scrollbar-thin overflow-x-auto rounded-[var(--radius-card)] bg-surface px-4 py-1 shadow-sm">
            <table className="w-full min-w-[760px] text-[13px]">
              <thead>
                <tr className="border-b border-hairline text-left text-[12.5px] text-ink-3">
                  <th className="px-2 py-2.5 font-normal">Conta</th>
                  <th className="px-3 py-2.5 font-normal">Grupo</th>
                  <th className="px-3 py-2.5 text-right font-normal">Seguidores</th>
                  <th className="px-3 py-2.5 text-right font-normal">Views típicas</th>
                  <th className="px-3 py-2.5 text-right font-normal">Posts/sem</th>
                  <th className="px-3 py-2.5 text-right font-normal">Outliers</th>
                  <th className="px-3 py-2.5 text-right font-normal">Eng./view</th>
                  <th className="px-3 py-2.5 text-right font-normal">Com fala</th>
                  <th className="px-3 py-2.5 font-normal">Hook mais usado</th>
                </tr>
              </thead>
              <tbody>
                {sorted.map((s) => (
                  <tr key={s.id} className={`border-b border-hairline last:border-0 ${s.group === "own" ? "font-medium" : ""}`}>
                    <td className="px-2 py-3 font-medium">
                      @{s.handle} {s.isDemo && <Pill tone="warn">demo</Pill>}
                    </td>
                    <td className="px-3 py-3 text-ink-2">{GROUPS[s.group]}</td>
                    <td className="px-3 py-3 text-right tabular">{fmtCompact(s.followers)}</td>
                    <td className="px-3 py-3 text-right tabular">{fmtCompact(s.medianViews)}</td>
                    <td className="px-3 py-3 text-right tabular">{s.postsPerWeek.toFixed(1).replace(".", ",")}</td>
                    <td className="px-3 py-3 text-right tabular">{fmtPct(s.outlierRate, 0)}</td>
                    <td className="px-3 py-3 text-right tabular">{fmtPct(s.medianEngagement)}</td>
                    <td className="px-3 py-3 text-right tabular">{fmtPct(s.speechShare, 0)}</td>
                    <td className="px-3 py-3 text-ink-2">{hookLabel(s.topHook)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {owner && (
          <section id="gerenciar" className="scroll-mt-28">
            <SectionTitle hint="Concorrente direto, referência do mercado ou conta própria. Novas contas entram na fila de coleta na hora.">Gerenciar contas</SectionTitle>
            <div className="mb-5">
              <Suspense>
                <AddAccountForm />
              </Suspense>
            </div>
            <AccountTable accounts={sorted} />
          </section>
        )}
      </div>
    </div>
  );
}
