export async function register() {
  // Na Vercel não há processo contínuo: a fila roda na rotina semanal na nuvem (npm run cc -- work).
  if (process.env.NEXT_RUNTIME === "nodejs" && !process.env.VERCEL) {
    const { boot } = await import("./server/boot");
    await boot();
  }
}
