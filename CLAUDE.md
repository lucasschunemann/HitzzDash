@AGENTS.md

## HitzzDash

- Modo gratuito: análise dos Reels, resumo semanal e roteiros são feitos pelo Claude Code com a skill `hitzz` (`.claude/skills/hitzz/SKILL.md`) e o CLI `npm run -s cc -- <comando>`.
- Produção 100% na nuvem: dashboard na Vercel (Turso, imagens WebP no próprio banco, sem worker) e a fila processada **uma vez por semana** pela rotina do Claude Code na nuvem (segunda, 3h BRT), que roda `npm run -s cc -- work` e a skill `hitzz`. O Mac é opcional, só para adiantar pedidos fora da rotina.
- Verificação: `npm test`, `npm run typecheck`, `npm run lint`, `npm run smoke`.
