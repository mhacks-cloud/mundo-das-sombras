// MDS GASHAPON - capsulas com equipamento EXCLUSIVO (so sai aqui), sistema de "pity" e poeira pra trocar por itens.
// !gashapon   !gashapon puxar   !gashapon 10   !gashapon trocar [n]   !gashapon taxas
import { buscarJogador, salvar } from './banco.js'
import { ITENS } from './loja.js'

// ===== AJUSTES =====
const CUSTO = 60000                 // ouro por puxada (se tiver Ficha de Gashapon, gasta 1 ficha no lugar)
const DESCONTO_10 = 0.10            // 10 de uma vez = 10% mais barato
const NIVEL_EQUIP = 60              // nivel pra equipar os itens exclusivos
const TAXAS = { comum: 55, raro: 30, epico: 10, lendario: 4, mitico: 1 }   // em %
const PITY_EPICO = 10               // a cada 10 puxadas sem epico, a proxima e no minimo epica
const PITY_MITICO_SOFT = 70         // a partir daqui a chance de mitico sobe 1,5% por puxada
const PITY_MITICO_DURO = 90         // na 90a sem mitico, e garantido
const POEIRA_REPETIDO = { epico: 25, lendario: 80, mitico: 300 }
// loja de poeira: [nome, rarity, slot, poeira]  (slot 'arma' = a da sua classe)
const TROCAS = [
  ['Arma Épica da sua classe', 'epico', 'arma', 150], ['Arma Lendária da sua classe', 'lendario', 'arma', 450], ['Arma Mítica da sua classe', 'mitico', 'arma', 1300],
  ['Armadura Mítica do Cosmos', 'mitico', 'armadura', 1000], ['Botas Míticas do Cosmos', 'mitico', 'botas', 900], ['Elmo Mítico do Cosmos', 'mitico', 'elmo', 900],
  ['Colar Mítico do Cosmos', 'mitico', 'colar', 800], ['Anel Mítico do Cosmos', 'mitico', 'anel', 700],
]

const T = {
  epico:    { rot: 'Épico',    emoji: '🟣', sufixo: 'da Cápsula', arma: 650,  fator: 1.7 },
  lendario: { rot: 'Lendário', emoji: '🟡', sufixo: 'do Prisma',  arma: 1150, fator: 1.9 },
  mitico:   { rot: 'Mítico',   emoji: '🔴', sufixo: 'do Cosmos',  arma: 1600, fator: 2.2 },
}
const ACC = { anel: [110, 190, 300], colar: [200, 320, 450], elmo: [260, 400, 560], botas: [2200, 3400, 4500], armadura: [600, 950, 1300] }
const ACC_NOME = { anel: ['💍', 'Anel'], colar: ['📿', 'Colar'], elmo: ['🪖', 'Elmo'], botas: ['🥾', 'Botas'], armadura: ['🛡️', 'Armadura'] }
const CLASSES = {
  guerreiro: ['⚔️', 'Espada', 'Guerreiro'], mago: ['🪄', 'Cajado', 'Mago'], assassino: ['🗡️', 'Adaga', 'Assassino'], arqueiro: ['🏹', 'Arco', 'Arqueiro'],
  paladino: ['🔨', 'Martelo', 'Paladino'], ceifador: ['🌑', 'Foice', 'Ceifador'], gladiador: ['🪓', 'Montante', 'Gladiador'], estigio: ['🔥', 'Garras', 'Estígio'],
  laminasgemeas: ['🌀', 'Lâminas', 'Lâminas Gêmeas'], sanguinario: ['🔪', 'Katana', 'Sanguinário'], necromante: ['💀', 'Cetro', 'Necromante'], bardo: ['🎻', 'Alaúde', 'Bardo'],
}
const TIER_LIST = ['epico', 'lendario', 'mitico']
// registra os itens exclusivos
ITENS.poeira_gashapon ??= { nome: 'Poeira de Gashapon', emoji: '🌟', tipo: 'material', preco: 0, nivel: 1 }
ITENS.ficha_gashapon ??= { nome: 'Ficha de Gashapon', emoji: '🎟️', tipo: 'material', preco: 0, nivel: 1 }
for (const [ti, t] of TIER_LIST.map((x, i) => [i, x])) {
  const d = T[t]
  for (const [c, [emoji, nome, classeNome]] of Object.entries(CLASSES)) {
    const magico = c === 'mago' || c === 'necromante'
    ITENS[`gx_arma_${t}_${c}`] ??= { nome: `${nome} ${d.sufixo} [${d.rot}]`, emoji, tipo: 'arma', bonus: d.arma, preco: 0, nivel: NIVEL_EQUIP, exclusivo: true, gashapon: true, raridade: t, classe: c, classeNome, fatorClasse: d.fator, ...(magico ? { magica: true, int: Math.round(d.arma * 0.65) } : {}) }
  }
  for (const [slot, vals] of Object.entries(ACC)) {
    const [emoji, nome] = ACC_NOME[slot]
    ITENS[`gx_${slot}_${t}`] ??= { nome: `${nome} ${d.sufixo} [${d.rot}]`, emoji, tipo: slot, bonus: vals[ti], preco: 0, nivel: NIVEL_EQUIP, exclusivo: true, gashapon: true, raridade: t }
  }
}

