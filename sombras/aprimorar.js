// APRIMORAR +1 a +18 (mexa só nos AJUSTES)
import { buscarJogador, salvar } from './banco.js'
import { ITENS } from './loja.js'
import './v3_corrompidos.js'

// ===== AJUSTES =====
const MAX = 30
const PERCENT = 0.05        // cada nível dá 5% do bônus do item equipado (mín. +1)
const CAI_A_PARTIR_DE = 11  // falhar tentando +11 ou mais derruba 1 nível
// chance de sucesso (%) de +1 até +18
const CHANCE = [100, 95, 90, 85, 80, 75, 70, 65, 60, 50, 45, 40, 35, 30, 25, 20, 15, 10, 12, 10, 10, 8, 8, 7, 6, 6, 5, 5, 4, 3]

const L = '---------------'
const SLOTS = {
  arma: { campo: 'ataque', emoji: '⚔️', rotulo: 'Ataque' },
  armadura: { campo: 'defesa', emoji: '🛡️', rotulo: 'Defesa' },
  elmo: { campo: 'defesa', emoji: '🪖', rotulo: 'Defesa' },
  colar: { campo: 'ataque', emoji: '📿', rotulo: 'Ataque' },
  botas: { campo: 'hpMax', emoji: '🥾', rotulo: 'Vida máx' },
  anel: { campo: 'agilidade', emoji: '💍', rotulo: 'Agilidade' },
}

const semAcento = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const nomeItem = (k) => (ITENS[k] ? ITENS[k].emoji + ' ' + ITENS[k].nome : k)

function custo(alvo) {
  const ouro = Math.round((250 * Math.pow(alvo, 1.8)) / 50) * 50
  let mats
  if (alvo <= 5) mats = { pedra_bruta: 4 + alvo * 2 }
  else if (alvo <= 9) mats = { gema_rubi: alvo - 4 }
  else if (alvo <= 12) mats = { gema_safira: alvo - 7, cristal_sombrio: alvo - 9 }
  else if (alvo <= 15) mats = { fragmento_obsidiana: (alvo - 8) * 3, cristal_sombrio: alvo - 10 }
  else if (alvo <= 17) mats = { diamante_negro: alvo - 13 }
  else if (alvo === 18) mats = { diamante_negro: 4, estrela_caida: 1 }
  else if (alvo <= 24) mats = { essencia_corrompida: alvo - 14, diamante_negro: 4 }
  else mats = { nucleo_corrompido: alvo - 23, essencia_corrompida: 15, estrela_caida: 1 }
  return { ouro, mats }
}

const nivelDe = (j, s) => (j.aprimoro && j.aprimoro[s] && Array.isArray(j.aprimoro[s].inc) ? j.aprimoro[s].inc.length : 0)

function status(j) {
  const linhas = Object.entries(SLOTS).map(([s, d]) => {
    const k = j.equip[s]
    return d.emoji + ' *' + s + '* +' + nivelDe(j, s) + ' → ' + (k && ITENS[k] ? nomeItem(k) : '_vazio_')
  })
  return (
    '🔨 *APRIMORAR*\n' + L + '\n' + linhas.join('\n') + '\n' + L +
    '\nUse: *!aprimorar arma* (ou armadura, elmo, colar, botas, anel)' +
    '\nTabela: *!aprimorar tabela*' +
    '\n⚠️ Falhar a partir de +' + CAI_A_PARTIR_DE + ' derruba 1 nível.'
  )
}

function tabela() {
  const linhas = []
  for (let n = 1; n <= MAX; n++) {
    const c = custo(n)
    const mats = Object.entries(c.mats).map(([m, q]) => nomeItem(m) + ' x' + q).join(', ')
    linhas.push('*+' + n + '* ' + CHANCE[n - 1] + '% | 💰 ' + c.ouro + ' | ' + mats)
  }
  return '📊 *TABELA DE APRIMORAMENTO*\n' + L + '\n' + linhas.join('\n') + '\n' + L +
    '\nO custo é gasto mesmo se falhar.'
}

export async function cmdAprimorar({ id, args }) {
  const j = buscarJogador(id)
  if (!j) return '⚠️ Você ainda não tem personagem. Crie com: *!criar SeuNome*'
  j.inventario ??= {}
  j.equip ??= {}
  j.aprimoro ??= {}

  const a0 = semAcento(args[0])
  if (!a0) return status(j)
  if (a0 === 'tabela') return tabela()
  if (!SLOTS[a0]) return '⚠️ Slot inválido. Use: arma, armadura, elmo, colar, botas ou anel.'

  const slot = a0
  const d = SLOTS[slot]
  const chave = j.equip[slot]
  const it = chave && ITENS[chave]
  if (!it) return '⚠️ Você não tem nada equipado em *' + slot + '*. Equipe com *!equipar*.'

  const reg = (j.aprimoro[slot] ??= { inc: [] })
  if (!Array.isArray(reg.inc)) reg.inc = []
  const nivel = reg.inc.length
  if (nivel >= MAX) return '🌟 Seu slot de *' + slot + '* já está no máximo (+' + MAX + ').'

  const alvo = nivel + 1
  const c = custo(alvo)
  const falta = []
  for (const [m, q] of Object.entries(c.mats)) {
    const tem = j.inventario[m] || 0
    if (tem < q) falta.push(nomeItem(m) + ': ' + tem + '/' + q)
  }
  if ((j.ouro || 0) < c.ouro) falta.push('💰 Ouro: ' + (j.ouro || 0) + '/' + c.ouro)
  if (falta.length) {
    return '⚠️ *Faltam itens para +' + alvo + '* (chance ' + CHANCE[alvo - 1] + '%)\n' + L + '\n' + falta.join('\n')
  }

  // gasta o custo
  j.ouro -= c.ouro
  for (const [m, q] of Object.entries(c.mats)) {
    j.inventario[m] -= q
    if (j.inventario[m] <= 0) delete j.inventario[m]
  }

  const ok = Math.random() * 100 < CHANCE[alvo - 1]
  let msg
  if (ok) {
    const inc = Math.max(1, Math.round((it.bonus || 0) * PERCENT))
    reg.inc.push(inc)
    j[d.campo] = (j[d.campo] || 0) + inc
    msg = '✨ *SUCESSO!* ' + d.emoji + ' ' + slot + ' agora está *+' + (nivel + 1) + '*\n' +
      d.rotulo + ': +' + inc + ' (total ' + j[d.campo] + ')'
  } else if (alvo >= CAI_A_PARTIR_DE && reg.inc.length > 0) {
    const perdido = reg.inc.pop()
    j[d.campo] = (j[d.campo] || 0) - perdido
    if (d.campo === 'hpMax') j.hp = Math.min(j.hp || 0, j.hpMax)
    msg = '💥 *FALHOU!* O ' + slot + ' caiu para *+' + reg.inc.length + '* (-' + perdido + ' ' + d.rotulo + ')'
  } else {
    msg = '❌ *FALHOU!* O ' + slot + ' continua *+' + nivel + '* (nada foi perdido, só o custo).'
  }
  await salvar()
  return msg + '\n' + L + '\n💰 Ouro: ' + j.ouro
}
