// ITENS POR CLASSE: arma e armadura exclusivas, 3 faixas (15, 25, 35)
// Caem no !cacar (batalha.js chama sortearItemClasse). Teste: CLASSE_TESTE=1 node index.js (100% de chance)
import { ITENS } from './loja.js'
import { buscarJogador } from './banco.js'

const TESTE = process.env.CLASSE_TESTE === '1'
const L = '━━━━━━━━━━━━━━'
const FAIXAS = [15, 25, 35]
// números de equilíbrio (palpites): bônus de arma, de armadura, preço e chance de drop
const BONUS_ARMA = { 15: 36, 25: 62, 35: 92 }
const BONUS_ARM = { 15: 26, 25: 44, 35: 72 }
const PRECO = { 15: 3000, 25: 9000, 35: 25000 }
const CHANCE = { 15: 0.03, 25: 0.025, 35: 0.02 }

const DADOS = {
  guerreiro: { nome: 'Guerreiro', palavra: 'espada', ea: '⚔️', ed: '🛡️',
    armas: ['Espada do Veterano', 'Espada Rompe-Muralhas', 'Espada do Titã de Aço'],
    armaduras: ['Peitoral do Veterano', 'Couraça Rompe-Muralhas', 'Armadura do Titã de Aço'] },
  mago: { nome: 'Mago', palavra: 'cajado', ea: '🔮', ed: '🧙',
    armas: ['Cajado do Aprendiz Arcano', 'Cajado das Tempestades', 'Cajado do Arquimago'],
    armaduras: ['Manto do Aprendiz Arcano', 'Manto das Tempestades', 'Manto do Arquimago'] },
  assassino: { nome: 'Assassino', palavra: 'adaga', ea: '🗡️', ed: '🥷',
    armas: ['Adaga Sussurrante', 'Adaga da Noite Sem Lua', 'Adaga do Mestre das Sombras'],
    armaduras: ['Traje Sussurrante', 'Capa da Noite Sem Lua', 'Traje do Mestre das Sombras'] },
  arqueiro: { nome: 'Arqueiro', palavra: 'arco', ea: '🏹', ed: '🦺',
    armas: ['Arco do Caçador', 'Arco do Vento Cortante', 'Arco do Olho de Águia'],
    armaduras: ['Colete do Caçador', 'Colete do Vento Cortante', 'Armadura do Olho de Águia'] },
  paladino: { nome: 'Paladino', palavra: 'martelo', ea: '🔨', ed: '🛡️',
    armas: ['Martelo do Juramento', 'Martelo da Luz Sagrada', 'Martelo do Guardião Eterno'],
    armaduras: ['Armadura do Juramento', 'Armadura da Luz Sagrada', 'Armadura do Guardião Eterno'] },
  ceifador: { nome: 'Ceifador', palavra: 'foice', ea: '🪓', ed: '🧥',
    armas: ['Foice do Coletor', 'Foice da Colheita Sombria', 'Foice do Ceifador Eterno'],
    armaduras: ['Túnica do Coletor', 'Túnica da Colheita Sombria', 'Manto do Ceifador Eterno'] },
  gladiador: { nome: 'Gladiador', palavra: 'tridente', ea: '🔱', ed: '🛡️',
    armas: ['Tridente da Arena', 'Tridente do Coliseu', 'Tridente do Campeão Imortal'],
    armaduras: ['Armadura da Arena', 'Armadura do Coliseu', 'Armadura do Campeão Imortal'] },
  estigio: { nome: 'Estígio', palavra: 'lamina', ea: '🌑', ed: '🧥',
    armas: ['Lâmina do Rio Sombrio', 'Lâmina do Véu Negro', 'Lâmina do Estige Eterno'],
    armaduras: ['Manto do Rio Sombrio', 'Manto do Véu Negro', 'Manto do Estige Eterno'] },
  laminasgemeas: { nome: 'Lâminas Gêmeas', palavra: 'katana', ea: '⚔️', ed: '🥋',
    armas: ['Katanas Gêmeas de Aço', 'Katanas Gêmeas da Tempestade', 'Katanas Gêmeas do Dragão'],
    armaduras: ['Traje Gêmeo de Aço', 'Traje Gêmeo da Tempestade', 'Traje Gêmeo do Dragão'] },
  sanguinario: { nome: 'Sanguinário', palavra: 'lamina', ea: '🩸', ed: '🧛',
    armas: ['Lâmina Rubra', 'Lâmina da Sede Carmesim', 'Lâmina do Lorde de Sangue'],
    armaduras: ['Couraça Rubra', 'Couraça da Sede Carmesim', 'Couraça do Lorde de Sangue'] },
  necromante: { nome: 'Necromante', palavra: 'varinha', ea: '🦴', ed: '💀',
    armas: ['Varinha dos Ossos', 'Varinha do Pacto Sombrio', 'Varinha do Rei dos Mortos'],
    armaduras: ['Manto dos Ossos', 'Manto do Pacto Sombrio', 'Manto do Rei dos Mortos'] },
  bardo: { nome: 'Bardo', palavra: 'lira', ea: '🎻', ed: '🎭',
    armas: ['Lira do Menestrel', 'Lira dos Mil Ecos', 'Lira do Mestre Cantor'],
    armaduras: ['Traje do Menestrel', 'Traje dos Mil Ecos', 'Traje do Mestre Cantor'] },
}

