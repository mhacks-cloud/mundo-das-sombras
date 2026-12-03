import { buscarJogador, salvar } from './banco.js'
import { NOME_JOGO, CLASSES } from './config.js'
import { bonusPet } from './pets.js'
import { aplicarPassivaAtributos } from './passivas.js'

const L = '━━━━━━━━━━━━━━━━━━'
const DUR = 10 * 60 * 1000
const CD = 3 * 60 * 1000
const S = (nome, emoji, mp, nivel, atk, def, agi, cura) => ({ nome, emoji, mp, nivel, atk, def, agi, cura })

const SKILLS = {
  guerreiro: [S('Grito de Guerra', '📣', 20, 1, 8, 5, 0, 0), S('Fúria Imparável', '🔥', 50, 10, 20, 10, 0, 0)],
  mago:      [S('Concentração Arcana', '🔮', 25, 1, 15, 0, 0, 0), S('Tempestade Arcana', '🌩️', 60, 10, 35, 0, 5, 0)],
  assassino: [S('Sombra Veloz', '🌑', 20, 1, 6, 0, 10, 0), S('Dança da Morte', '🗡️', 50, 10, 15, 0, 20, 0)],
  arqueiro:  [S('Olho de Águia', '🦅', 20, 1, 8, 0, 6, 0), S('Chuva de Flechas', '🏹', 50, 10, 18, 0, 12, 0)],
  paladino:  [S('Escudo Sagrado', '🛡️', 25, 1, 0, 12, 0, 30), S('Bênção Divina', '✨', 60, 10, 8, 25, 0, 80)],
  ceifador:  [S('Colheita Sombria', '🩸', 30, 1, 12, 0, 0, 20), S('Ceifa de Almas', '💀', 70, 10, 30, 5, 5, 60)],
  gladiador:     [S('Postura de Arena', '🛡', 20, 1, 6, 8, 0, 0), S('Fúria da Arena', '🏆', 50, 10, 18, 12, 4, 0)],
  sanguinario:   [S('Sede de Sangue', '🩸', 20, 1, 10, 0, 5, 0), S('Banho Carmesim', '🧛', 55, 10, 26, 0, 10, 15)],
  necromante:    [S('Pacto Sombrio', '🦴', 25, 1, 12, 0, 0, 10), S('Legião dos Mortos', '👻', 60, 10, 34, 5, 0, 20)],
  estigio:       [S('Véu do Estige', '🌊', 20, 1, 8, 6, 0, 5), S('Fúria do Rio Negro', '🌑', 55, 10, 22, 12, 5, 10)],
  laminasgemeas: [S('Dança das Lâminas', '🗡', 20, 1, 8, 0, 8, 0), S('Tempestade Gêmea', '🌪', 50, 10, 20, 0, 18, 0)],
  bardo:         [S('Canção de Coragem', '🎵', 20, 1, 5, 5, 5, 5), S('Hino Épico', '🎶', 55, 10, 12, 12, 12, 30)],
}

const NOMES_EVO = {
  guerreiro: ['Cavaleiro', 'Senhor da Guerra'],
  mago: ['Arquimago', 'Mago Supremo'],
  assassino: ['Sombra Letal', 'Mestre das Sombras'],
  arqueiro: ['Franco-Atirador', 'Lenda do Arco'],
  paladino: ['Cruzado', 'Guardião Divino'],
  ceifador: ['Ceifador Sombrio', 'Ceifador da Morte'],
  gladiador:     ['Campeão da Arena', 'Lenda do Coliseu'],
  sanguinario:   ['Caçador Carmesim', 'Senhor do Sangue'],
  necromante:    ['Invocador de Almas', 'Lorde dos Mortos'],
  estigio:       ['Guardião do Estige', 'Senhor do Rio Negro'],
  laminasgemeas: ['Dançarino de Lâminas', 'Mestre Gêmeo'],
  bardo:         ['Menestrel', 'Maestro Lendário'],
}
const EVO_NIVEL = [10, 20]
const EVO_CUSTO = [1000, 5000]

const custoMp = (j, s) => (j.classe === 'mago' ? Math.ceil(s.mp * 0.8) : s.mp)

function tempo(ms) {
  const t = Math.ceil(ms / 1000)
  const m = Math.floor(t / 60)
  return m > 0 ? `${m}min ${t % 60}s` : `${t}s`
}

function semPersonagem() {
  return `⚠️ Você ainda não tem personagem no *${NOME_JOGO}*.\nCrie o seu com: *!criar SeuNome*`
}

export function bonusSkill(j, eu) {
  return aplicarPassivaAtributos(j, _bonusSkillBase(j, eu))
}

