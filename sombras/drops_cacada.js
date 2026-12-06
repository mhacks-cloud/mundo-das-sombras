// DROPS DA CAÇADA: conserta os monstros que não soltavam equipamento.
// - Morcego Sanguinário (nível 6) não soltava nada de equipamento
// - 20 monstros de nível 31 a 59 só soltavam poção e material
// - os 10 monstros de nível 33 a 60 tinham chance baixíssima (0,4% a 1,5%)
// Teste: DROP_TESTE=1 node index.js  (chances x50)
import { MONSTROS_ALTO } from './monstros_alto.js'
import { MONSTROS_ALTO2 } from './monstros_alto2.js'

const MULT = process.env.DROP_TESTE === '1' ? 50 : 1
const CHANCE_MIN_ARMA = 0.012 // monstro alto antigo nunca fica abaixo de 1,2% por peça

const slug = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')

// bônus de acessório na mesma curva dos sets de squad (elmo/colar; anel = 40%; botas = 9x)
function bonusElmo(n) {
  const k = (n - 20) / 5
  return Math.max(10, Math.round((30 + 8 * k + k * (k - 1)) * 0.9))
}
const ACESSORIOS = [
  { tipo: 'elmo', emoji: '⛑️', nome: 'Elmo', mult: 1 },
  { tipo: 'colar', emoji: '📿', nome: 'Colar', mult: 1 },
  { tipo: 'anel', emoji: '💍', nome: 'Anel', mult: 0.4 },
  { tipo: 'botas', emoji: '🥾', nome: 'Botas', mult: 9 },
]

// nomes SEM palavra de classe (espada, lamina, arco, manto, escudo...) pra não mexer na afinidade
const NOMES = {
  'Troll das Cavernas': ['Clava de Pedra do Troll', '🪨', 'Pele Grossa do Troll', '🧌'],
  'Serpente Abissal': ['Presa da Serpente Abissal', '🐍', 'Pele Abissal da Serpente', '🌊'],
  'Bruxo Renegado': ['Orbe do Bruxo Renegado', '🔮', 'Vestes do Bruxo Renegado', '🧙'],
  'Centauro Corrompido': ['Ponta Corrompida do Centauro', '🐎', 'Armadura do Centauro Corrompido', '🛡️'],
  'Gigante de Pedra': ['Punho do Gigante de Pedra', '👊', 'Casca do Gigante de Pedra', '🗿'],
  'Fênix Sombria': ['Pena em Brasa da Fênix Sombria', '🔥', 'Plumagem Sombria', '🪶'],
  'Sentinela de Ferro': ['Garra da Sentinela de Ferro', '🤖', 'Carcaça da Sentinela de Ferro', '⚙️'],
  'Quimera Alada': ['Garra da Quimera Alada', '🦅', 'Pelagem da Quimera Alada', '🦁'],
  'Mantícora Real': ['Ferrão da Mantícora Real', '🦂', 'Pele da Mantícora Real', '🐾'],
  'Ogro Berserker': ['Tacape do Ogro Berserker', '🪓', 'Armadura de Ossos do Ogro', '🦴'],
  'Carrasco Fantasma': ['Gancho do Carrasco Fantasma', '👻', 'Mortalha do Carrasco', '🕸️'],
  'Polvo Gigante': ['Tentáculo do Polvo Gigante', '🐙', 'Pele Viscosa do Polvo', '🌊'],
  'Escorpião Colossal': ['Ferrão do Escorpião Colossal', '🦂', 'Carapaça do Escorpião Colossal', '🏜️'],
  'Feiticeiro Profano': ['Orbe Profano', '📕', 'Vestes Profanas', '🧿'],
  'Dragão de Gelo Ancião': ['Presa de Gelo Ancião', '❄️', 'Pele de Gelo Ancião', '🧊'],
  'Golem de Lava': ['Núcleo Fundido do Golem de Lava', '🌋', 'Casca de Lava Endurecida', '🔥'],
  'Lorde Vampiro': ['Presa do Lorde Vampiro', '🧛', 'Capa Rubra do Lorde Vampiro', '🩸'],
  'Behemoth Selvagem': ['Chifre do Behemoth', '🦏', 'Pele do Behemoth Selvagem', '🐗'],
  'Dracolich Faminto': ['Osso Faminto do Dracolich', '🐲', 'Pele Morta do Dracolich', '💀'],
  'Serafim Caído': ['Asa Quebrada do Serafim', '😈', 'Vestes do Serafim Caído', '🪽'],
}

