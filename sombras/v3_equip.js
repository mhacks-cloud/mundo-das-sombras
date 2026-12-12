// MDS EQUIP - !equip mostra todo equipamento usado
import { buscarJogador } from './banco.js'
import { ITENS } from './loja.js'

const L = '━━━━━━━━━━━━━━━━'
const SLOTS = [
  ['arma', '⚔️', 'Arma', 'Ataque'], ['armadura', '🛡️', 'Armadura', 'Defesa'], ['elmo', '🪖', 'Elmo', 'Defesa'],
  ['colar', '📿', 'Colar', 'Ataque'], ['botas', '🥾', 'Botas', 'Vida máx'], ['anel', '💍', 'Anel', 'Agilidade']
]
const nivelAp = (j, s) => (j.aprimoro && j.aprimoro[s] && Array.isArray(j.aprimoro[s].inc) ? j.aprimoro[s].inc.length : 0)

export async function cmdEquip({ id }) {
  const j = buscarJogador(id)
  if (!j) return '⚠️ Você ainda não tem personagem. Crie o seu com: *!criar SeuNome*'
  const eq = j.equip || {}
  const tot = {}
  let usados = 0
  const linhas = SLOTS.map(([s, em, nome, stat]) => {
    const k = eq[s], it = k && ITENS[k]
    if (!it) return `${em} *${nome}:* _vazio_`
    usados++
    const ap = nivelAp(j, s)
    const b = it.bonus || 0
    tot[stat] = (tot[stat] || 0) + b
    let extra = ''
    if (it.int) { tot.INT = (tot.INT || 0) + it.int; extra += ` +${it.int} INT` }
    return `${em} *${nome}:* ${it.emoji || ''} ${it.nome}${ap ? ' *+' + ap + '*' : ''}\n     ↳ +${b} ${stat}${extra}${it.classe ? ' • classe: ' + it.classe : ''}`
  })
  const somas = Object.entries(tot).map(([k, v]) => `• +${v} ${k}`).join('\n') || '_Nenhum bônus._'
  return `🎽 *EQUIPAMENTO DE ${j.nome.toUpperCase()}*\n${L}\n${linhas.join('\n')}\n${L}\n` +
    `📊 *Bônus dos itens* (${usados}/${SLOTS.length} slots)\n${somas}\n${L}\n` +
    'Use *!equipar id* • *!desequipar slot* • *!aprimorar slot*'
}

export function instalarEquip(COMANDOS) {
  COMANDOS['!equip'] = cmdEquip
  COMANDOS['!equipamento'] = cmdEquip
  COMANDOS['!equipados'] = cmdEquip
}
