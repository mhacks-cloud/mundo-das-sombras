import { buscarJogador } from './banco.js'
import { NOME_JOGO } from './config.js'
import { ITENS } from './loja.js'
import './raridade.js'
import { DROPS_EXTRA } from './monstrosextra.js'
import { registrarDropsEquip } from './drops_equip.js'
import { registrarDrops2 } from './drops_extra2.js'
import { registrarDrops3 } from './drops_extra3.js'
import { registrarOvos } from './pets_ovos.js'
import { registrarArmasRaras } from './armas_raras.js'
import { registrarMonstrosAlto } from './monstros_alto.js'
import { registrarDropsAlto } from './drops_alto.js'
import { registrarMonstrosAlto2 } from './monstros_alto2.js'
import { registrarSetsDungeon } from './sets_dungeon.js'
import { registrarSetsSquad } from './sets_squad.js'

const L = '━━━━━━━━━━━━━━━━━━'

// [item, quantidade, chance de 0 a 1]
const TABELA = {
  'Slime Sombrio': [['pocao_vida', 1, 0.15], ['pocao_mana', 1, 0.10], ['couro', 1, 0.05], ['adaga_osso', 1, 0.02]],
  'Lobo das Trevas': [['pocao_vida', 1, 0.18], ['couro', 1, 0.06], ['espada_ferro', 1, 0.05], ['gibao_reforcado', 1, 0.04]],
  'Esqueleto Guerreiro': [['pocao_vida', 1, 0.20], ['pocao_vida_grande', 1, 0.06], ['adaga_osso', 1, 0.06], ['peitoral_ferro', 1, 0.04]],
  'Espectro': [['pocao_mana', 1, 0.20], ['pocao_mana_grande', 1, 0.08], ['manto_arcano', 1, 0.04], ['cajado_arcano', 1, 0.04], ['raro_espada_ferro', 1, 0.01]],
  'Golem de Obsidiana': [['pocao_vida_grande', 1, 0.15], ['machado_guerra', 1, 0.05], ['armadura_escamas', 1, 0.03], ['raro_cota_malha', 1, 0.015]],
  'Demônio Menor': [['pocao_vida_grande', 2, 0.20], ['pocao_vida_suprema', 1, 0.06], ['katana_noturna', 1, 0.04], ['armadura_escamas', 1, 0.04], ['epico_espada_aco', 1, 0.008], ['lendario_lamina_sombria', 1, 0.002]],
  '__torre': [['pocao_vida', 1, 0.12], ['pocao_mana', 1, 0.10], ['pocao_vida_grande', 1, 0.06], ['raro_cota_malha', 1, 0.01]],
  '__chefe_torre': [['pocao_vida_suprema', 1, 0.35], ['pocao_mana_suprema', 1, 0.25], ['arco_sombrio', 1, 0.08], ['martelo_titan', 1, 0.06], ['placas_titan', 1, 0.06], ['foice_ceifa', 1, 0.02], ['manto_sombras', 1, 0.02], ['epico_armadura_obsidiana', 1, 0.02], ['lendario_armadura_obsidiana', 1, 0.005]],
}
Object.assign(TABELA, DROPS_EXTRA)
const DROPS_NOVOS = {
  'Goblin Ladrão': [['dente_goblin', 1, 0.45], ['pocao_vida', 1, 0.15], ['couro', 1, 0.04]],
  'Aranha Venenosa': [['veneno_aranha', 1, 0.40], ['pocao_vida', 1, 0.12]],
  'Morcego Sanguinário': [['asa_morcego', 1, 0.40], ['pocao_mana', 1, 0.12]],
  'Zumbi Podre': [['carne_podre', 1, 0.45], ['pocao_vida', 1, 0.12], ['cota_malha', 1, 0.02]],
  'Orc Saqueador': [['presa_orc', 1, 0.35], ['pocao_vida_grande', 1, 0.10], ['espada_ferro', 1, 0.03]],
  'Harpia das Ruínas': [['pena_harpia', 1, 0.35], ['pocao_mana_grande', 1, 0.10]],
  'Minotauro Cego': [['chifre_minotauro', 1, 0.30], ['pocao_vida_grande', 1, 0.12], ['raro_machado_guerra', 1, 0.01]],
  'Bruxa do Pântano': [['erva_pantano', 1, 0.35], ['pocao_mana_grande', 1, 0.15], ['manto_arcano', 1, 0.04]],
  'Cavaleiro Sem Cabeça': [['lanterna_maldita', 1, 0.25], ['pocao_vida_grande', 1, 0.15], ['armadura_escamas', 1, 0.04]],
  'Ogro Esmagador': [['osso_ogro', 1, 0.30], ['pocao_vida_suprema', 1, 0.08], ['martelo_titan', 1, 0.03]],
  'Lich Menor': [['filacterio', 1, 0.20], ['pocao_mana_suprema', 1, 0.10], ['cajado_arcano', 1, 0.04]],
  'Quimera': [['garra_quimera', 1, 0.20], ['pocao_vida_suprema', 1, 0.12], ['placas_titan', 1, 0.03]],
  'Titã de Gelo': [['cristal_gelo', 1, 0.20], ['pocao_vida_suprema', 2, 0.20], ['epico_martelo_titan', 1, 0.01]],
}
for (const n of ['Ogro Sanguinário [ELITE]', 'Cavaleiro da Morte [ELITE]', 'Besta das Cinzas [ELITE]', 'Ceifeiro Errante [ELITE]', 'Sombra Faminta [ELITE]', 'Verme Colossal [ELITE]']) {
  DROPS_NOVOS[n] = [['essencia_elite', 1, 0.9], ['alma_sombria', 1, 0.06], ['pocao_vida_suprema', 2, 0.6], ['gema_safira', 2, 0.5], ['cristal_sombrio', 1, 0.25], ['diamante_negro', 1, 0.12], ['epico_foice_ceifa', 1, 0.03]]
}
Object.assign(TABELA, DROPS_NOVOS)

