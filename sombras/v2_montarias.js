// MDS V2 - MONTARIAS
// Cada montaria dá bônus fixos por nível dela (aplicados direto nos atributos, e desfeitos ao desmontar).
// Dados do jogador em j.v2.mont = { ativa, lista:{chave:{nivel,xp}}, aplicado:{ataque,defesa,agilidade,hpMax} }
import { buscarJogador, salvar } from './banco.js'
import { ITENS } from './loja.js'

const LINHA = '━━━━━━━━━━━━━━━━━━'
const NIVEL_MAX = 30
const fmt = (n) => String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')
const semAcento = (t) => String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

// por nível da montaria: a=ataque, d=defesa, g=agilidade, h=vida máxima
export const MONTARIAS = {
  ponei:    { nome: 'Pônei Selvagem',   emoji: '🐴', nivelMin: 3,  preco: 2000,   por: { g: 1, h: 6 } },
  lobo:     { nome: 'Lobo Cinzento',    emoji: '🐺', nivelMin: 10, preco: 15000,  por: { a: 1, g: 1, h: 8 } },
  javali:   { nome: 'Javali de Guerra', emoji: '🐗', nivelMin: 20, preco: 50000,  por: { a: 1, d: 2, h: 12 } },
  corcel:   { nome: 'Corcel Espectral', emoji: '🐎', nivelMin: 30, preco: 150000, por: { d: 1, g: 2, h: 15 } },
  grifo:    { nome: 'Grifo Real',       emoji: '🦅', nivelMin: 40, preco: 400000, sela: 'sela_grifo', por: { a: 2, g: 2, h: 20 } },
  pantera:  { nome: 'Pantera Sombria',  emoji: '🐆', nivelMin: 50, preco: 800000, sela: 'sela_pantera', por: { a: 3, g: 3, h: 20 } },
  wyvern:   { nome: 'Wyvern',           emoji: '🐲', nivelMin: 65, sela: 'sela_wyvern', por: { a: 4, d: 3, g: 2, h: 30 } },
  dragao:   { nome: 'Dragão Ancestral', emoji: '🐉', nivelMin: 80, sela: 'sela_dragao', por: { a: 5, d: 4, g: 3, h: 40 } },
  fenix:    { nome: 'Fênix do Vazio',   emoji: '🔥', nivelMin: 95, sela: 'sela_fenix', por: { a: 6, d: 5, g: 4, h: 50 } },
}

const xpPara = (n) => 10 + 4 * n // abates para sair do nível n para n+1
const custoAlimentar = (n) => 400 * n * n

function dados(j) {
  j.v2 ??= {}
  j.v2.mont ??= { ativa: null, lista: {}, aplicado: { ataque: 0, defesa: 0, agilidade: 0, hpMax: 0 } }
  return j.v2.mont
}
const bonusDe = (k, nivel) => {
  const p = MONTARIAS[k].por
  return { ataque: (p.a || 0) * nivel, defesa: (p.d || 0) * nivel, agilidade: (p.g || 0) * nivel, hpMax: (p.h || 0) * nivel }
}

// tira o que a montaria deu e coloca o que ela dá agora (seguro para repetir)
function reaplicar(j) {
  const m = dados(j)
  const ap = m.aplicado || { ataque: 0, defesa: 0, agilidade: 0, hpMax: 0 }
  j.ataque = Math.max(1, (j.ataque || 0) - ap.ataque)
  j.defesa = Math.max(0, (j.defesa || 0) - ap.defesa)
  j.agilidade = Math.max(0, (j.agilidade || 0) - ap.agilidade)
  j.hpMax = Math.max(1, (j.hpMax || 0) - ap.hpMax)
  const novo = m.ativa && MONTARIAS[m.ativa] && m.lista[m.ativa]
    ? bonusDe(m.ativa, m.lista[m.ativa].nivel)
    : { ataque: 0, defesa: 0, agilidade: 0, hpMax: 0 }
  j.ataque += novo.ataque
  j.defesa += novo.defesa
  j.agilidade += novo.agilidade
  j.hpMax += novo.hpMax
  m.aplicado = novo
  if (j.hp > j.hpMax) j.hp = j.hpMax
}

const resumo = (k, nivel) => {
  const b = bonusDe(k, nivel)
  return [b.ataque && `+${b.ataque} ATQ`, b.defesa && `+${b.defesa} DEF`, b.agilidade && `+${b.agilidade} AGI`, b.hpMax && `+${b.hpMax} Vida`]
    .filter(Boolean).join(' • ')
}

