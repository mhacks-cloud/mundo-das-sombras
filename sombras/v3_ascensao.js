// MDS ASCENSAO - Cartas de Monstro, Arvore de Talentos e Sets Dimensionais (bonus permanentes de status).
//  !cartas [DIM|bonus]        album de cartas dos 54 monstros + 6 Senhores das Dimensoes (duplicatas sobem de estrela ★1-★5)
//  !talentos [subir ID|resetar]   3 ramos, 12 talentos; 1 ponto a cada 5 niveis (a partir do 25) + pontos do Passe
//  !setdim [forjar DIM PECA]  4 pecas por dimensao (armadura, elmo, colar, botas): 2 pecas = bonus de vida, 4 pecas = bonus total
//  Tudo e somado por UM reconciliador (j.asc) que nao deixa o status "vazar" ao trocar de equipamento.
import { buscarJogador, salvar } from './banco.js'
import { ITENS } from './loja.js'
import { MONSTROS_DIM, DIMS, SENHORES, matKey } from './v3_dim_dados.js'

const L = '━━━━━━━━━━━━━━━━━━'
const fmt = (n) => Math.round(Number(n) || 0).toLocaleString('pt-BR')
const sa = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1))
const nomeItem = (k) => (ITENS[k] ? `${ITENS[k].emoji || ''} ${ITENS[k].nome}` : k)
const tem = (j, k) => (j.inventario?.[k] || 0)
const equipado = (j, k) => Object.values(j.equip || {}).includes(k)

