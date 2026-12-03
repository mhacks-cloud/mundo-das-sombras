import { buscarJogador, salvar } from './banco.js'
import { ITENS } from './loja.js'
import { registrarForjaExtra } from './forja_extra.js'

const L = '——————————————'

Object.assign(ITENS, {
  espada_void:          { nome: 'Espada do Void',          emoji: '🌌', tipo: 'arma', bonus: 45,  preco: 20000,  nivel: 15, forja: true },
  lanca_carmesim:       { nome: 'Lança Carmesim',          emoji: '🩸', tipo: 'arma', bonus: 60,  preco: 40000,  nivel: 20, forja: true },
  bumerangue_celestial: { nome: 'Bumerangue Celestial',    emoji: '🪃', tipo: 'arma', bonus: 80,  preco: 70000,  nivel: 25, forja: true },
  katana_eclipse:       { nome: 'Katana do Eclipse',       emoji: '🌘', tipo: 'arma', bonus: 110, preco: 120000, nivel: 30, forja: true },
  foice_ceifador:       { nome: 'Foice do Ceifador',       emoji: '☠️', tipo: 'arma', bonus: 150, preco: 300000, nivel: 40, forja: true },
})

const RECEITAS = {
  espada_void:          { ouro: 8000,   mats: { fragmento_obsidiana: 15, essencia_espectral: 15, cristal_sombrio: 3 } },
  lanca_carmesim:       { ouro: 15000,  mats: { chama_infernal: 10, chifre_demonio: 15, gema_rubi: 8 } },
  bumerangue_celestial: { ouro: 25000,  mats: { gema_safira: 10, runa_torre: 8, estrela_caida: 1 } },
  katana_eclipse:       { ouro: 40000,  mats: { nucleo_golem: 3, selo_demoniaco: 3, diamante_negro: 2 } },
  foice_ceifador:       { ouro: 100000, mats: { coracao_titan: 3, coroa_quebrada: 3, estrela_caida: 2, diamante_negro: 3 } },
}

registrarForjaExtra(ITENS, RECEITAS)

const nomeItem = (k) => ITENS[k] ? `${ITENS[k].emoji} ${ITENS[k].nome}` : k

export async function cmdForja({ id, args }) {
  const j = buscarJogador(id)
  if (!j) return '⚠️ Você ainda não tem personagem. Crie com: *!criar SeuNome*'
  j.inventario ??= {}
  const chave = (args[0] || '').toLowerCase()

  if (!chave) {
    const lista = Object.entries(RECEITAS).map(([k, r]) => {
      const mats = Object.entries(r.mats).map(([m, q]) => `${nomeItem(m)} x${q}`).join(', ')
      return `${nomeItem(k)} (+${ITENS[k].bonus} ${({ arma: 'Ataque', colar: 'Ataque', armadura: 'Defesa', elmo: 'Defesa', botas: 'Vida máx', anel: 'Agilidade' })[ITENS[k].tipo] || ''})\n   🔑 *!forja ${k}*\n   📦 ${mats}\n   💰 ${r.ouro} ouro`
    }).join('\n\n')
    return `🔥 *FORJA SOMBRIA*\n${L}\n${lista}\n${L}\nArmas da forja não dropam nem vendem na loja.`
  }

  const r = RECEITAS[chave]
  if (!r) return '⚠️ Essa arma não existe. Veja a lista com *!forja*'

  const falta = []
  for (const [m, q] of Object.entries(r.mats)) {
    const tem = j.inventario[m] || 0
    if (tem < q) falta.push(`${nomeItem(m)}: ${tem}/${q}`)
  }
  if ((j.ouro || 0) < r.ouro) falta.push(`💰 Ouro: ${j.ouro || 0}/${r.ouro}`)
  if (falta.length) return `⚠️ *Faltam materiais para forjar ${nomeItem(chave)}:*\n${L}\n${falta.join('\n')}`

  for (const [m, q] of Object.entries(r.mats)) {
    j.inventario[m] -= q
    if (j.inventario[m] <= 0) delete j.inventario[m]
  }
  j.ouro -= r.ouro
  j.inventario[chave] = (j.inventario[chave] || 0) + 1
  await salvar()
  return `🔥 *FORJA CONCLUÍDA!*\n${L}\nVocê forjou ${nomeItem(chave)} (+${ITENS[chave].bonus} Ataque)\nEquipe com: *!equipar ${chave}*`
}