function achar(texto) {
  const t = semAcento(texto).trim()
  if (!t) return null
  if (Object.hasOwn(MONTARIAS,t)) return t
  return Object.keys(MONTARIAS).find((k) => semAcento(MONTARIAS[k].nome).includes(t) || k.includes(t)) || null
}

const semPersonagem = () => '⚠️ Você ainda não tem personagem. Crie com: *!criar SeuNome*'

function painel(j) {
  const m = dados(j)
  const donas = Object.keys(m.lista).filter(k => Object.hasOwn(MONTARIAS,k))
  let t = `🐎 *MONTARIAS*\n${LINHA}\n`
  if (m.ativa && Object.hasOwn(MONTARIAS,m.ativa) && m.lista[m.ativa]) {
    const a = m.lista[m.ativa]
    t += `Montada: ${MONTARIAS[m.ativa].emoji} *${MONTARIAS[m.ativa].nome}* (nível ${a.nivel}/${NIVEL_MAX})\n`
    t += `${resumo(m.ativa, a.nivel)}\n`
    t += a.nivel >= NIVEL_MAX ? '🏆 Nível máximo\n' : `✨ Experiência: ${a.xp}/${xpPara(a.nivel)} abates\n`
  } else t += 'Você não está montado.\n'
  t += `${LINHA}\n`
  t += donas.length
    ? donas.map((k) => `${MONTARIAS[k].emoji} ${MONTARIAS[k].nome} — nível ${m.lista[k].nivel} (${resumo(k, m.lista[k].nivel)})`).join('\n')
    : 'Você ainda não tem montarias.'
  t += `\n${LINHA}\n🛒 *!montaria loja* • 🎯 *!montaria montar nome* • 🍖 *!montaria alimentar*\n🧶 *!montaria domar sela_x* • 🚫 *!montaria desmontar*\nA montaria ganha experiência a cada vitória na *!cacar*.`
  return t
}