// ================= CARTAS =================
const ESTRELAS = [1, 3, 6, 10, 15]     // copias para ★1..★5
const CARTAS = [
  ...MONSTROS_DIM.map((m) => ({ id: slug(m.nome), nome: m.nome, emoji: m.emoji, dim: m.dim, nivel: m.minNivel, papel: papelDe(m) })),
  ...SENHORES.map((s) => ({ id: slug(s.nome.split(',')[0]), nome: s.nome.split(',')[0], emoji: s.emoji, dim: s.dim, nivel: s.nivelMin + 40, papel: 'senhor', senhor: true })),
]
function slug(s) { return sa(s).replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') }
function papelDe(m) { const r = m.atk / Math.max(1, m.def); return m.hp > 0 && m.def / m.atk > 0.85 ? 'tank' : r > 2.2 ? 'dano' : m.agi > 70 ? 'agil' : 'equil' }
const CID = Object.fromEntries(CARTAS.map((c) => [c.id, c]))
const estrela = (n) => ESTRELAS.reduce((s, x) => s + (n >= x ? 1 : 0), 0)
const album = (j) => (j.cartas ??= {})
export function darCarta(j, nomeOuId) {
  const c = CID[slug(nomeOuId)]; if (!c) return null
  const a = album(j), antes = estrela(a[c.id] || 0); a[c.id] = (a[c.id] || 0) + 1
  const dep = estrela(a[c.id]), novo = a[c.id] === 1
  return `🃏 *Carta ${c.emoji} ${c.nome}* ${novo ? '(NOVA!)' : `x${a[c.id]}`}${dep > antes ? ` ⭐ subiu para ★${dep}!` : ''}`
}
function valorCarta(c, est) { return Math.max(1, Math.round(c.nivel * (c.senhor ? 0.14 : 0.07) * (1 + 0.3 * (est - 1)))) }
function bonusCartas(j) {
  const b = { atk: 0, def: 0, agi: 0, hp: 0 }, a = album(j), pctDim = {}
  for (const c of CARTAS) {
    const n = a[c.id] || 0; if (!n) continue
    const v = valorCarta(c, estrela(n))
    if (c.papel === 'dano') b.atk += v; else if (c.papel === 'tank') { b.def += v; b.hp += v * 6 } else if (c.papel === 'agil') b.agi += Math.round(v * 0.4); else if (c.papel === 'senhor') { b.atk += v; b.def += v; b.hp += v * 5 } else { b.atk += Math.round(v / 2); b.def += Math.round(v / 2) }
    pctDim[c.dim] = (pctDim[c.dim] || 0) + 1
  }
  const completas = Object.entries(pctDim).filter(([, q]) => q >= 10).length
  return { ...b, completas }
}
function cmdCartas(j, args) {
  const a = album(j), d = parseInt(args?.[0])
  if (sa(args?.[0]) === 'bonus') { const b = bonusCartas(j); return `🃏 *BÔNUS DAS CARTAS*\n${L}\n⚔️ +${fmt(b.atk)} · 🛡️ +${fmt(b.def)} · 💨 +${fmt(b.agi)} · ❤️ +${fmt(b.hp)}\n🏆 Dimensões completas: ${b.completas}/6 (cada uma dá +3% atk/def e +4% vida)` }
  if (d >= 1 && d <= 6) {
    const dd = DIMS[d - 1], lis = CARTAS.filter((c) => c.dim === d)
    return `🃏 *CARTAS — ${dd.emoji} ${dd.nome}*\n${L}\n${lis.map((c) => { const n = a[c.id] || 0; return n ? `${c.senhor ? '👑' : '▪️'} ${c.emoji} ${c.nome} — ★${estrela(n)} (x${n}) · +${valorCarta(c, estrela(n))}` : `▫️ ❔ ${c.senhor ? 'Senhor da dimensão' : '???'} ${c.senhor ? '' : '(derrote ' + c.nome + ')'}` }).join('\n')}\n${L}\n${lis.filter((c) => a[c.id]).length}/${lis.length} coletadas`
  }
  const b = bonusCartas(j), tot = CARTAS.filter((c) => a[c.id]).length
  return `🃏 *ÁLBUM DE CARTAS*\n${L}\n${DIMS.map((dd) => { const lis = CARTAS.filter((c) => c.dim === dd.id), q = lis.filter((c) => a[c.id]).length; return `${dd.emoji} *${dd.id}.* ${dd.nome}: ${q}/${lis.length}${q === lis.length ? ' ✅' : ''}` }).join('\n')}\n${L}\n${tot}/${CARTAS.length} cartas · bônus: ⚔️+${fmt(b.atk)} 🛡️+${fmt(b.def)} 💨+${fmt(b.agi)} ❤️+${fmt(b.hp)}\n📖 *!cartas N* (1-6) detalha · *!cartas bonus*\n🎴 Cartas caem ao derrotar monstros das dimensões (≈4%), na masmorra e dos Senhores. Duplicatas sobem de estrela (3, 6, 10, 15 cópias).`
}
// chance de carta ao vencer um monstro (chamada pelos wrappers)
export function sorteCarta(j, nome, chance = 0.04) {
  if (!CID[slug(nome)]) return null
  const t = rank(j, 'F3'); const ch = chance * (1 + 0.12 * t) * (globalThis.__eventoDrop || 1)
  return Math.random() < ch ? darCarta(j, nome) : null
}
globalThis.__cartaDrop = (j, nome, chance) => { try { return sorteCarta(j, nome, chance) } catch { return null } }
globalThis.__cartaSenhor = (j, dim) => { try { const s = SENHORES[dim - 1]; return darCarta(j, s.nome.split(',')[0]) } catch { return null } }

// ================= TALENTOS =================
const TALENTOS = {
  G1: { ramo: '⚔️ Guerra', nome: 'Golpe Brutal', max: 5, desc: '+2% ataque por rank' },
  G2: { ramo: '⚔️ Guerra', nome: 'Pele de Ferro', max: 5, desc: '+2% defesa por rank' },
  G3: { ramo: '⚔️ Guerra', nome: 'Vigor', max: 5, desc: '+2,5% vida por rank' },
  G4: { ramo: '⚔️ Guerra', nome: 'Reflexos', max: 5, desc: '+3% agilidade por rank' },
  F1: { ramo: '💰 Fortuna', nome: 'Garimpeiro', max: 5, desc: '+3% ouro nas caçadas' },
  F2: { ramo: '💰 Fortuna', nome: 'Aprendiz', max: 5, desc: '+3% XP nas caçadas' },
  F3: { ramo: '💰 Fortuna', nome: 'Olho de Colecionador', max: 5, desc: '+12% chance de carta' },
  F4: { ramo: '💰 Fortuna', nome: 'Mãos de Pedreiro', max: 5, desc: '+10% chance de achar pedra bruta extra' },
  S1: { ramo: '🌀 Dimensão', nome: 'Caçador de Senhores', max: 5, desc: '+4% de dano nos Senhores' },
  S2: { ramo: '🌀 Dimensão', nome: 'Explorador', max: 5, desc: '+4% XP e ouro na masmorra' },
  S3: { ramo: '🌀 Dimensão', nome: 'Mestre das Poções', max: 3, desc: '+1 poção na masmorra' },
  S4: { ramo: '🌀 Dimensão', nome: 'Sobrevivente', max: 3, desc: '+5% de cura das poções' },
}
export const rank = (j, id) => (j.talentos?.[id] || 0)
globalThis.__talento = (j, id) => rank(j, id)
const pontosTotais = (j) => Math.max(0, Math.floor((j.nivel || 1) / 5) - 4) + (j.talentoExtra || 0)
const pontosGastos = (j) => Object.values(j.talentos || {}).reduce((s, v) => s + v, 0)
function cmdTalentos(j, args) {
  const a = sa(args?.[0]), livres = pontosTotais(j) - pontosGastos(j)
  if (a === 'subir' || a === 'up') {
    const id = String(args?.[1] || '').toUpperCase(), t = TALENTOS[id]; if (!t) return '⚠️ Use: *!talentos subir ID* (ex.: *!talentos subir G1*)'
    if (livres <= 0) return '⚠️ Você não tem pontos livres.'
    j.talentos ??= {}; if ((j.talentos[id] || 0) >= t.max) return `⚠️ ${t.nome} já está no máximo.`
    j.talentos[id] = (j.talentos[id] || 0) + 1; reconciliar(j)
    return `✅ *${t.nome}* subiu para o rank *${j.talentos[id]}/${t.max}*. (${livres - 1} ponto(s) livre(s))`
  }
  if (a === 'resetar' || a === 'reset') {
    const custo = 20000 + (j.nivel || 1) * 400
    if (!pontosGastos(j)) return 'ℹ️ Você não gastou nenhum ponto.'
    if ((j.ouro || 0) < custo) return `⚠️ Resetar custa 💰 ${fmt(custo)}.`
    j.ouro -= custo; j.talentos = {}; reconciliar(j); return `♻️ Talentos resetados por ${fmt(custo)} de ouro. Você tem ${pontosTotais(j)} pontos livres.`
  }
  let ramo = ''
  const linhas = Object.entries(TALENTOS).map(([id, t]) => { const r = ramo !== t.ramo ? `\n*${t.ramo}*\n` : ''; ramo = t.ramo; return `${r}${rank(j, id) ? '🟢' : '⚪'} *${id}* ${t.nome} ${rank(j, id)}/${t.max} — ${t.desc}` })
  return `🌳 *ÁRVORE DE TALENTOS*\n${L}\n🎯 Pontos livres: *${livres}* (de ${pontosTotais(j)}) · 1 ponto a cada 5 níveis acima do 20${linhas.join('\n')}\n${L}\n▶️ *!talentos subir G1* · *!talentos resetar*`
}

// ================= SETS DIMENSIONAIS =================
const PECAS = { armadura: ['Armadura', '🛡️', 1400], elmo: ['Elmo', '🪖', 650], colar: ['Colar', '📿', 520], botas: ['Botas', '🥾', 5200] }
const FATOR_SET = [0.22, 0.32, 0.45, 0.62, 0.82, 1.1]
const NOME_SET = ['das Cinzas', 'do Espelho', 'do Abismo', 'do Serafim Caído', 'do Tempo Quebrado', 'do Nada']
export const setChave = (dim, peca) => `dim_set_${dim}_${peca}`
for (const d of DIMS) for (const [p, [nome, emoji, base]] of Object.entries(PECAS)) {
  ITENS[setChave(d.id, p)] ??= { nome: `${nome} ${NOME_SET[d.id - 1]} [Dimensional]`, emoji, tipo: p, bonus: Math.round(base * FATOR_SET[d.id - 1]), preco: 0, nivel: d.nivel, exclusivo: true, dimSet: d.id }
}
function bonusSet(j) {
  const cont = {}; for (const v of Object.values(j.equip || {})) { const it = ITENS[v]; if (it?.dimSet) cont[it.dimSet] = (cont[it.dimSet] || 0) + 1 }
  const b = { atk: 0, def: 0, hp: 0, linhas: [] }
  for (const [d, n] of Object.entries(cont)) { if (n >= 2) { b.hp += 0.03 * (1 + d * 0.12); b.linhas.push(`${DIMS[d - 1].emoji} ${n}/4: +${(3 * (1 + d * 0.12)).toFixed(1)}% vida`) } if (n >= 4) { b.atk += 0.04 + d * 0.01; b.def += 0.04 + d * 0.01; b.hp += 0.05; b.linhas.push(`${DIMS[d - 1].emoji} SET COMPLETO: +${4 + d}% atk/def, +5% vida`) } }
  return b
}
globalThis.__setDrop = (j, dim, chance) => {
  try {
    if (Math.random() >= chance * (globalThis.__eventoDrop || 1)) return null
    const faltam = Object.keys(PECAS).map((p) => setChave(dim, p)).filter((k) => !tem(j, k) && !equipado(j, k)); if (!faltam.length) return null
    const k = faltam[rnd(0, faltam.length - 1)]; j.inventario ??= {}; j.inventario[k] = 1; return `🎽 ${nomeItem(k)}`
  } catch { return null }
}
const custoPeca = (d, p) => ({ ess: 30 + d * 12 + (p === 'armadura' ? 25 : 0), ouro: 60000 * d * (p === 'botas' ? 1.5 : 1) })
async function cmdSetDim(j, args) {
  const a = sa(args?.[0])
  if (a === 'forjar' || a === 'forja') {
    const d = parseInt(args?.[1]), p = sa(args?.[2]); if (!DIMS[d - 1] || !PECAS[p]) return '⚠️ Use: *!setdim forjar DIM PEÇA* (DIM 1-6; peça: armadura, elmo, colar, botas)'
    const dd = DIMS[d - 1], k = setChave(d, p), c = custoPeca(d, p)
    if ((j.nivel || 1) < dd.nivel) return `🔒 Exige nível ${dd.nivel}.`
    if (tem(j, k) || equipado(j, k)) return '⚠️ Você já tem essa peça.'
    if (tem(j, dd.ess) < c.ess || (j.ouro || 0) < c.ouro) return `⚠️ Custo: ${c.ess}x ${nomeItem(dd.ess)} + 💰 ${fmt(c.ouro)} (você tem ${tem(j, dd.ess)} e ${fmt(j.ouro)}).`
    j.inventario[dd.ess] -= c.ess; j.ouro -= c.ouro; j.inventario[k] = 1; await salvar()
    return `🔨✨ *PEÇA FORJADA!* ${nomeItem(k)} (+${ITENS[k].bonus}). Equipe com *!equipar ${k}*`
  }
  const lis = DIMS.map((d) => `${d.emoji} *${d.id}. Set ${NOME_SET[d.id - 1]}* (Nv ${d.nivel})\n   ${Object.keys(PECAS).map((p) => `${tem(j, setChave(d.id, p)) || equipado(j, setChave(d.id, p)) ? '✅' : '▫️'}${PECAS[p][0]}`).join(' ')} · custo/peça ≈ ${custoPeca(d.id, 'elmo').ess}x essência`).join('\n')
  const b = bonusSet(j)
  return `🎽 *SETS DIMENSIONAIS*\n${L}\n${lis}\n${L}\n2 peças: +vida · 4 peças: +atk/def/vida\n${b.linhas.length ? 'Seu bônus: ' + b.linhas.join(' · ') + '\n' : ''}🔨 *!setdim forjar DIM PEÇA* · também caem das masmorras e dos Senhores`
}

// ================= RECONCILIADOR =================
export function reconciliar(j) {
  if (!j) return
  const old = j.asc || { atk: 0, def: 0, agi: 0, hp: 0 }
  const bA = (j.ataque || 0) - old.atk, bD = (j.defesa || 0) - old.def, bG = (j.agilidade || 0) - old.agi, bH = (j.hpMax || 0) - old.hp
  const c = bonusCartas(j), s = bonusSet(j)
  const pA = rank(j, 'G1') * 0.02 + c.completas * 0.03 + s.atk, pD = rank(j, 'G2') * 0.02 + c.completas * 0.03 + s.def, pH = rank(j, 'G3') * 0.025 + c.completas * 0.04 + s.hp, pG = rank(j, 'G4') * 0.03
  const nv = { atk: Math.round(c.atk + bA * pA), def: Math.round(c.def + bD * pD), agi: Math.round(c.agi + bG * pG), hp: Math.round(c.hp + bH * pH) }
  if (nv.atk === old.atk && nv.def === old.def && nv.agi === old.agi && nv.hp === old.hp) return
  j.ataque = bA + nv.atk; j.defesa = bD + nv.def; j.agilidade = bG + nv.agi; j.hpMax = bH + nv.hp
  if (j.hp > j.hpMax) j.hp = j.hpMax
  j.asc = nv
}

// ================= LIGACAO =================
const CMDS_RECONC = ['!cacar', '!perfil', '!p', '!status', '!equipar', '!desequipar', '!dimensao', '!dim', '!dungeon', '!dg', '!torre', '!duelar', '!aceitar', '!senhor', '!sd', '!boss', '!atacar', '!golpear', '!chefao', '!hardcore', '!hc', '!torneio', '!expedicao', '!exp']
function envolver(COMANDOS) {
  for (const nome of CMDS_RECONC) {
    const orig = COMANDOS[nome]; if (typeof orig !== 'function' || orig.__asc) continue
    COMANDOS[nome] = Object.assign(async (ctx) => {
      const j = buscarJogador(ctx.id)
      if (j) { try { reconciliar(j) } catch {} }
      let antesKills = null
      if (j && nome === '!cacar') { antesKills = {}; for (const [n, e] of Object.entries(j.bestiario || {})) antesKills[n] = e.kills }
      let r = await orig(ctx)
      if (j && nome === '!cacar') {
        try {
          const txt = typeof r === 'string' ? r : (r && typeof r.legenda === 'string' ? r.legenda : '')
          if (/VIT[ÓO]RIA/.test(txt)) {
            const extra = []
            const nome2 = Object.keys(j.bestiario || {}).find((n) => (j.bestiario[n].kills || 0) > (antesKills[n] || 0))
            const carta = nome2 && sorteCarta(j, nome2, 0.04); if (carta) extra.push(carta)
            const xpM = txt.match(/\+(\d+) XP/), ouM = txt.match(/\+(\d+) ouro/)
            const f1 = rank(j, 'F1'), f2 = rank(j, 'F2'), f4 = rank(j, 'F4')
            if (f2 && xpM) { const x = Math.round(+xpM[1] * 0.03 * f2); j.xp = (j.xp || 0) + x; extra.push(`🌳 Aprendiz +${fmt(x)} XP`) }
            if (f1 && ouM) { const o = Math.round(+ouM[1] * 0.03 * f1); j.ouro = (j.ouro || 0) + o; extra.push(`🌳 Garimpeiro +${fmt(o)} ouro`) }
            if (f4 && Math.random() < 0.1 * f4) { const q = rnd(1, 3); j.inventario ??= {}; j.inventario.pedra_bruta = (j.inventario.pedra_bruta || 0) + q; extra.push(`🪨 Pedra bruta +${q}`) }
            if (extra.length) { const add = '\n' + extra.join('\n'); if (typeof r === 'string') r += add; else if (r && typeof r.legenda === 'string') r = { ...r, legenda: r.legenda + add } }
            await salvar()
          }
        } catch (e) { console.log('[ascensao] erro:', e?.message) }
      }
      return r
    }, { __asc: true })
  }
}
const naoTem = '⚠️ Você ainda não tem personagem. Crie com *!criar SeuNome*'
export function instalarAscensao(COMANDOS) {
  COMANDOS['!cartas'] = async ({ id, args }) => { const j = buscarJogador(id); if (!j) return naoTem; reconciliar(j); return cmdCartas(j, args) }
  COMANDOS['!talentos'] = async ({ id, args }) => { const j = buscarJogador(id); if (!j) return naoTem; const r = cmdTalentos(j, args); await salvar(); return r }
  COMANDOS['!setdim'] = async ({ id, args }) => { const j = buscarJogador(id); if (!j) return naoTem; reconciliar(j); return cmdSetDim(j, args) }
  envolver(COMANDOS)
  for (const ms of [1500, 10000, 60000]) setTimeout(() => { try { envolver(COMANDOS) } catch {} }, ms).unref?.()
}
export const _t = { CARTAS, TALENTOS, bonusCartas, bonusSet, reconciliar, cmdCartas, cmdTalentos, cmdSetDim, pontosTotais }
