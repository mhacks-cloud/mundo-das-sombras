// ITENS POR CLASSE: arma e armadura exclusivas, 3 faixas (15, 25, 35)
// Caem no !cacar (batalha.js chama sortearItemClasse). Teste: CLASSE_TESTE=1 node index.js (100% de chance)
import { ITENS } from './loja.js'
import { buscarJogador } from './banco.js'

const TESTE = process.env.CLASSE_TESTE === '1'
const L = '━━━━━━━━━━━━━━'
const FAIXAS = [15, 25, 35, 50, 70] // 50 e 70: endgame (só dropam pra jogadores desse nível)
// números de equilíbrio (palpites): bônus de arma, de armadura, preço e chance de drop
const BONUS_ARMA = { 15: 36, 25: 62, 35: 92, 50: 190, 70: 260 }
const BONUS_ARM = { 15: 26, 25: 44, 35: 72, 50: 150, 70: 230 }
const PRECO = { 15: 3000, 25: 9000, 35: 25000, 50: 60000, 70: 150000 }
const CHANCE = { 15: 0.03, 25: 0.025, 35: 0.02, 50: 0.015, 70: 0.01 }
// bônus extra de quem usa o item da própria classe (padrão 1.2 = +20%)
const FATOR_CLASSE = { 50: 1.3, 70: 1.4 }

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

// Nomes das faixas 50 e 70: [faixa 50, faixa 70]
const SUFIXOS_ALTO = {
  guerreiro: ['do Rei Caído', 'do Deus da Guerra'],
  mago: ['do Vazio Estelar', 'do Criador de Mundos'],
  assassino: ['da Lua Negra', 'do Ceifador Silencioso'],
  arqueiro: ['do Caçador Celeste', 'da Estrela Cadente'],
  paladino: ['do Alvorecer Divino', 'dos Serafins'],
  ceifador: ['da Colheita Final', 'do Fim dos Tempos'],
  gladiador: ['do Rei do Coliseu', 'dos Imortais'],
  estigio: ['do Abismo Negro', 'do Rio dos Mortos'],
  laminasgemeas: ['da Tormenta Dupla', 'do Dragão Gêmeo'],
  sanguinario: ['do Rei Carmesim', 'do Oceano de Sangue'],
  necromante: ['do Lich Ancestral', 'do Senhor da Morte'],
  bardo: ['do Mestre das Eras', 'da Canção Eterna'],
}
for (const [c, d] of Object.entries(DADOS)) {
  const sf = SUFIXOS_ALTO[c]
  if (!sf || d.armas.length !== 3) continue
  const nA = d.armas[0].split(' ')[0]
  const nD = d.armaduras[0].split(' ')[0]
  d.armas.push(`${nA} ${sf[0]}`, `${nA} ${sf[1]}`)
  d.armaduras.push(`${nD} ${sf[0]}`, `${nD} ${sf[1]}`)
}

const chaveArma = (c, f) => DADOS[c].palavra + '_' + c + '_' + f
const chaveArm = (c, f) => 'armadura_' + c + '_' + f

for (const [c, d] of Object.entries(DADOS)) {
  FAIXAS.forEach((f, i) => {
    const ka = chaveArma(c, f)
    const kd = chaveArm(c, f)
    if (!ITENS[ka]) {
      ITENS[ka] = { nome: d.armas[i], emoji: d.ea, tipo: 'arma', bonus: BONUS_ARMA[f], preco: PRECO[f], nivel: f, exclusivo: true, classe: c, classeNome: d.nome, ...(FATOR_CLASSE[f] ? { fatorClasse: FATOR_CLASSE[f] } : {}) }
    }
    if (!ITENS[kd]) {
      ITENS[kd] = { nome: d.armaduras[i], emoji: d.ed, tipo: 'armadura', bonus: BONUS_ARM[f], preco: PRECO[f], nivel: f, exclusivo: true, classe: c, classeNome: d.nome, ...(FATOR_CLASSE[f] ? { fatorClasse: FATOR_CLASSE[f] } : {}) }
    }
  })
}


const INT_NECRO = {
  15: { arma: 8, armadura: 5 },
  25: { arma: 14, armadura: 9 },
  35: { arma: 20, armadura: 14 },
  50: { arma: 30, armadura: 22 },
  70: { arma: 42, armadura: 32 }
}