export async function cmdMontaria({ id, args }) {
  const j = buscarJogador(id)
  if (!j) return semPersonagem()
  const m = dados(j)
  const sub = semAcento(args[0] || '')
  const resto = args.slice(1).join(' ')

  if (!sub || sub === 'ver' || sub === 'minha' || sub === 'minhas') return painel(j)

  if (sub === 'loja' || sub === 'lista') {
    const linhas = Object.entries(MONTARIAS).map(([k, d]) => {
      const origem = d.preco
        ? `💰 ${fmt(d.preco)} ouro${d.sela ? ` ou ${ITENS[d.sela]?.emoji || ''} sela` : ''}`
        : `${ITENS[d.sela]?.emoji || '🧶'} só por sela (drop em monstros altos)`
      const tem = m.lista[k] ? ' ✅' : ''
      return `${d.emoji} *${d.nome}*${tem} (nv ${d.nivelMin})\n   ${origem}\n   por nível: ${resumo(k, 1)}`
    })
    return `🛒 *ESTÁBULO*\n${LINHA}\n${linhas.join('\n')}\n${LINHA}\nCompre com: *!montaria comprar nome*`
  }

  if (sub === 'comprar') {
    const k = achar(resto)
    if (!k) return 'Use: *!montaria comprar nome* (veja *!montaria loja*)'
    const d = MONTARIAS[k]
    if (m.lista[k]) return `⚠️ Você já tem ${d.nome}.`
    if (!d.preco) return `⚠️ ${d.nome} não se compra: é preciso encontrar a ${ITENS[d.sela]?.nome || 'sela'} e usar *!montaria domar*.`
    if (j.nivel < d.nivelMin) return `⚠️ Você precisa do nível *${d.nivelMin}* para ter ${d.nome}.`
    if ((j.ouro || 0) < d.preco) return `⚠️ Faltam 💰 ${fmt(d.preco - j.ouro)} ouro (preço ${fmt(d.preco)}).`
    j.ouro -= d.preco
    m.lista[k] = { nivel: 1, xp: 0 }
    if (!m.ativa) { m.ativa = k; reaplicar(j) }
    await salvar()
    return `🎉 *NOVA MONTARIA!*\n${LINHA}\n${d.emoji} *${d.nome}* é sua!\n${m.ativa === k ? 'Já está montada. ' : 'Monte com *!montaria montar ' + k + '*. '}`
  }

  if (sub === 'domar') {
    const chave = (resto || '').trim().toLowerCase().replace(/\s+/g, '_')
    const k = Object.keys(MONTARIAS).find((x) => MONTARIAS[x].sela && (MONTARIAS[x].sela === chave || semAcento(MONTARIAS[x].nome).includes(semAcento(resto).trim()) && resto.trim()))
    if (!k) return 'Use: *!montaria domar sela_wyvern* (a sela cai de monstros altos).'
    const d = MONTARIAS[k]
    if (m.lista[k]) return `⚠️ Você já tem ${d.nome}.`
    if (!((j.inventario || {})[d.sela] > 0)) return `⚠️ Você não tem ${ITENS[d.sela]?.nome || d.sela}.`
    if (j.nivel < d.nivelMin) return `⚠️ Você precisa do nível *${d.nivelMin}* para domar ${d.nome}.`
    j.inventario[d.sela] -= 1
    if (j.inventario[d.sela] <= 0) delete j.inventario[d.sela]
    m.lista[k] = { nivel: 1, xp: 0 }
    if (!m.ativa) { m.ativa = k; reaplicar(j) }
    await salvar()
    return `🧶 *DOMADA!*\n${LINHA}\n${d.emoji} *${d.nome}* aceitou você como dono!${m.ativa === k ? '\nJá está montada.' : '\nMonte com *!montaria montar ' + k + '*'}`
  }

  if (sub === 'montar') {
    const k = achar(resto)
    if (!k || !m.lista[k]) return '⚠️ Você não tem essa montaria. Veja *!montaria*.'
    m.ativa = k
    reaplicar(j)
    await salvar()
    return `${MONTARIAS[k].emoji} Você montou em *${MONTARIAS[k].nome}* (nível ${m.lista[k].nivel}).\n${resumo(k, m.lista[k].nivel)}`
  }

  if (sub === 'desmontar') {
    if (!m.ativa) return '⚠️ Você não está montado.'
    const nome = MONTARIAS[m.ativa].nome
    m.ativa = null
    reaplicar(j)
    await salvar()
    return `🚫 Você desmontou de *${nome}*. Os bônus saíram dos seus atributos.`
  }

  if (sub === 'alimentar') {
    const k = resto ? achar(resto) : m.ativa
    if (!k || !m.lista[k]) return '⚠️ Escolha uma montaria que você tenha (*!montaria alimentar nome*) ou monte uma.'
    const a = m.lista[k]
    if (a.nivel >= NIVEL_MAX) return '🏆 Essa montaria já está no nível máximo.'
    if (a.nivel >= j.nivel) return `⚠️ A montaria não pode passar do seu nível (${j.nivel}).`
    const custo = custoAlimentar(a.nivel)
    if ((j.ouro || 0) < custo) return `⚠️ Ração especial custa 💰 ${fmt(custo)} ouro (você tem ${fmt(j.ouro)}).`
    j.ouro -= custo
    a.nivel += 1
    a.xp = 0
    if (m.ativa === k) reaplicar(j)
    await salvar()
    return `🍖 *${MONTARIAS[k].nome}* comeu bem e subiu para o nível *${a.nivel}*!\n${resumo(k, a.nivel)}`
  }

  return painel(j)
}

// chamado após cada vitória na caçada. Devolve linhas de texto para mostrar.
export function xpMontaria(j, { elite = false, lendario = false } = {}) {
  const m = j.v2?.mont
  if (!m || !m.ativa || !m.lista[m.ativa]) return []
  const a = m.lista[m.ativa]
  if (a.nivel >= NIVEL_MAX || a.nivel >= j.nivel) return []
  a.xp += lendario ? 5 : elite ? 3 : 1
  const d = MONTARIAS[m.ativa]
  const msgs = []
  while (a.nivel < NIVEL_MAX && a.nivel < j.nivel && a.xp >= xpPara(a.nivel)) {
    a.xp -= xpPara(a.nivel)
    a.nivel += 1
    reaplicar(j)
    msgs.push(`🐎 *${d.nome}* subiu para o nível *${a.nivel}*! (${resumo(m.ativa, a.nivel)})`)
  }
  return msgs
}

// perfil curto para outros módulos (ex.: painel)
export function linhaMontaria(j) {
  const m = j.v2?.mont
  if (!m?.ativa || !m.lista[m.ativa]) return null
  return `${MONTARIAS[m.ativa].emoji} ${MONTARIAS[m.ativa].nome} nv ${m.lista[m.ativa].nivel}`
}
