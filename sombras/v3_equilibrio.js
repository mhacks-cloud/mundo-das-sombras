// MDS EQUILIBRIO - deixa o XP mais lento (novatos e renascidos) e o AFK menos "roubado". Tudo ajustavel com !equilibrio (admin).
import fs from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { ehAdmin } from './admin.js'
const AQUI = dirname(fileURLToPath(import.meta.url)), ARQ = join(AQUI, '..', 'dados', 'equilibrio.json')
const PADRAO = {
  xpGlobal: 0.6,       // multiplica TODO o XP de caça/dungeon/boss/etc (1 = como era)
  xpNovato: 0.85,      // extra ate o nivel 30 (novatos upavam rapido demais)
  xpRenPenal: 0.12,    // cada estrela de Renascer reduz o XP em ~12% (1/(1+0.12*n)); bonus antigo de +10%/estrela foi removido
  afkXp: 0.35,         // XP que o AFK rende (35%)
  afkMaxMin: 120, afkCdMin: 30, afkVipCdMin: 10, afkDiaMin: 180,
}
let C = null
export function cfg() {
  if (C) return C
  try { C = { ...PADRAO, ...JSON.parse(fs.readFileSync(ARQ, 'utf8')) } } catch { C = { ...PADRAO } }
  return C
}
globalThis.__eqXp = (j) => {
  const c = cfg(); let f = c.xpGlobal
  if ((j?.nivel || 1) <= 30) f *= c.xpNovato
  const n = Number(j?.renascer?.n) || 0
  if (n) f /= 1 + c.xpRenPenal * n
  if (globalThis.__afkRodando) f *= c.afkXp
  return f
}
const fmtN = (v) => String(Math.round(v * 1000) / 1000)
async function cmdEq({ id, args }) {
  if (!ehAdmin(id)) return '⛔ Só administradores podem usar isso.'
  const c = cfg(), k = String(args?.[0] || '').toLowerCase(), v = Number(String(args?.[1] || '').replace(',', '.'))
  const MAPA = { xp: 'xpGlobal', novato: 'xpNovato', renascer: 'xpRenPenal', afkxp: 'afkXp', afkmax: 'afkMaxMin', afkcd: 'afkCdMin', afkvipcd: 'afkVipCdMin', afkdia: 'afkDiaMin' }
  if (k === 'resetar') { C = { ...PADRAO }; fs.writeFileSync(ARQ, JSON.stringify(C, null, 1)); return '✅ Equilíbrio voltou ao padrão.' }
  if (MAPA[k] && Number.isFinite(v) && v >= 0 && v <= 1000) {
    c[MAPA[k]] = v; try { fs.mkdirSync(dirname(ARQ), { recursive: true }); fs.writeFileSync(ARQ, JSON.stringify(c, null, 1)) } catch {}
    return `✅ ${MAPA[k]} = ${fmtN(v)}`
  }
  return `⚖️ *EQUILÍBRIO*\n━━━━━━━━━━━━━━━━━━\n• XP geral: x${fmtN(c.xpGlobal)} _(!equilibrio xp 0.5)_\n• Extra novatos (até nv30): x${fmtN(c.xpNovato)} _(novato)_\n• Penalidade por estrela de Renascer: ${fmtN(c.xpRenPenal)} _(renascer)_\n• XP no AFK: x${fmtN(c.afkXp)} _(afkxp)_\n• AFK: máx ${c.afkMaxMin} min/sessão _(afkmax)_, espera ${c.afkCdMin} min _(afkcd)_, VIP ${c.afkVipCdMin} min _(afkvipcd)_, limite ${c.afkDiaMin} min/dia _(afkdia)_\n━━━━━━━━━━━━━━━━━━\nUse: *!equilibrio CHAVE VALOR* · *!equilibrio resetar*\nMenor número = upa mais devagar.`
}
export function instalarEquilibrio(COMANDOS) { COMANDOS['!equilibrio'] = cmdEq }