function _bonusSkillBase(j, eu) {
  const p = bonusPet(j)
  const base = { atk: eu.atk + p.atk, def: eu.def + p.def, agi: eu.agi + p.agi }
  const b = j.buff
  if (b && b.ate > Date.now()) return { atk: base.atk + b.atk, def: base.def + b.def, agi: base.agi + b.agi }
  return base
}

export function nomeClasse(j) {
  const e = j.evolucao || 0
  return e > 0 ? NOMES_EVO[j.classe][e - 1] : CLASSES[j.classe].nome
}

export async function cmdSkill({ id, args }) {
  const j = buscarJogador(id)
  if (!j) return semPersonagem()
  const lista = SKILLS[j.classe]
  const c = CLASSES[j.classe]
  const falta = (j.ultimaSkill || 0) + CD - Date.now()

  if (args.length === 0) {
    const linhas = lista.map((s, i) => {
      const trava = j.nivel < s.nivel ? ` 🔒 Nv ${s.nivel}` : ''
      const ef = [s.atk && `+${s.atk} ATK`, s.def && `+${s.def} DEF`, s.agi && `+${s.agi} AGI`, s.cura && `cura ${s.cura}`].filter(Boolean).join(', ')
      return `*${i + 1}.* ${s.emoji} *${s.nome}*${trava}\n   🔵 ${s.mp} MP | ${ef}`
    })
    return (
      `✨ *HABILIDADES*\n${L}\n${c.emoji} ${nomeClasse(j)}\n🔵 Mana: ${j.mp}/${j.mpMax}\n${L}\n` +
      `${linhas.join('\n\n')}\n${L}\nUsar: *!skill 1*\nO efeito dura 10 min (vale em *!cacar* e *!dungeon*).\n` +
      (falta > 0 ? `⏳ Espere ${tempo(falta)} para usar de novo.` : '')
    )
  }

  const s = lista[Number(args[0]) - 1]
  if (!s) return '⚠️ Habilidade inválida. Veja a lista com *!skill*'
  if (j.nivel < s.nivel) return `🔒 Essa habilidade exige o nível *${s.nivel}*.`
  if (falta > 0) return `⏳ Você precisa esperar *${tempo(falta)}* para usar outra habilidade.`
  if (j.mp < custoMp(j, s)) return `⚠️ Mana insuficiente. Custa *${custoMp(j, s)}* e você tem *${j.mp}*.`

  j.mp -= custoMp(j, s)
  j.ultimaSkill = Date.now()
  j.buff = { atk: s.atk, def: s.def, agi: s.agi, ate: Date.now() + DUR }
  if (s.cura) j.hp = Math.min(j.hpMax, j.hp + s.cura)
  await salvar()
  return (
    `${s.emoji} *${s.nome.toUpperCase()}!*\n${L}\n` +
    `${s.atk ? `⚔️ +${s.atk} Ataque\n` : ''}${s.def ? `🛡️ +${s.def} Defesa\n` : ''}${s.agi ? `💨 +${s.agi} Agilidade\n` : ''}` +
    `${s.cura ? `💖 Curou ${s.cura} de vida (${j.hp}/${j.hpMax})\n` : ''}` +
    `⏳ Dura 10 minutos\n🔵 Mana: ${j.mp}/${j.mpMax}`
  )
}

export async function cmdEvoluir({ id }) {
  const j = buscarJogador(id)
  if (!j) return semPersonagem()
  const e = j.evolucao || 0
  if (e >= 2) return `👑 Você já alcançou a forma máxima: *${nomeClasse(j)}*!`
  const nv = EVO_NIVEL[e]
  const custo = EVO_CUSTO[e]
  const prox = NOMES_EVO[j.classe][e]
  if (j.nivel < nv) return `🔒 Para virar *${prox}* você precisa do nível *${nv}* (custo ${custo} ouro).`
  if (j.ouro < custo) return `⚠️ Evoluir custa *${custo}* ouro. Você tem *${j.ouro}*.`
  j.ouro -= custo
  j.evolucao = e + 1
  j.hpMax += 50; j.mpMax += 30
  j.ataque += 5; j.defesa += 5; j.agilidade += 3
  j.hp = j.hpMax; j.mp = j.mpMax
  await salvar()
  return (
    `🌟🌟🌟 *EVOLUÇÃO!* 🌟🌟🌟\n${L}\n` +
    `${CLASSES[j.classe].emoji} ${CLASSES[j.classe].nome} ➜ *${prox}*\n${L}\n` +
    `❤️ Vida máx +50 | 🔵 Mana máx +30\n⚔️ +5 | 🛡️ +5 | 💨 +3\n` +
    `💰 -${custo} ouro\n💖 Vida e mana recuperadas!` +
    (e + 1 < 2 ? `\n\nPróxima evolução: nível ${EVO_NIVEL[1]} (${EVO_CUSTO[1]} ouro)` : '')
  )
}
