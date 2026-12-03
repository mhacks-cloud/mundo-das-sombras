// MUNDO DAS SOMBRAS - FERRAMENTAS DE COLETA
import { buscarJogador, salvar } from './banco.js'
import { NOME_JOGO } from './config.js'

const LINHA = '──────────────────'
const MAX = 5
const PRECOS = [800, 2000, 5000, 12000, 30000]
const NIVEIS = [1, 5, 10, 15, 20]
const TOOLS = {
  minerar: { nome: 'Picareta', emoji: '⛏️', apelidos: ['picareta', 'minerar', 'mina', 'mineracao'] },
  pescar: { nome: 'Vara de Pesca', emoji: '🎣', apelidos: ['vara', 'pescar', 'pesca', 'pescaria'] },
  colher: { nome: 'Foice', emoji: '🌿', apelidos: ['foice', 'colher', 'colheita'] }
}
const norm = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
const achar = (txt) => {
  const n = norm(txt)
  return Object.keys(TOOLS).find((k) => k === n || TOOLS[k].apelidos.includes(n)) || null
}
const barra = (n) => '▰'.repeat(n) + '▱'.repeat(MAX - n)

export async function cmdFerramentas({ id, args }) {
  const j = buscarJogador(id)
  if (!j) return '⚠️ Você ainda não tem personagem. Crie o seu com: *!criar SeuNome*'
  j.ferramentas ??= {}
  const a = (args || []).map(String)
  if (norm(a[0]) === 'melhorar') {
    const tipo = achar(a.slice(1).join(' '))
    if (!tipo) return '⚠️ Qual ferramenta? Use: *!ferramentas melhorar picareta* (ou vara, foice)'
    const t = TOOLS[tipo]
    const lvl = j.ferramentas[tipo] || 0
    if (lvl >= MAX) return `✅ Sua ${t.nome} já está no nível máximo.`
    if ((j.nivel || 1) < NIVEIS[lvl]) return `⚠️ Você precisa do nível *${NIVEIS[lvl]}* para melhorar a ${t.nome}.`
    const custo = PRECOS[lvl]
    if ((j.ouro || 0) < custo) return `⚠️ Ouro insuficiente. Custa *${custo}* e você tem *${j.ouro || 0}*.`
    j.ouro -= custo
    j.ferramentas[tipo] = lvl + 1
    await salvar()
    return `🔧 *FERRAMENTA MELHORADA!*\n${LINHA}\n${t.emoji} ${t.nome}: nível *${lvl + 1}*/${MAX}\n💰 -${custo} ouro (restam ${j.ouro})`
  }
  const linhas = Object.entries(TOOLS).map(([k, t]) => {
    const lvl = j.ferramentas[k] || 0
    const prox = lvl >= MAX ? '_nível máximo_' : `próxima: 💰 ${PRECOS[lvl]} · Nv ${NIVEIS[lvl]}`
    return `${t.emoji} *${t.nome}* ${barra(lvl)} ${lvl}/${MAX}\n   ${prox}`
  })
  return `🔧 *FERRAMENTAS - ${NOME_JOGO}*\n${LINHA}\n💰 Seu ouro: *${j.ouro || 0}*\n${LINHA}\n${linhas.join('\n')}\n${LINHA}\nCada nível: −10% de espera, +20% de itens, +10% de chance de drop, −15% de risco.\nMelhorar: *!ferramentas melhorar picareta*`
}