const DROPS_MAT = {
  'Slime Sombrio': [['gosma_sombria', 1, 0.45], ['nucleo_slime', 1, 0.05]],
  'Lobo das Trevas': [['presa_lobo', 1, 0.35], ['pelo_trevas', 1, 0.15], ['coracao_lobo', 1, 0.03]],
  'Esqueleto Guerreiro': [['costela_antiga', 1, 0.35], ['cranio_runico', 1, 0.06]],
  'Espectro': [['essencia_espectral', 1, 0.30], ['lagrima_fantasma', 1, 0.05]],
  'Golem de Obsidiana': [['fragmento_obsidiana', 1, 0.35], ['nucleo_golem', 1, 0.04]],
  'Demônio Menor': [['chifre_demonio', 1, 0.25], ['chama_infernal', 1, 0.07], ['selo_demoniaco', 1, 0.012]],
  '__torre': [['pergaminho_antigo', 1, 0.20], ['runa_torre', 1, 0.06]],
  '__chefe_torre': [['coroa_quebrada', 1, 0.20], ['coracao_titan', 1, 0.05]],
}
for (const [k, l] of Object.entries(DROPS_MAT)) if (TABELA[k]) TABELA[k].push(...l)
for (const k of Object.keys(TABELA)) TABELA[k].push(['estrela_caida', 1, 0.002])
for (const k of Object.keys(TABELA)) {
  const x = k.startsWith('__chefe') ? 4 : 1
  TABELA[k].push(['pedra_bruta', 1, 0.35], ['osso_antigo', 1, 0.25], ['gema_rubi', 1, 0.06 * x], ['gema_safira', 1, 0.04 * x], ['cristal_sombrio', 1, 0.015 * x], ['diamante_negro', 1, 0.003 * x])
}
const ROTULOS = { __torre: '🗼 Torre: andares comuns', __chefe_torre: '👑 Torre: chefes' }

const pct = (c) => `${+(c * 100).toFixed(1)}%`

export function rolarDrops(j, chave) {
  j.inventario ??= {}
  j.equip ??= { arma: null, armadura: null }
  const ganhos = []
  j.pityDrop ??= 0
  const mult = Math.min(6, 1 + j.pityDrop * 0.1)
  let dropouEquip = false
  for (const [k, qtd, chance] of TABELA[chave] || []) {
    const it = ITENS[k]
    if (!it) continue
    const ehEquip = it.tipo !== 'consumivel' && it.tipo !== 'material'
    if (Math.random() >= (ehEquip ? Math.min(1, chance * mult) : chance)) continue
    const cons = it.tipo === 'consumivel' || it.tipo === 'material'
    if (!cons && ((j.inventario[k] || 0) > 0 || Object.values(j.equip).includes(k))) continue
    j.inventario[k] = (j.inventario[k] || 0) + (cons ? qtd : 1)
    if (!cons) dropouEquip = true
    ganhos.push(`${it.emoji} ${it.nome}${cons && qtd > 1 ? ` x${qtd}` : ''}`)
  }
  if (dropouEquip) j.pityDrop = 0
  else j.pityDrop = Math.min(60, j.pityDrop + 1)
  return ganhos.length ? `🎁 *Drop:* ${ganhos.join(', ')}\n` : ''
}

export async function cmdDrops({ id, args }) {
  if (!buscarJogador(id)) return `⚠️ Você ainda não tem personagem no *${NOME_JOGO}*.\nCrie o seu com: *!criar SeuNome*`
  const chaves = Object.keys(TABELA)
  if (!args[0]) {
    const lista = chaves.map((k, i) => `*${i + 1}.* ${ROTULOS[k] || k}`).join('\n')
    return `🎁 *TABELA DE DROPS*\n${L}\n${lista}\n${L}\nVer detalhes: *!drops 1*`
  }
  const k = chaves[Number(args[0]) - 1]
  if (!k) return '⚠️ Número inválido. Veja a lista com *!drops*'
  const linhas = TABELA[k].map(([item, qtd, ch]) => {
    const it = ITENS[item]
    return it ? `${it.emoji} ${it.nome}${qtd > 1 ? ` x${qtd}` : ''}\n   🎲 ${pct(ch)}` : null
  }).filter(Boolean)
  return `🎁 *DROPS: ${ROTULOS[k] || k}*\n${L}\n${linhas.join('\n')}\n${L}\nEquipamentos que você já tem não dropam de novo.`
}

registrarDropsEquip(ITENS, TABELA)
registrarDrops2(ITENS, TABELA)
registrarDrops3(ITENS, TABELA)
registrarOvos(ITENS, TABELA)
registrarArmasRaras(ITENS, TABELA)
registrarMonstrosAlto(TABELA)
registrarDropsAlto(ITENS, TABELA)
registrarMonstrosAlto2(TABELA, ITENS)
registrarSetsDungeon(ITENS, TABELA)
registrarSetsSquad(ITENS)
