// MDS RUNAS - sistema de encantamento. 4 tipos x 7 raridades (Comum, Incomum, Rara, Epica, Lendaria, Mitica, Espacial).
// Cada slot de equipamento (arma, armadura, elmo, colar, botas, anel) recebe 1 runa engastada que da bonus de status permanente.
// Runas caem na Torre Hardcore e no torneio. Da pra fundir 3 runas iguais em 1 da raridade seguinte.
// Comandos: !runas | !runa engastar SLOT TIPO RARIDADE | !runa remover SLOT | !runa fundir TIPO RARIDADE | !runa tabela
import { buscarJogador, salvar } from './banco.js'
import { ITENS } from './loja.js'
import { subirNiveis } from './dungeon.js'
import { xpParaProximoNivel } from './config.js'

export const TIERS = [
  { id: 'comum', nome: 'Comum', e: '⚪' }, { id: 'incomum', nome: 'Incomum', e: '🟢' }, { id: 'rara', nome: 'Rara', e: '🔵' },
  { id: 'epica', nome: 'Épica', e: '🟣' }, { id: 'lendaria', nome: 'Lendária', e: '🟠' }, { id: 'mitica', nome: 'Mítica', e: '🔴' },
  { id: 'espacial', nome: 'Espacial', e: '🌌' },
]
// tipo -> campo do jogador e valores por raridade
export const TIPOS = {
  forca: { nome: 'Força', e: '⚔️', campo: 'ataque', rot: 'Ataque', v: [3, 6, 10, 16, 25, 40, 65] },
  escudo: { nome: 'Escudo', e: '🛡️', campo: 'defesa', rot: 'Defesa', v: [3, 6, 10, 16, 25, 40, 65] },
  vida: { nome: 'Vida', e: '❤️', campo: 'hpMax', rot: 'Vida máx', v: [20, 40, 70, 110, 170, 270, 450] },
  vento: { nome: 'Vento', e: '💨', campo: 'agilidade', rot: 'Agilidade', v: [1, 2, 3, 5, 8, 12, 20] },
  mana: { nome: 'Mana', e: '🔵', campo: 'mpMax', rot: 'Mana máx', v: [10, 20, 35, 55, 85, 135, 220] },
  // ---- runas de EFEITO (valores em %). sangue/furia/espinhos/regen valem na Torre Hardcore e no Torneio; saber/fortuna valem em !cacar, !dungeon, !dg e na HC
  sangue: { nome: 'Sangue', e: '🩸', pct: true, rot: 'Roubo de vida', v: [2, 3, 4, 6, 8, 11, 15], onde: 'HC e Torneio: cura % do dano que você causa' },
  furia: { nome: 'Fúria', e: '🎯', pct: true, rot: 'Chance de crítico', v: [2, 3, 5, 7, 10, 14, 20], onde: 'HC e Torneio: +% de chance de acerto crítico (dano x2)' },
  espinhos: { nome: 'Espinhos', e: '🌵', pct: true, rot: 'Reflexo de dano', v: [3, 5, 8, 12, 17, 24, 35], onde: 'HC e Torneio: devolve % do dano que você recebe' },
  regen: { nome: 'Regeneração', e: '💚', pct: true, rot: 'Cura por andar', v: [1, 1.5, 2, 3, 4, 6, 9], onde: 'HC: recupera % da vida máx ao vencer um andar' },
  saber: { nome: 'Saber', e: '📚', pct: true, rot: 'XP extra', v: [1, 2, 3, 5, 7, 10, 15], onde: '+% XP em !cacar, !dungeon, !dg e Hardcore' },
  fortuna: { nome: 'Fortuna', e: '💰', pct: true, rot: 'Ouro extra', v: [2, 3, 5, 8, 12, 17, 25], onde: '+% ouro em !cacar, !dungeon, !dg e Hardcore' },
}
const SLOTS = ['arma', 'armadura', 'elmo', 'colar', 'botas', 'anel']
const FUNDIR = [1, 1, 0.9, 0.8, 0.6, 0.35] // chance de comum->incomum ... mitica->espacial
const L = '━━━━━━━━━━━━━━━━━━'
const chave = (t, i) => `runa_${t}_${TIERS[i].id}`
for (const t of Object.keys(TIPOS)) for (let i = 0; i < TIERS.length; i++) {
  ITENS[chave(t, i)] ??= { nome: `Runa de ${TIPOS[t].nome} ${TIERS[i].nome}`, emoji: TIERS[i].e, tipo: 'material', preco: 0, nivel: 1 }
}
const sa = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()
const bonus = (t, i) => TIPOS[t].v[i]
const sufixo = (t) => (TIPOS[t].pct ? '%' : '')
const rotulo = (t, i) => `${TIERS[i].e} Runa de ${TIPOS[t].nome} ${TIERS[i].nome} (+${bonus(t, i)}${sufixo(t)} ${TIPOS[t].rot})`
// soma (em fração, ex.: 0.12) dos efeitos de um tipo engastados no jogador
export const efeito = (j, t) => Object.values(j?.runas || {}).reduce((a, x) => a + (x && x.t === t ? TIPOS[t].v[x.i] / 100 : 0), 0)
export const efeitosDe = (j) => ({ sangue: efeito(j, 'sangue'), furia: efeito(j, 'furia'), espinhos: efeito(j, 'espinhos'), regen: efeito(j, 'regen'), saber: efeito(j, 'saber'), fortuna: efeito(j, 'fortuna') })
const muda = (j, t, i, sinal) => { const c = TIPOS[t].campo; if (!c) return; j[c] = Math.max(1, (j[c] || 0) + sinal * bonus(t, i)) }
const achaTier = (s) => { s = sa(s); return TIERS.findIndex((x) => x.id === s || sa(x.nome) === s) }
const achaTipo = (s) => { s = sa(s); return Object.keys(TIPOS).find((k) => k === s || sa(TIPOS[k].nome) === s) }
const tem = (j, k) => j.inventario?.[k] || 0
function tira(j, k, q = 1) { j.inventario[k] -= q; if (j.inventario[k] <= 0) delete j.inventario[k] }

