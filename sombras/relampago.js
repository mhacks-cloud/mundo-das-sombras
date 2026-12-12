import { buscarJogador, salvar } from './banco.js'
import { NOME_JOGO, NIVEL, xpParaProximoNivel } from './config.js'
import { ehAdmin } from './admin.js'

const L = '━━━━━━━━━━━━━━━━━━'
let ativo = null

function subirNiveis(j) {
  let s = 0
  while (j.nivel < (globalThis.__NIVEL_MAX ?? 200) && j.xp >= xpParaProximoNivel(j.nivel)) {
    j.xp -= xpParaProximoNivel(j.nivel)
    j.nivel += 1
    j.pontos += NIVEL.pontosPorNivel
    j.hpMax += NIVEL.hpPorNivel
    j.mpMax += NIVEL.mpPorNivel
    s += 1
  }
  if (s > 0) { j.hp = j.hpMax; j.mp = j.mpMax }
  return s
}

export async function cmdRelampago({ id, args }) {
  const sub = (args[0] || '').toLowerCase()

  if (sub === 'iniciar') {
    if (!ehAdmin(id)) return '⛔ Só administradores podem usar isso.'
    const min = Math.min(720, Math.max(5, Number(args[1]) || 60))
    ativo = { id: Date.now(), ate: Date.now() + min * 60000 }
    return (
      `⚡⚡ *EVENTO RELÂMPAGO!* ⚡⚡\n${L}\n` +
      `Por *${min} minutos*, todo jogador pode pegar um bônus gigante de XP e ouro!\n${L}\n` +
      `Pegue agora: *!relampago*\n_(uma vez por jogador)_`
    )
  }
  if (sub === 'parar') {
    if (!ehAdmin(id)) return '⛔ Só administradores podem usar isso.'
    ativo = null
    return '🛑 Evento relâmpago encerrado.'
  }

  if (!ativo || ativo.ate < Date.now()) return '⚡ Nenhum evento relâmpago ativo agora.'
  const j = buscarJogador(id)
  if (!j) return `⚠️ Você ainda não tem personagem no *${NOME_JOGO}*.\nCrie o seu com: *!criar SeuNome*`
  if (j.relampago === ativo.id) return '✅ Você já pegou o bônus deste evento.'
  const xp = 100 + j.nivel * 20
  const ouro = 100 + j.nivel * 15
  j.relampago = ativo.id
  j.xp += xp
  j.ouro += ouro
  const antes = j.nivel
  const s = subirNiveis(j)
  await salvar()
  return (
    `⚡ *BÔNUS RELÂMPAGO!*\n${L}\n✨ +${xp} XP | 💰 +${ouro} ouro` +
    (s > 0 ? `\n\n🌟 *LEVEL UP!* Nível ${antes} ➜ *${j.nivel}*` : '')
  )
}