function criar(ITENS, chave, def) {
  if (!ITENS[chave]) ITENS[chave] = def
}
function addDrop(TABELA, mon, item, chance) {
  TABELA[mon] ??= []
  const ex = TABELA[mon].find((d) => d[0] === item)
  if (ex) { ex[2] = Math.max(ex[2], Math.min(1, chance * MULT)); return }
  TABELA[mon].push([item, 1, Math.min(1, chance * MULT)])
}

export function registrarDropsCacada(ITENS, TABELA) {
  // 1) Morcego Sanguinário
  criar(ITENS, 'botas_morcego', { nome: 'Botas do Morcego', emoji: '🦇', tipo: 'botas', bonus: 45, preco: 250, nivel: 6, exclusivo: true })
  criar(ITENS, 'anel_morcego', { nome: 'Anel de Presa de Morcego', emoji: '💍', tipo: 'anel', bonus: 3, preco: 250, nivel: 6, exclusivo: true })
  addDrop(TABELA, 'Morcego Sanguinário', 'botas_morcego', 0.05)
  addDrop(TABELA, 'Morcego Sanguinário', 'anel_morcego', 0.04)

  // 2) monstros de nível 31 a 59 (os 20 que só soltavam poção e material)
  MONSTROS_ALTO2.forEach((m, i) => {
    const n = m.minNivel
    const nomes = NOMES[m.nome]
    if (!nomes) return
    const s = slug(m.nome)
    const ch = Math.max(0.008, 0.016 - (n - 31) * 0.00015)
    criar(ITENS, `cac_${s}_arma`, { nome: nomes[0], emoji: nomes[1], tipo: 'arma', bonus: Math.round(2.4 * n), preco: Math.round(2.4 * n) * 250, nivel: n, exclusivo: true })
    criar(ITENS, `cac_${s}_arm`, { nome: nomes[2], emoji: nomes[3], tipo: 'armadura', bonus: Math.round(1.75 * n), preco: Math.round(1.75 * n) * 250, nivel: n, exclusivo: true })
    addDrop(TABELA, m.nome, `cac_${s}_arma`, ch)
    addDrop(TABELA, m.nome, `cac_${s}_arm`, ch)
    acessorio(ITENS, TABELA, m.nome, s, n, i)
  })

  // 3) monstros de nível 33 a 60: chance mínima decente + um acessório
  MONSTROS_ALTO.forEach((m, i) => {
    const n = m.minNivel
    for (const d of TABELA[m.nome] || []) {
      const it = ITENS[d[0]]
      if (it && (it.tipo === 'arma' || it.tipo === 'armadura')) d[2] = Math.max(d[2], Math.min(1, CHANCE_MIN_ARMA * MULT))
    }
    acessorio(ITENS, TABELA, m.nome, slug(m.nome), n, i + 1)
  })
}

function acessorio(ITENS, TABELA, mon, s, n, i) {
  const a = ACESSORIOS[i % ACESSORIOS.length]
  const b = Math.max(1, Math.round(bonusElmo(n) * a.mult))
  const chave = `cac_${s}_${a.tipo}`
  criar(ITENS, chave, { nome: `${a.nome} de ${mon}`, emoji: a.emoji, tipo: a.tipo, bonus: b, preco: b * 100, nivel: n, exclusivo: true })
  addDrop(TABELA, mon, chave, 0.03)
}