const L = '━━━━━━━━━━━━━━'
const fmt = (n) => Number(n || 0).toLocaleString('pt-BR')
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1))
const pick = (a) => a[Math.floor(Math.random() * a.length)]
const nomeIt = (k) => (ITENS[k] ? `${ITENS[k].emoji} ${ITENS[k].nome}` : k)
const jaTem = (j, k) => (j.inventario[k] || 0) > 0 || Object.values(j.equip || {}).includes(k)
const dados = (j) => (j.gacha ??= { total: 0, semEpico: 0, semMitico: 0 })
const ORD = ['comum', 'raro', 'epico', 'lendario', 'mitico']
const RAR_EMOJI = { comum: '⚪', raro: '🔵', epico: '🟣', lendario: '🟡', mitico: '🔴' }

function sortearRaridade(g) {
  if (g.semMitico + 1 >= PITY_MITICO_DURO) return 'mitico'
  let mit = TAXAS.mitico
  if (g.semMitico >= PITY_MITICO_SOFT) mit += (g.semMitico - PITY_MITICO_SOFT + 1) * 1.5
  const r = Math.random() * 100
  if (r < mit) return 'mitico'
  let acc = mit
  const resto = ['lendario', 'epico', 'raro', 'comum']
  const total = resto.reduce((a, k) => a + TAXAS[k], 0), escala = (100 - mit) / total
  for (const k of resto) { acc += TAXAS[k] * escala; if (r < acc) return k }
  return 'comum'
}
function itemExclusivo(j, rar) {
  const arma = `gx_arma_${rar}_${j.classe}`
  const acc = Object.keys(ACC).map((s) => `gx_${s}_${rar}`)
  const opcoes = []
  if (ITENS[arma]) opcoes.push(arma, arma)
  opcoes.push(...acc)
  return pick(opcoes.filter((k) => ITENS[k]))
}
function darItem(j, k, q) { if (!ITENS[k]) { j.ouro = (j.ouro || 0) + 10000 * q; return } j.inventario[k] = (j.inventario[k] || 0) + q }
// devolve { rar, linha }
function puxada(j) {
  const g = dados(j); j.inventario ??= {}
  let rar = sortearRaridade(g)
  if (g.semEpico + 1 >= PITY_EPICO && ORD.indexOf(rar) < 2) rar = 'epico'
  g.total++; g.semEpico = ORD.indexOf(rar) >= 2 ? 0 : g.semEpico + 1; g.semMitico = rar === 'mitico' ? 0 : g.semMitico + 1
  let txt = ''
  if (rar === 'comum') {
    const r = Math.random()
    if (r < 0.40) { const o = rnd(8000, 25000); j.ouro = (j.ouro || 0) + o; txt = `💰 ${fmt(o)} ouro` }
    else if (r < 0.60) { const q = rnd(5, 10); darItem(j, 'pedra_bruta', q); txt = `${nomeIt('pedra_bruta')} x${q}` }
    else if (r < 0.75) { darItem(j, 'gema_rubi', 2); txt = `${nomeIt('gema_rubi')} x2` }
    else if (r < 0.90) { darItem(j, 'pocao_vida_grande', 3); txt = `${nomeIt('pocao_vida_grande')} x3` }
    else { darItem(j, 'ficha_gashapon', 1); txt = `${nomeIt('ficha_gashapon')} (puxada grátis!)` }
  } else if (rar === 'raro') {
    const r = Math.random()
    if (r < 0.2) { darItem(j, 'pocao_vida_suprema', 2); txt = `${nomeIt('pocao_vida_suprema')} x2` }
    else if (r < 0.4) { darItem(j, 'pocao_mana_suprema', 2); txt = `${nomeIt('pocao_mana_suprema')} x2` }
    else if (r < 0.6) { darItem(j, 'gema_safira', 3); txt = `${nomeIt('gema_safira')} x3` }
    else if (r < 0.75) { darItem(j, 'cristal_sombrio', 2); txt = `${nomeIt('cristal_sombrio')} x2` }
    else if (r < 0.9) { const o = rnd(40000, 80000); j.ouro = (j.ouro || 0) + o; txt = `💰 ${fmt(o)} ouro` }
    else { darItem(j, 'poeira_gashapon', 15); txt = `${nomeIt('poeira_gashapon')} x15` }
  } else {
    const r = Math.random(), excl = rar === 'epico' ? 0.5 : rar === 'lendario' ? 0.7 : 1
    if (r < excl) {
      const k = itemExclusivo(j, rar)
      if (jaTem(j, k)) { const p = POEIRA_REPETIDO[rar]; darItem(j, 'poeira_gashapon', p); txt = `${nomeIt(k)} _(repetido → 🌟 +${p} poeira)_` }
      else { darItem(j, k, 1); txt = `⭐ *NOVO!* ${nomeIt(k)} (+${ITENS[k].bonus})` }
    } else if (rar === 'epico') {
      if (Math.random() < 0.6) { darItem(j, 'diamante_negro', 2); txt = `${nomeIt('diamante_negro')} x2` } else { darItem(j, 'fragmento_obsidiana', 6); txt = `${nomeIt('fragmento_obsidiana')} x6` }
    } else { darItem(j, 'estrela_caida', 1); txt = `${nomeIt('estrela_caida')}` }
  }
  return { rar, linha: `${RAR_EMOJI[rar]} ${txt}` }
}

