import { buscarJogador, salvar } from './banco.js'
import { NOME_JOGO, CLASSES } from './config.js'
import { bonusPet } from './pets.js'
import { aplicarPassivaAtributos } from './passivas.js'
import { bonusArma } from './poder.js'
import { ultStats, linhaUlt, usarUlt } from './v3_classes.js'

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
  guerreiro: ['Cavaleiro', 'Senhor da Guerra', 'Comandante Lendário', 'Titã da Guerra', 'General Imortal', 'Colosso de Aço', 'Deus da Guerra'],
  mago: ['Arquimago', 'Mago Supremo', 'Mestre dos Elementos', 'Arcanista Eterno', 'Feiticeiro Astral', 'Senhor do Caos Arcano', 'Arquimago Divino'],
  assassino: ['Sombra Letal', 'Mestre das Sombras', 'Espectro Silencioso', 'Rei das Sombras', 'Lâmina Fantasma', 'Algoz Noturno', 'Morte Silenciosa'],
  arqueiro: ['Franco-Atirador', 'Lenda do Arco', 'Olho do Falcão', 'Arqueiro Celestial', 'Caçador das Estrelas', 'Flecha do Destino', 'Deus do Arco'],
  paladino: ['Cruzado', 'Guardião Divino', 'Campeão Sagrado', 'Arauto da Luz', 'Santo Guerreiro', 'Espada da Aurora', 'Avatar da Luz'],
  ceifador: ['Ceifador Sombrio', 'Ceifador da Morte', 'Arauto do Fim', 'Ceifador Eterno', 'Colhedor de Eras', 'Senhor das Almas', 'Morte Encarnada'],
  gladiador:     ['Campeão da Arena', 'Lenda do Coliseu', 'Rei da Arena', 'Imortal do Coliseu', 'Campeão Imortal', 'Titã do Coliseu', 'Deus da Arena'],
  sanguinario:   ['Caçador Carmesim', 'Senhor do Sangue', 'Lorde Carmesim', 'Soberano Sanguinário', 'Barão do Sangue', 'Rei Carmesim', 'Deus do Sangue'],
  necromante:    ['Invocador de Almas', 'Lorde dos Mortos', 'Arquilich', 'Imperador dos Mortos', 'Senhor da Eternidade', 'Rei dos Condenados', 'Deus dos Mortos'],
  estigio:       ['Guardião do Estige', 'Senhor do Rio Negro', 'Arauto do Abismo', 'Soberano do Estige', 'Barqueiro do Abismo', 'Rei do Estige', 'Deus do Rio Negro'],
  laminasgemeas: ['Dançarino de Lâminas', 'Mestre Gêmeo', 'Tempestade de Aço', 'Lâmina Eterna', 'Furacão Gêmeo', 'Dançarino Eterno', 'Deus das Lâminas'],
  bardo:         ['Menestrel', 'Maestro Lendário', 'Trovador Épico', 'Voz dos Deuses', 'Lenda Viva', 'Cantor das Eras', 'Maestro dos Deuses'],
}
const EVO_NIVEL = [10, 20, 35, 50, 65, 80, 100]
const EVO_CUSTO = [1000, 5000, 15000, 40000, 60000, 150000, 400000]
// ganho de cada evolução: [vida máx, mana máx, ataque, defesa, agilidade]
const EVO_GANHO = [[50, 30, 5, 5, 3], [50, 30, 5, 5, 3], [80, 50, 8, 8, 4], [120, 70, 12, 12, 6],
  [160, 90, 16, 16, 8], [200, 120, 20, 20, 10], [260, 160, 26, 26, 13]]
const EVO_MAX = EVO_NIVEL.length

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
  const a = bonusArma(j, base) // atributo especial da arma lendária/mítica/divina
  base.atk += a.atk; base.def += a.def; base.agi += a.agi
  const u = ultStats(j)
  base.atk += u.atk; base.def += u.def; base.agi += u.agi
  const b = j.buff
  if (b && b.ate > Date.now()) return { atk: base.atk + b.atk, def: base.def + b.def, agi: base.agi + b.agi }
  return base
}

export function nomeClasse(j) {
  const e = j.evolucao || 0
  return e > 0 ? NOMES_EVO[j.classe][e - 1] : CLASSES[j.classe].nome
}

export function infoEvolucao(j) {
  const e = j.evolucao || 0
  return {
    atual: e,
    max: EVO_MAX,
    nome: nomeClasse(j),
    proxNome: NOMES_EVO[j.classe]?.[e] ?? null,
    proxNivel: EVO_NIVEL[e] ?? null,
    proxCusto: EVO_CUSTO[e] ?? null,
  }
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
      `${linhas.join('\n\n')}${linhaUlt(j)}\n${L}\nUsar: *!skill 1*\nO efeito dura 10 min (vale em *!cacar* e *!dungeon*).\n` +
      (falta > 0 ? `⏳ Espere ${tempo(falta)} para usar de novo.` : '')
    )
  }

  if (String(args[0]) === '3') return usarUlt(j)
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
  if (e >= EVO_MAX) return `👑 Você já alcançou a forma máxima: *${nomeClasse(j)}*!`
  const nv = EVO_NIVEL[e]
  const custo = EVO_CUSTO[e]
  const prox = NOMES_EVO[j.classe][e]
  if (j.nivel < nv) return `🔒 Para virar *${prox}* você precisa do nível *${nv}* (custo ${custo} ouro).`
  if (j.ouro < custo) return `⚠️ Evoluir custa *${custo}* ouro. Você tem *${j.ouro}*.`
  j.ouro -= custo
  j.evolucao = e + 1
  const [gHp, gMp, gAtk, gDef, gAgi] = EVO_GANHO[e]
  j.hpMax += gHp; j.mpMax += gMp
  j.ataque += gAtk; j.defesa += gDef; j.agilidade += gAgi
  j.hp = j.hpMax; j.mp = j.mpMax
  await salvar()
  return (
    `🌟🌟🌟 *EVOLUÇÃO!* 🌟🌟🌟\n${L}\n` +
    `${CLASSES[j.classe].emoji} ${CLASSES[j.classe].nome} ➜ *${prox}*\n${L}\n` +
    `❤️ Vida máx +${gHp} | 🔵 Mana máx +${gMp}\n⚔️ +${gAtk} | 🛡️ +${gDef} | 💨 +${gAgi}\n` +
    `💰 -${custo} ouro\n💖 Vida e mana recuperadas!` +
    (e + 1 < EVO_MAX ? `\n\nPróxima evolução: nível ${EVO_NIVEL[e + 1]} (${EVO_CUSTO[e + 1]} ouro)` : '\n\n👑 Forma máxima alcançada!')
  )
}