export function darRuna(j, tipo, tier, q = 1) { j.inventario ??= {}; const k = chave(tipo, tier); j.inventario[k] = (j.inventario[k] || 0) + q; return rotulo(tipo, tier) + (q > 1 ? ` x${q}` : '') }
// sorteia a raridade conforme o andar (e um empurrao opcional)
const PESOS = [[1, 60], [5, 22], [15, 8], [30, 2.5], [50, 0.6], [80, 0.2], [120, 0.03]]
export function sortearTier(andar, up = 0) {
  const w = PESOS.map(([min, p], i) => (andar >= min ? p * (i === 0 ? Math.max(0.1, 1 - andar / 80) : 1) * (i >= 3 ? 1 + up : 1) : 0))
  let r = Math.random() * w.reduce((a, b) => a + b, 0)
  for (let i = 0; i < w.length; i++) { r -= w[i]; if (r <= 0) return i }
  return 0
}
export function sortearRuna(j, andar, up = 0) { const tipos = Object.keys(TIPOS); return darRuna(j, tipos[Math.floor(Math.random() * tipos.length)], sortearTier(andar, up)) }

function engastadas(j) { j.runas ??= {}; return j.runas }
function resumo(j) {
  const r = engastadas(j)
  const lin = SLOTS.map((s) => { const x = r[s]; return `${s}: ${x ? rotulo(x.t, x.i) : '_sem runa_'}` })
  const inv = []
  for (const t of Object.keys(TIPOS)) for (let i = TIERS.length - 1; i >= 0; i--) { const q = tem(j, chave(t, i)); if (q) inv.push(`${TIERS[i].e} ${TIPOS[t].e} ${TIPOS[t].nome} ${TIERS[i].nome} x${q}`) }
  return `🔮 *RUNAS*\n${L}\n*Engastadas*\n${lin.join('\n')}\n${L}\n*Na mochila*\n${inv.join('\n') || '_nenhuma (dropam na !hardcore e no !torneio)_'}\n${L}\n▶️ *!runa engastar arma forca epica*\n🔁 *!runa fundir forca comum* (3 → 1 da próxima)\n♻️ *!runa remover arma* · 📊 *!runa tabela*`
}
function tabela() {
  const lin = (t) => `${TIPOS[t].e} *${TIPOS[t].nome}* (${TIPOS[t].rot}): ` + TIPOS[t].v.map((v, i) => `${TIERS[i].e}${v}${sufixo(t)}`).join(' ')
  const st = Object.keys(TIPOS).filter((t) => !TIPOS[t].pct), ef = Object.keys(TIPOS).filter((t) => TIPOS[t].pct)
  return `📊 *TABELA DE RUNAS*\n${L}\n*Runas de status* (valem sempre)\n${st.map(lin).join('\n')}\n${L}\n*Runas de efeito*\n${ef.map((t) => lin(t) + `\n   _${TIPOS[t].onde}_`).join('\n')}\n${L}\n🔁 *Fusão* (3 iguais → 1 acima): ` + FUNDIR.map((c, i) => `${TIERS[i].nome}→${TIERS[i + 1].nome} ${Math.round(c * 100)}%`).join(' · ') + `\n_Falhou: perde 2 e fica com 1._\n🧩 Tipos: ${Object.keys(TIPOS).join(', ')}`
}