function tela(j) {
  const g = dados(j), fichas = j.inventario?.ficha_gashapon || 0, poeira = j.inventario?.poeira_gashapon || 0
  return `🎰 *GASHAPON DAS SOMBRAS*\n${L}\nCápsulas com equipamento *exclusivo* (só sai aqui): armas da sua classe, armadura, elmo, botas, colar e anel nas raridades 🟣 Épico, 🟡 Lendário e 🔴 Mítico.\n${L}\n💰 1 puxada: *${fmt(CUSTO)}* ou 🎟️ 1 ficha\n💰 10 puxadas: *${fmt(Math.round(CUSTO * 10 * (1 - DESCONTO_10)))}*\n🎟️ Suas fichas: ${fichas} · 🌟 Poeira: ${fmt(poeira)}\n${L}\n📊 Puxadas: ${fmt(g.total)}\n🟣 Épico garantido em ${Math.max(0, PITY_EPICO - g.semEpico)} · 🔴 Mítico garantido em ${Math.max(0, PITY_MITICO_DURO - g.semMitico)}\n${L}\n*!gashapon puxar* · *!gashapon 10* · *!gashapon trocar* · *!gashapon taxas*`
}
function taxas() {
  return `📊 *TAXAS*\n${L}\n${ORD.map((k) => `${RAR_EMOJI[k]} ${k[0].toUpperCase() + k.slice(1)}: ${TAXAS[k]}%`).join('\n')}\n${L}\n🟣 A cada ${PITY_EPICO} puxadas sem épico, a próxima vem no mínimo épica.\n🔴 Mítico: chance sobe depois de ${PITY_MITICO_SOFT} puxadas e é *garantido na ${PITY_MITICO_DURO}ª*.\n🌟 Item exclusivo repetido vira Poeira (épico ${POEIRA_REPETIDO.epico}, lendário ${POEIRA_REPETIDO.lendario}, mítico ${POEIRA_REPETIDO.mitico}) para trocar por itens com *!gashapon trocar*.`
}
function trocas(j) {
  const lin = TROCAS.map((t, i) => { const k = t[2] === 'arma' ? `gx_arma_${t[1]}_${j.classe}` : `gx_${t[2]}_${t[1]}`; return `*${i + 1}.* ${ITENS[k] ? nomeIt(k) : t[0]} (+${ITENS[k]?.bonus ?? '?'}) — 🌟 ${fmt(t[3])}` })
  return `🌟 *TROCA DE POEIRA*\n${L}\n${lin.join('\n')}\n${L}\nSua poeira: *${fmt(j.inventario?.poeira_gashapon || 0)}*\nTrocar: *!gashapon trocar 3*`
}
async function trocar(j, n) {
  const t = TROCAS[parseInt(n, 10) - 1]
  if (!t) return trocas(j)
  const k = t[2] === 'arma' ? `gx_arma_${t[1]}_${j.classe}` : `gx_${t[2]}_${t[1]}`
  if (!ITENS[k]) return '⚠️ Sua classe não tem esse item.'
  if (jaTem(j, k)) return `⚠️ Você já tem *${ITENS[k].nome}*.`
  const p = j.inventario.poeira_gashapon || 0
  if (p < t[3]) return `⚠️ Poeira insuficiente: *${fmt(p)}/${fmt(t[3])}*.`
  j.inventario.poeira_gashapon -= t[3]; if (j.inventario.poeira_gashapon <= 0) delete j.inventario.poeira_gashapon
  darItem(j, k, 1); await salvar()
  return `🌟 *TROCA FEITA!*\n${nomeIt(k)} (+${ITENS[k].bonus})\n🌟 -${fmt(t[3])} poeira\nEquipe com *!equipar*.`
}
async function puxar(j, vezes) {
  j.inventario ??= {}
  const fichas = j.inventario.ficha_gashapon || 0
  const usaFichas = Math.min(fichas, vezes), pagas = vezes - usaFichas
  const custo = Math.round(CUSTO * pagas * (vezes === 10 ? 1 - DESCONTO_10 : 1))
  if ((j.ouro || 0) < custo) return `⚠️ Você precisa de *${fmt(custo)}* de ouro${usaFichas ? ` (já usando ${usaFichas} ficha${usaFichas > 1 ? 's' : ''})` : ''}. Você tem *${fmt(j.ouro || 0)}*.`
  j.ouro -= custo
  if (usaFichas) { j.inventario.ficha_gashapon -= usaFichas; if (j.inventario.ficha_gashapon <= 0) delete j.inventario.ficha_gashapon }
  const r = []; let melhor = 'comum'
  for (let i = 0; i < vezes; i++) { const p = puxada(j); r.push(p.linha); if (ORD.indexOf(p.rar) > ORD.indexOf(melhor)) melhor = p.rar }
  await salvar()
  const g = dados(j)
  return `🎰 *GASHAPON* ${melhor === 'mitico' ? '🔴✨🎉' : melhor === 'lendario' ? '🟡✨' : melhor === 'epico' ? '🟣' : ''}\n${L}\n${r.join('\n')}\n${L}\n💰 -${fmt(custo)}${usaFichas ? ` · 🎟️ -${usaFichas}` : ''} (restam ${fmt(j.ouro)})\n🟣 Épico em ${Math.max(0, PITY_EPICO - g.semEpico)} · 🔴 Mítico em ${Math.max(0, PITY_MITICO_DURO - g.semMitico)}`
}

export async function cmdGashapon({ id, args }) {
  const j = buscarJogador(id)
  if (!j) return '⚠️ Você ainda não tem personagem. Crie o seu com: *!criar SeuNome*'
  j.inventario ??= {}; j.equip ??= {}
  const a = String((args || [])[0] || '').toLowerCase()
  if (a === 'puxar' || a === '1') return puxar(j, 1)
  if (a === '10' || a === 'puxar10' || a === 'x10') return puxar(j, 10)
  if (a === 'trocar' || a === 'loja' || a === 'poeira') return (args || [])[1] ? trocar(j, args[1]) : trocas(j)
  if (a === 'taxas' || a === 'chances') return taxas()
  return tela(j)
}
export function instalarGashapon(COMANDOS) {
  COMANDOS['!gashapon'] = cmdGashapon
  COMANDOS['!gacha'] = cmdGashapon
}
export const _t = { puxada }
