// HZBOT - ALTAR DAS BÊNÇÃOS (mini atualização)
// Gasta ouro e ganha bônus de XP temporário em TODO combate PvE
// (caçar, dungeon, boss, horda...) via xpbonus.js. Comandos: !altar  !abencoar
import { buscarJogador, salvar } from './banco.js'
import { NOME_JOGO } from './config.js'

const L = '━━━━━━━━━━━━━━━━━━'
const NIVEL_MIN = 2
export const BENCAOS = [
  { n: 1, nome: 'Bênção Menor', emoji: '🕯️', bonus: 0.15, min: 60, custo: 30 },
  { n: 2, nome: 'Bênção Maior', emoji: '🔥', bonus: 0.35, min: 180, custo: 80 },
  { n: 3, nome: 'Bênção Divina', emoji: '🌟', bonus: 0.75, min: 360, custo: 200 },
]
const custoDe = (b, j) => b.custo * j.nivel
const fmt = (n) => Math.floor(n).toLocaleString('pt-BR')

function tempo(ms) {
  const m = Math.ceil(ms / 60000)
  return m >= 60 ? `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}` : `${m} min`
}

function ativa(j) {
  const a = j?.altar
  if (!a || a.ate <= Date.now()) return null
  return { ...BENCAOS.find((b) => b.n === a.tier), ate: a.ate }
}

// Usado por xpbonus.js: soma ao multiplicador de XP
export function bonusAltar(j) {
  return ativa(j)?.bonus || 0
}

export async function cmdAltar({ id }) {
  const j = buscarJogador(id)
  if (!j) return `⚠️ Você ainda não tem personagem no *${NOME_JOGO}*.\nCrie o seu com: *!criar SeuNome*`
  const a = ativa(j)
  const status = a
    ? `${a.emoji} Ativa: *${a.nome}* (+${Math.round(a.bonus * 100)}% XP)\n⏳ Resta *${tempo(a.ate - Date.now())}*`
    : '_Nenhuma bênção ativa._'
  const lista = BENCAOS.map(
    (b) => `*${b.n}.* ${b.emoji} ${b.nome}: +${Math.round(b.bonus * 100)}% XP por ${tempo(b.min * 60000)} — 💰 ${fmt(custoDe(b, j))}`
  ).join('\n')
  return (
    `🛐 *ALTAR DAS BÊNÇÃOS*\n${L}\n${status}\n${L}\n${lista}\n${L}\n` +
    'Use *!abencoar N* (ex: !abencoar 2)\n' +
    '_Vale pra caçadas, dungeons, chefes e hordas. Não acumula com outra bênção, mas dá pra subir de nível._'
  )
}

export async function cmdAbencoar({ id, args }) {
  const j = buscarJogador(id)
  if (!j) return `⚠️ Você ainda não tem personagem no *${NOME_JOGO}*.\nCrie o seu com: *!criar SeuNome*`
  if (j.nivel < NIVEL_MIN) return `🔒 O altar abre no nível *${NIVEL_MIN}*.`
  const b = BENCAOS.find((x) => x.n === Number(args[0]))
  if (!b) return '🛐 Escolha a bênção: *!abencoar 1*, *2* ou *3*. Veja o preço em *!altar*.'

  const a = ativa(j)
  if (a && a.n >= b.n) {
    return `🛐 Você já está sob *${a.nome}* (resta ${tempo(a.ate - Date.now())}). Só dá pra trocar por uma bênção *mais forte*.`
  }
  const custo = custoDe(b, j)
  if (j.ouro < custo) return `💸 Faltam *${fmt(custo - j.ouro)}* ouro. A ${b.nome} custa *${fmt(custo)}*.`

  j.ouro -= custo
  j.altar = { tier: b.n, ate: Date.now() + b.min * 60000 }
  const c = (j.devocao = (j.devocao || 0) + 1)
  await salvar()
  return (
    `${b.emoji} *${b.nome.toUpperCase()}* ${b.emoji}\n${L}\n` +
    `Os deuses ouviram sua oferenda!\n✨ +${Math.round(b.bonus * 100)}% de XP por *${tempo(b.min * 60000)}*\n` +
    `💰 -${fmt(custo)} ouro | Saldo: ${fmt(j.ouro)}\n🙏 Devoção: ${c} oferenda(s)`
  )
}