// ---- FORJA DE RUNAS (!runa reforjar / !runa lapidar) ----
const poeiraDe = (i) => [2, 4, 8, 15, 30, 60, 100][i]
const ouroDe = (i) => [2000, 5000, 12000, 30000, 70000, 150000, 300000][i]
async function forjar(j, args) {
  const a = sa(args?.[0])
  if (a === 'reforjar' || a === 'reroll' || a === 'trocar') {
    const t = achaTipo(args[1]), i = achaTier(args[2]), n = achaTipo(args[3])
    if (!t || i < 0 || !n) return `🔨 *REFORJAR RUNA*\n${L}\nTroca o *tipo* de uma runa mantendo a raridade.\nUso: *!runa reforjar TIPO RARIDADE NOVO_TIPO*\nEx.: *!runa reforjar saber epica fortuna*\n${L}\nCusto: ` + TIERS.map((x, k) => `${x.e}${poeiraDe(k)}🌟+${ouroDe(k) / 1000}k`).join(' · ')
    if (t === n) return '⚠️ Escolha um tipo diferente do atual.'
    if (!tem(j, chave(t, i))) return `⚠️ Você não tem ${rotulo(t, i)} na mochila.`
    if (tem(j, 'poeira_gashapon') < poeiraDe(i) || (j.ouro || 0) < ouroDe(i)) return `⚠️ Custo: ${poeiraDe(i)}x 🌟 Poeira de Gashapon + 💰 ${ouroDe(i).toLocaleString('pt-BR')} (você tem ${tem(j, 'poeira_gashapon')} poeira e ${(j.ouro || 0).toLocaleString('pt-BR')} ouro).`
    tira(j, 'poeira_gashapon', poeiraDe(i)); j.ouro -= ouroDe(i); tira(j, chave(t, i)); darRuna(j, n, i)
    await salvar()
    return `🔨 *RUNA REFORJADA!*\n${rotulo(t, i)}\n➜ ${rotulo(n, i)}\n💸 -${poeiraDe(i)} poeira · -${ouroDe(i).toLocaleString('pt-BR')} ouro`
  }
  return null
}

