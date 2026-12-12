import { buscarJogador, salvar } from './banco.js'
import { NOME_JOGO, NIVEL, xpParaProximoNivel } from './config.js'

const L = '━━━━━━━━━━━━━━━━━━'
const FUSO = 'America/Sao_Paulo'

export const EVENTOS = [
  { chave: 'manha', nome: 'Despertar do Herói', emoji: '🌅', de: 7, ate: 10, xp: 60, ouro: 40 },
  { chave: 'ouro', nome: 'Feira do Ouro', emoji: '💰', de: 12, ate: 14, xp: 20, ouro: 150 },
  { chave: 'noite', nome: 'Noite das Sombras', emoji: '🌙', de: 19, ate: 23, xp: 150, ouro: 80 },
]

const dia = () => new Date().toLocaleDateString('sv-SE', { timeZone: FUSO })
const hora = () => Number(new Date().toLocaleTimeString('sv-SE', { timeZone: FUSO }).split(':')[0])

function semPersonagem() {
  return `⚠️ Você ainda não tem personagem no *${NOME_JOGO}*.\nCrie o seu com: *!criar SeuNome*`
}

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

const fmt = (h) => `${String(h).padStart(2, '0')}h`

export async function cmdEvento({ id, args }) {
  const j = buscarJogador(id)
  if (!j) return semPersonagem()
  const h = hora()
  const hoje = dia()
  if (!j.eventos || j.eventos.dia !== hoje) j.eventos = { dia: hoje, coletados: [] }
  const ativo = EVENTOS.find((e) => h >= e.de && h < e.ate)

  if ((args[0] || '').toLowerCase() === 'coletar') {
    if (!ativo) return '⚠️ Nenhum evento ativo agora. Veja os horários em *!evento*'
    if (j.eventos.coletados.includes(ativo.chave)) return `✅ Você já coletou *${ativo.nome}* hoje.`
    const xp = ativo.xp + j.nivel * 5
    const ouro = ativo.ouro + j.nivel * 10
    j.xp += xp
    j.ouro += ouro
    j.eventos.coletados.push(ativo.chave)
    const antes = j.nivel
    const s = subirNiveis(j)
    await salvar()
    return (
      `${ativo.emoji} *${ativo.nome.toUpperCase()}!*\n${L}\n💰 +${ouro} ouro | ✨ +${xp} XP` +
      (s > 0 ? `\n\n🌟 *LEVEL UP!* Nível ${antes} ➜ *${j.nivel}*` : '')
    )
  }

  const linhas = EVENTOS.map((e) => {
    const st = j.eventos.coletados.includes(e.chave) ? '🏁 coletado' : h >= e.de && h < e.ate ? '🟢 ATIVO' : h >= e.ate ? '⌛ encerrado' : '⏰ em breve'
    return `${e.emoji} *${e.nome}* (${fmt(e.de)}-${fmt(e.ate)})\n   ${st}`
  })
  await salvar()
  return (
    `🎉 *EVENTOS DO DIA*\n${L}\n${linhas.join('\n\n')}\n${L}\n` +
    (ativo ? `Coletar agora: *!evento coletar*` : 'Volte no horário de um evento e use *!evento coletar*') +
    '\n(Horário de Brasília)'
  )
}
