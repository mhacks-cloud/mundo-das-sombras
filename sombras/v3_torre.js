// MDS TORRE v2 - drops de verdade nos andares altos (materiais de aprimorar, corrompidos, equipamento) + bau a cada 25 andares + "sem azar".
// Funciona POR CIMA da !torre normal: o jogo de sempre roda e, se o andar foi vencido, entram os drops novos.
import { buscarJogador, salvar } from './banco.js'
import { ITENS } from './loja.js'
import { xpParaProximoNivel } from './config.js'
import { multXp } from './xpbonus.js'
import { subirNiveis } from './dungeon.js'

// ===== AJUSTES (mexa so aqui) =====
const OURO_POR_ANDAR = 25        // ouro extra = andar x isto (chefe x4)
const XP_POR_ANDAR = 0.0012      // xp extra = (xp do nivel) x isto x (1 + andar/100)
const CHEFE_MULT = 3             // no andar de chefe (10, 20...) as chances x3 e as quantidades x2
const BAU_A_CADA = 25            // bau especial a cada X andares
const SEM_AZAR = 4               // andares seguidos sem nenhum drop util -> o proximo vem garantido
// [item, andar minimo, chance (0 a 1), quantidade minima, quantidade maxima]
const DROPS = [
  ['pedra_bruta', 10, 0.30, 3, 6],
  ['gema_rubi', 30, 0.16, 1, 2],
  ['gema_safira', 70, 0.14, 1, 2],
  ['cristal_sombrio', 100, 0.14, 1, 2],
  ['fragmento_obsidiana', 140, 0.14, 2, 4],
  ['pocao_vida_suprema', 150, 0.12, 1, 2],
  ['pocao_mana_suprema', 150, 0.08, 1, 1],
  ['diamante_negro', 180, 0.09, 1, 2],
  ['essencia_corrompida', 200, 0.10, 1, 2],
  ['estrela_caida', 250, 0.03, 1, 1],
  ['nucleo_corrompido', 300, 0.025, 1, 1],
]
// equipamento corrompido (so se o pacote Corrompidos 2 estiver instalado)
const ANDAR_EQUIP = 200
const CH_ARMA = 0.006, CH_ARMADURA = 0.006, CH_PECA = 0.005   // por andar (chefe x3, bau 10%)

let corr = null
try { corr = await import('./v3_corrompidos.js') } catch {}

const L = '━━━━━━━━━━━━━━'
const fmt = (n) => Number(n || 0).toLocaleString('pt-BR')
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1))
const jaTem = (j, k) => (j.inventario[k] || 0) > 0 || Object.values(j.equip || {}).includes(k)

function dar(j, k, q, ganhos) {
  if (!ITENS[k]) return false
  j.inventario[k] = (j.inventario[k] || 0) + q
  ganhos.push(`${ITENS[k].emoji} ${ITENS[k].nome}${q > 1 ? ` x${q}` : ''}`)
  return true
}
function equipCorrompido(j, ch, ganhos) {
  if (!corr || !corr.chaveArmaCorr) return
  const tenta = (k, c) => { if (ITENS[k] && !jaTem(j, k) && Math.random() < c) { j.inventario[k] = 1; ganhos.push(`🌟 *${ITENS[k].nome}* (+${ITENS[k].bonus})`); return true } return false }
  tenta(corr.chaveArmaCorr(j.classe), ch.arma); tenta(corr.chaveArmaduraCorr(j.classe), ch.armadura)
  for (const k of ['corr_elmo', 'corr_colar', 'corr_botas', 'corr_anel']) tenta(k, ch.peca)
}

function drops(j, andar) {
  j.inventario ??= {}; j.equip ??= {}; j.torre ??= {}
  const chefe = andar % 10 === 0, bau = andar % BAU_A_CADA === 0
  const m = chefe ? CHEFE_MULT : 1, qm = chefe ? 2 : 1
  const ganhos = []
  for (const [k, minA, ch, a, b] of DROPS) {
    if (andar < minA || !ITENS[k]) continue
    if (Math.random() < Math.min(0.95, ch * m)) dar(j, k, rnd(a, b) * qm, ganhos)
  }
  if (andar >= ANDAR_EQUIP) equipCorrompido(j, { arma: CH_ARMA * m, armadura: CH_ARMADURA * m, peca: CH_PECA * m }, ganhos)
  // sem azar: depois de alguns andares sem nada util, vem um pacote garantido
  if (ganhos.length === 0) {
    j.torre.semUtil = (j.torre.semUtil || 0) + 1
    if (j.torre.semUtil >= SEM_AZAR) {
      const lista = DROPS.filter((d) => andar >= d[1] && ITENS[d[0]])
      for (let i = 0; i < 2 && lista.length; i++) { const d = lista[Math.floor(Math.random() * lista.length)]; dar(j, d[0], rnd(d[3], d[4]) + 1, ganhos) }
      if (ganhos.length) ganhos.push('🍀 _(sem azar: drop garantido)_')
      j.torre.semUtil = 0
    }
  } else j.torre.semUtil = 0
  let extra = ''
  if (bau) {
    const bg = []
    const ouro = andar * 150; j.ouro = (j.ouro || 0) + ouro
    dar(j, 'diamante_negro', 2 + Math.floor(andar / 150), bg)
    if (andar >= 100) dar(j, 'pocao_vida_suprema', 2, bg)
    if (andar >= 250) dar(j, 'estrela_caida', 1, bg)
    if (andar >= ANDAR_EQUIP) equipCorrompido(j, { arma: 0.10, armadura: 0.10, peca: 0.06 }, bg)
    extra = `\n🧰 *BAÚ DO ANDAR ${andar}!* 💰 +${fmt(ouro)}${bg.length ? ' · ' + bg.join(', ') : ''}`
  }
  const ouroB = Math.round(andar * OURO_POR_ANDAR * (chefe ? 4 : 1))
  const xpB = Math.round(xpParaProximoNivel(Math.min(j.nivel || 1, 199)) * XP_POR_ANDAR * (1 + andar / 100) * (chefe ? 3 : 1) * multXp(j))
  j.ouro = (j.ouro || 0) + ouroB; j.xp = (j.xp || 0) + xpB
  const antes = j.nivel, subiu = subirNiveis(j)
  let t = `\n🎁 *DROPS DA TORRE*\n`
  t += ganhos.length ? ganhos.join('\n') + '\n' : '_nada desta vez_\n'
  t += `✨ +${fmt(xpB)} XP extra · 💰 +${fmt(ouroB)} ouro extra${extra}`
  if (subiu > 0) t += `\n🌟 LEVEL UP! Nível ${antes} ➜ ${j.nivel}`
  return t
}

export function instalarTorre(COMANDOS) {
  const orig = COMANDOS['!torre']
  if (typeof orig !== 'function') { console.log('[torre] !torre original nao encontrada, nada foi trocado'); return }
  COMANDOS['!torre'] = async (ctx) => {
    const j = buscarJogador(ctx.id)
    const antes = j?.torre?.andar || 0
    const res = await orig(ctx)
    if (!j || typeof res !== 'string') return res
    const depois = j.torre?.andar || 0
    if (depois <= antes) return res
    const extra = drops(j, depois)
    await salvar()
    const cut = res.indexOf('\n⏳ Próxima subida')
    return cut >= 0 ? res.slice(0, cut) + '\n' + L + extra + res.slice(cut) : res + '\n' + L + extra
  }
}
export const _t = { drops, DROPS }