for (const [nivel, v] of Object.entries(INT_NECRO)) {
  const a = ITENS['varinha_necromante_' + nivel]
  const m = ITENS['armadura_necromante_' + nivel]

  if (!a || !m) {
    throw Error('Equipamento do Necromante ausente: ' + nivel)
  }

  // Mantém ATQ e DEF existentes.
  // A INT é calculada dinamicamente.
  a.int ??= v.arma
  a.magica = true
  m.int ??= v.armadura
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
    const base = mn >= 30 ? 35 : mn >= 20 ? 25 : mn >= 10 ? 15 : 0
    if (!base) return ''
    // jogadores de nível alto também rolam as faixas 50 e 70 nos monstros de topo
    const faixas = [base]
    if (base === 35) {
      if ((j.nivel || 0) >= 50) faixas.unshift(50)
      if ((j.nivel || 0) >= 70) faixas.unshift(70)
    }
    j.inventario ??= {}
    let faixa = 0
    let livres = []
    for (const f of faixas) {
      const l = [chaveArma(j.classe, f), chaveArm(j.classe, f)].filter((k) => !tem(j, k))
      if (!l.length) continue
      let chance = CHANCE[f] * (mon.elite ? 2 : 1)
      if (TESTE) chance = 1
      if (Math.random() < chance) { faixa = f; livres = l; break }
    }
    if (!faixa) return ''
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

  if (j.classe === 'necromante') {
    const inventario = j.inventario || {}
    const equip = Object.values(j.equip || {})

    const itens = Object.entries(ITENS)
      .filter(([k,it]) =>
        it.classe === 'necromante' &&
        !it.raridade &&
        ['arma','armadura'].includes(it.tipo)
      )
      .sort((a,b) => a[1].nivel - b[1].nivel)

    const linhas = itens.map(([k,it]) => {
      const ativo = equip.includes(k)
      const possui = (inventario[k] || 0) > 0
      const marca = ativo ? ' ✅ Equipado' :
        possui ? ' 📦 Possui' : ''

      return [
        it.emoji + ' *' + it.nome + '*' + marca,
        '⭐ Nv ' + it.nivel,
        '+' + it.bonus +
          (it.tipo === 'arma' ? ' ATQ' : ' DEF') +
          (it.int ? ' | 🧠 +' + it.int + ' INT' : ''),
        it.exclusivo ? '🎁 Obtido por drops' :
          '💰 Loja: ' + it.preco + ' ouro',
        'ID: ' + k
      ].join('\n')
    })

    return [
      '💀 *EQUIPAMENTOS DO NECROMANTE*',
      L,
      linhas.join('\n\n'),
      L,
      '🔮 Armas mágicas: 125% do bônus.',
      '🧥 Mantos: 120% da defesa.',
      'Use *!afinidade* para conferir seu equipamento.',
      'Use *!int* para conferir sua inteligência.'
    ].join('\n')
  }

  j.inventario ??= {}
  j.equip ??= {}
  const blocos = FAIXAS.map((f, i) => {
    const a = ITENS[chaveArma(j.classe, f)]
    const r = ITENS[chaveArm(j.classe, f)]
    const marca = (k) => (tem(j, k) ? ' ✅' : '')
    return (
      '*Faixa Nv ' + f + '* (' + (f >= 50 ? 'monstros de topo, você nível ' + f + '+' : 'monstros de nível ' + (f - 5) + '+') + ')\n' +
      a.emoji + ' ' + a.nome + ' +' + a.bonus + ' ATQ' + marca(chaveArma(j.classe, f)) + '\n' +
      r.emoji + ' ' + r.nome + ' +' + r.bonus + ' DEF' + marca(chaveArm(j.classe, f))
    )
  })
  return (
    '🎒 *ITENS DE CLASSE: ' + d.nome.toUpperCase() + '*\n' + L + '\n' +
    blocos.join('\n\n') + '\n' + L + '\n' +
    'Só a sua classe equipa e rende +20% (faixa 50: +30%, faixa 70: +40%). Caem no *!cacar*, de monstros do nível da faixa em diante (elites dropam mais). As faixas 50 e 70 só dropam pra jogadores de nível 50 e 70 em monstros de topo.'
  )
}