async function cmdRuna({ id, args }) {
  const j = buscarJogador(id); if (!j) return '⚠️ Você ainda não tem personagem. Crie com *!criar SeuNome*'
  j.inventario ??= {}; j.equip ??= {}
  const a = sa(args?.[0])
  if (!a || a === 's' || a === 'ver') return resumo(j)
  if (a === 'tabela') return tabela()
  const fj = await forjar(j, args); if (fj) return fj
  const R = engastadas(j)
  if (a === 'engastar' || a === 'encaixar' || a === 'usar') {
    const slot = sa(args[1]), t = achaTipo(args[2]), i = achaTier(args[3])
    if (!SLOTS.includes(slot) || !t || i < 0) return `Use: *!runa engastar SLOT TIPO RARIDADE*\nEx.: *!runa engastar arma forca epica*\nSlots: ${SLOTS.join(', ')}\nTipos: ${Object.keys(TIPOS).join(', ')}`
    if (!j.equip[slot] || !ITENS[j.equip[slot]]) return `⚠️ Você não tem nada equipado em *${slot}*.`
    if (!tem(j, chave(t, i))) return `⚠️ Você não tem ${rotulo(t, i)}.`
    let aviso = ''
    const velha = R[slot]
    if (velha) { muda(j, velha.t, velha.i, -1); aviso = `\n🔥 A runa anterior (${rotulo(velha.t, velha.i)}) foi destruída.` }
    tira(j, chave(t, i)); R[slot] = { t, i }
    muda(j, t, i, 1)
    if (TIPOS[t].campo === 'hpMax') j.hp = Math.min(j.hpMax, (j.hp || 0) + bonus(t, i))
    await salvar()
    return `✨ *RUNA ENGASTADA!*\n${rotulo(t, i)} → *${slot}*\n+${bonus(t, i)}${sufixo(t)} ${TIPOS[t].rot} (permanente)${TIPOS[t].onde ? `\n_${TIPOS[t].onde}_` : ''}${aviso}`
  }
  if (a === 'remover' || a === 'tirar') {
    const slot = sa(args[1]); const x = R[slot]
    if (!x) return '⚠️ Esse slot não tem runa. Use: *!runa remover arma*'
    muda(j, x.t, x.i, -1); delete R[slot]
    if (j.hp > j.hpMax) j.hp = j.hpMax
    if (j.mp > j.mpMax) j.mp = j.mpMax
    darRuna(j, x.t, x.i); await salvar()
    return `♻️ Runa removida de *${slot}* e devolvida à mochila: ${rotulo(x.t, x.i)}`
  }
  if (a === 'fundir' || a === 'fusao' || a === 'fusão') {
    const t = achaTipo(args[1]), i = achaTier(args[2])
    if (!t || i < 0) return 'Use: *!runa fundir TIPO RARIDADE*\nEx.: *!runa fundir forca comum*'
    if (i >= TIERS.length - 1) return '🌌 Espacial já é o topo.'
    if (tem(j, chave(t, i)) < 3) return `⚠️ Precisa de 3x ${rotulo(t, i)} (você tem ${tem(j, chave(t, i))}).`
    if (Math.random() < FUNDIR[i]) { tira(j, chave(t, i), 3); const s = darRuna(j, t, i + 1); await salvar(); return `🔁 *FUSÃO COM SUCESSO!*\n3x ${TIERS[i].nome} → ${s}` }
    tira(j, chave(t, i), 2); await salvar()
    return `💥 *A fusão falhou* (${Math.round(FUNDIR[i] * 100)}% de chance).\nVocê perdeu 2 runas e ficou com 1x ${rotulo(t, i)}.`
  }
  return resumo(j)
}
const totalXp = (j) => { let t = j.xp || 0; for (let n = 1; n < (j.nivel || 1); n++) t += xpParaProximoNivel(n); return t }
function envolver(COMANDOS) {
  for (const nome of ['!cacar', '!dungeon', '!dg']) {
    const orig = COMANDOS[nome]; if (typeof orig !== 'function' || orig.__runa) continue
    COMANDOS[nome] = Object.assign(async (ctx) => {
      const j = buscarJogador(ctx.id); if (!j) return orig(ctx)
      const sx = efeito(j, 'saber'), fo = efeito(j, 'fortuna'); if (!sx && !fo) return orig(ctx)
      const xp0 = totalXp(j), o0 = j.ouro || 0
      const r = await orig(ctx)
      try {
        const dx = totalXp(j) - xp0, dO = (j.ouro || 0) - o0
        const ex = dx > 0 ? Math.round(dx * sx) : 0, eo = dO > 0 ? Math.round(dO * fo) : 0
        if (ex || eo) {
          if (ex) { j.xp += ex; subirNiveis(j) } if (eo) j.ouro += eo
          await salvar()
          const linha = `\n🔮 *Runas:* ${ex ? `+${ex.toLocaleString('pt-BR')} XP ` : ''}${eo ? `+${eo.toLocaleString('pt-BR')} 💰` : ''}`.trimEnd()
          if (typeof r === 'string') return r + linha
          if (r && typeof r === 'object' && typeof r.legenda === 'string') return { ...r, legenda: r.legenda + linha }
        }
      } catch (e) { console.log('[runas] bonus:', e?.message) }
      return r
    }, { __runa: true })
  }
}
export function instalarRunas(COMANDOS) {
  envolver(COMANDOS)
  for (const ms of [1500, 10000, 60000]) setTimeout(() => { try { envolver(COMANDOS) } catch {} }, ms).unref?.()
  for (const n of ['!runa', '!runas', '!encantar', '!encantamento']) COMANDOS[n] = cmdRuna
}
export const _t = { cmdRuna, chave }