const chaveArma = (c, f) => DADOS[c].palavra + '_' + c + '_' + f
const chaveArm = (c, f) => 'armadura_' + c + '_' + f

for (const [c, d] of Object.entries(DADOS)) {
  FAIXAS.forEach((f, i) => {
    const ka = chaveArma(c, f)
    const kd = chaveArm(c, f)
    if (!ITENS[ka]) {
      ITENS[ka] = { nome: d.armas[i], emoji: d.ea, tipo: 'arma', bonus: BONUS_ARMA[f], preco: PRECO[f], nivel: f, exclusivo: true, classe: c, classeNome: d.nome }
    }
    if (!ITENS[kd]) {
      ITENS[kd] = { nome: d.armaduras[i], emoji: d.ed, tipo: 'armadura', bonus: BONUS_ARM[f], preco: PRECO[f], nivel: f, exclusivo: true, classe: c, classeNome: d.nome }
    }
  })
}

function tem(j, k) {
  return (j.inventario[k] || 0) > 0 || Object.values(j.equip || {}).includes(k)
}

// chamado no fim de uma vitória no !cacar; devolve o texto do drop (ou '')
export function sortearItemClasse(j, mon) {
  try {
    if (!j || !DADOS[j.classe]) return ''
    const mn = Number(mon && mon.minNivel)
    if (!Number.isFinite(mn)) return ''
    const faixa = mn >= 30 ? 35 : mn >= 20 ? 25 : mn >= 10 ? 15 : 0
    if (!faixa) return ''
    let chance = CHANCE[faixa] * (mon.elite ? 2 : 1)
    if (TESTE) chance = 1
    if (Math.random() >= chance) return ''
    j.inventario ??= {}
    const livres = [chaveArma(j.classe, faixa), chaveArm(j.classe, faixa)].filter((k) => !tem(j, k))
    if (!livres.length) return ''
    const k = livres[Math.floor(Math.random() * livres.length)]
    const it = ITENS[k]
    if (!it) return ''
    j.inventario[k] = (j.inventario[k] || 0) + 1
    return '\n🎁 *Item de classe!* ' + it.emoji + ' ' + it.nome + ' (Nv ' + it.nivel + ')'
  } catch (e) {
    console.log('[itens_classe] erro', e.message)
    return ''
  }
}

export async function cmdItensClasse({ id }) {
  const j = buscarJogador(id)
  if (!j) return '⚠️ Você ainda não tem personagem.'
  const d = DADOS[j.classe]
  if (!d) return '⚠️ Você ainda não tem uma classe com itens cadastrados.'
  j.inventario ??= {}
  j.equip ??= {}
  const blocos = FAIXAS.map((f, i) => {
    const a = ITENS[chaveArma(j.classe, f)]
    const r = ITENS[chaveArm(j.classe, f)]
    const marca = (k) => (tem(j, k) ? ' ✅' : '')
    return (
      '*Faixa Nv ' + f + '* (monstros de nível ' + (f - 5) + '+)\n' +
      a.emoji + ' ' + a.nome + ' +' + a.bonus + ' ATQ' + marca(chaveArma(j.classe, f)) + '\n' +
      r.emoji + ' ' + r.nome + ' +' + r.bonus + ' DEF' + marca(chaveArm(j.classe, f))
    )
  })
  return (
    '🎒 *ITENS DE CLASSE: ' + d.nome.toUpperCase() + '*\n' + L + '\n' +
    blocos.join('\n\n') + '\n' + L + '\n' +
    'Só a sua classe equipa e rende +20%. Caem no *!cacar*, de monstros do nível da faixa em diante (elites dropam mais).'
  )
}
