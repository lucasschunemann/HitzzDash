import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { getWrapped, WRAPPED_YEAR } from "@/server/wrapped";
import { WrappedPlayer } from "@/components/wrapped/player";
import { EmptyState } from "@/components/ui";

export const metadata: Metadata = { title: `Wrapped ${WRAPPED_YEAR}` };

export default async function WrappedPage() {
  await connection();
  const data = await getWrapped();
  if (!data)
    return (
      <div className="grid min-h-dvh place-items-center">
        <EmptyState title="Ainda não dá para montar a retrospectiva" action={<Link href="/" className="inline-flex h-10 items-center rounded-full bg-accent px-5 text-[14px] font-medium text-on-accent">Voltar para Hoje</Link>}>
          Ela precisa de pelo menos 10 Reels de {WRAPPED_YEAR} por conta, incluindo os da conta própria.
        </EmptyState>
      </div>
    );
  return <WrappedPlayer data={data} />;
}
