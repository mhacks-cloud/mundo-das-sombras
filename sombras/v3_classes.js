// MDS CLASSES v3: 3ª skill (ULTIMATE, nível 30) para as 12 classes + rebalanceamento
import { buscarJogador, todosJogadores, salvar } from './banco.js'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const L = '━━━━━━━━━━━━━━━━━━'
const FLAG = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dados', 'classes_v3.json')
export const ULT_NIVEL = 30
export const ULT_DUR = 5 * 60 * 1000
export const ULT_CD = 25 * 60 * 1000

const U = (nome, emoji, mp, atk, def, agi, cura, fx) => ({ nome, emoji, mp, atk, def, agi, cura, fx })
// fx: dmg (x dano causado) | recv (x dano recebido) | heal (fração da vida máx por golpe) | steal (fração do dano vira vida)
//     extra {p,m} (golpe extra) | crit {p,m} (crítico extra) | dodge p | exec (executa abaixo dessa fração de vida) | skel (esqueletos)
export const ULTS = {
  guerreiro:     U('Muralha Inabalável', '🏰', 90, 10, 30, 0, 60, { recv: 0.8, heal: 0.02 }),
  mago:          U('Cataclismo Arcano', '☄️', 120, 40, 0, 0, 0, { extra: { p: 0.3, m: 0.6 } }),
  assassino:     U('Execução Sombria', '☠️', 90, 15, 0, 25, 0, { crit: { p: 0.2, m: 1.3 } }),
  arqueiro:      U('Salva Celestial', '🌠', 90, 20, 0, 15, 0, { extra: { p: 0.3, m: 0.7 } }),
  paladino:      U('Julgamento Divino', '⚖️', 110, 10, 30, 0, 100, { heal: 0.05, recv: 0.85 }),
  ceifador:      U('Ceifa Final', '⚰️', 110, 30, 5, 0, 40, { steal: 0.1, exec: 0.25 }),
  gladiador:     U('Glória do Coliseu', '🏟️', 90, 20, 15, 5, 0, { dmg: 1.15, recv: 0.9 }),
  estigio:       U('Abraço do Abismo', '🌀', 100, 22, 10, 10, 0, { dodge: 0.15, recv: 0.9 }),
  laminasgemeas: U('Mil Cortes', '🌪️', 90, 15, 0, 20, 0, { extra: { p: 0.4, m: 0.5 } }),
  sanguinario:   U('Frenesi Carmesim', '🩸', 100, 28, 0, 8, 0, { dmg: 1.15, steal: 0.1 }),
  necromante:    U('Exército Eterno', '🧟', 110, 32, 5, 0, 0, { skel: 0.4 }),
  bardo:         U('Sinfonia Final', '🎼', 100, 14, 14, 14, 50, { heal: 0.04, dmg: 1.1 })
}

// ajustes de base (só sobe; quem já tem personagem recebe a diferença uma única vez)
export const AJUSTES = {
  guerreiro: { mp: 5, ataque: 2 },
  mago: { hp: 5, defesa: 1, agilidade: 1 },
  assassino: { hp: 5 },
  arqueiro: { ataque: 2, defesa: 1 },
  paladino: { ataque: 2, agilidade: 1 },
  gladiador: { agilidade: 1 },
  necromante: { hp: 5, defesa: 1, agilidade: 1 },
  bardo: { hp: 5, ataque: 1 }
}

const tempo = (ms) => { const t = Math.ceil(ms / 1000), m = Math.floor(t / 60); return m > 0 ? `${m}min ${t % 60}s` : `${t}s` }
const pct = (x) => Math.round(x * 100)
export const custoUlt = (j) => { const u = ULTS[j.classe]; return u ? (j.classe === 'mago' ? Math.ceil(u.mp * 0.8) : u.mp) : 0 }
export const ultAtivo = (j) => !!(j && j.ult && j.ult.ate > Date.now() && ULTS[j.ult.classe])

export function descFx(u) {
  const f = u.fx, o = []
  if (f.dmg) o.push(`+${pct(f.dmg - 1)}% de dano`)
  if (f.recv) o.push(`-${pct(1 - f.recv)}% de dano recebido`)
  if (f.heal) o.push(`cura ${pct(f.heal)}% da vida a cada golpe`)
  if (f.steal) o.push(`rouba ${pct(f.steal)}% do dano como vida`)
  if (f.extra) o.push(`${pct(f.extra.p)}% de chance de golpe extra (+${pct(f.extra.m)}%)`)
  if (f.crit) o.push(`+${pct(f.crit.p)}% de chance de crítico (+${pct(f.crit.m - 1)}% de dano)`)
  if (f.dodge) o.push(`+${pct(f.dodge)}% de esquiva`)
  if (f.exec) o.push(`executa abaixo de ${pct(f.exec)}% de vida`)
  if (f.skel) o.push(`esqueletos batem +${pct(f.skel)}% do seu ataque`)
  return o.join(', ')
}

export function ultStats(j) {
  if (!ultAtivo(j)) return { atk: 0, def: 0, agi: 0 }
  const u = ULTS[j.ult.classe]
  return { atk: u.atk, def: u.def, agi: u.agi }
}

export function ultAtaque(j, g, mon) {
  try {
    if (!ultAtivo(j) || !g || g.dano <= 0) return g
    const f = ULTS[j.ult.classe].fx
    if (f.crit && !g.critico && Math.random() < f.crit.p) { g.dano = Math.round(g.dano * f.crit.m); g.critico = true }
    if (f.dmg) g.dano = Math.round(g.dano * f.dmg)
    if (f.extra && Math.random() < f.extra.p) g.dano += Math.round(g.dano * f.extra.m)
    if (f.skel) g.dano += Math.round((j.ataque || 0) * f.skel)
    if (f.exec && mon && mon.hpMax && mon.hp > 0 && mon.hp - g.dano <= mon.hpMax * f.exec) g.dano = Math.max(g.dano, mon.hp)
    const cura = (f.steal ? g.dano * f.steal : 0) + (f.heal ? j.hpMax * f.heal : 0)
    if (cura > 0) j.hp = Math.min(j.hpMax, j.hp + Math.max(1, Math.round(cura)))
  } catch (e) { console.log('[classes] erro ult ataque', e) }
  return g
}

export function ultDefesa(j, g) {
  try {
    if (!ultAtivo(j) || !g || g.dano <= 0) return g
    const f = ULTS[j.ult.classe].fx
    if (f.dodge && !g.esquivou && Math.random() < f.dodge) { g.dano = 0; g.esquivou = true; return g }
    if (f.recv) g.dano = Math.max(1, Math.round(g.dano * f.recv))
  } catch (e) { console.log('[classes] erro ult defesa', e) }
  return g
}

export function linhaUlt(j) {
  const u = ULTS[j.classe]
  if (!u) return ''
  const trava = j.nivel < ULT_NIVEL ? ` 🔒 Nv ${ULT_NIVEL}` : ''
  const ef = [u.atk && `+${u.atk} ATK`, u.def && `+${u.def} DEF`, u.agi && `+${u.agi} AGI`, u.cura && `cura ${u.cura}`].filter(Boolean).join(', ')
  return `\n\n*3.* ${u.emoji} *${u.nome}* ⭐ ULTIMATE${trava}\n   🔵 ${custoUlt(j)} MP | ${ef}\n   ✨ ${descFx(u)}\n   ⏳ 5 min de efeito, recarga de 25 min`
}

export async function usarUlt(j) {
  const u = ULTS[j.classe]
  if (!u) return '⚠️ Sua classe não tem ultimate.'
  if (j.nivel < ULT_NIVEL) return `🔒 O ultimate exige o nível *${ULT_NIVEL}*.`
  const falta = (j.ultimaUlt || 0) + ULT_CD - Date.now()
  if (falta > 0) return `⏳ Seu ultimate recarrega em *${tempo(falta)}*.`
  const custo = custoUlt(j)
  if (j.mp < custo) return `⚠️ Mana insuficiente. Custa *${custo}* e você tem *${j.mp}*.`
  j.mp -= custo
  j.ultimaUlt = Date.now()
  j.ult = { classe: j.classe, ate: Date.now() + ULT_DUR }
  if (u.cura) j.hp = Math.min(j.hpMax, j.hp + u.cura)
  await salvar()
  return `${u.emoji} *${u.nome.toUpperCase()}!* ⭐\n${L}\n` +
    `${u.atk ? `⚔️ +${u.atk} Ataque\n` : ''}${u.def ? `🛡️ +${u.def} Defesa\n` : ''}${u.agi ? `💨 +${u.agi} Agilidade\n` : ''}` +
    `✨ ${descFx(u)}\n${u.cura ? `💖 Curou ${u.cura} (${j.hp}/${j.hpMax})\n` : ''}` +
    `⏳ Dura 5 minutos (vale em !cacar, !dungeon, !torre e masmorras)\n🔵 Mana: ${j.mp}/${j.mpMax}\n` +
    `Funciona junto com as skills 1 e 2.`
}

async function cmdUlt({ id }) {
  const j = buscarJogador(id)
  if (!j) return '⚠️ Você ainda não tem personagem. Crie o seu com: *!criar SeuNome*'
  return usarUlt(j)
}

export function migrar() {
  let n = 0
  for (const j of todosJogadores()) {
    if (!j || j.v3classes) continue
    const a = AJUSTES[j.classe] || {}
    if (a.hp) { j.hpMax += a.hp; j.hp = Math.min(j.hpMax, (j.hp || 0) + a.hp) }
    if (a.mp) { j.mpMax += a.mp; j.mp = Math.min(j.mpMax, (j.mp || 0) + a.mp) }
    for (const k of ['ataque', 'defesa', 'agilidade']) if (a[k]) j[k] = (j[k] || 0) + a[k]
    j.v3classes = 1
    n++
  }
  return n
}

export function instalarClasses(COMANDOS) {
  COMANDOS['!ult'] = cmdUlt
  COMANDOS['!ultimate'] = cmdUlt
  COMANDOS['!skill3'] = cmdUlt
  // o banco só carrega no 1º comando: espera os personagens aparecerem e migra UMA vez
  if (!fs.existsSync(FLAG)) {
    const t = setInterval(() => {
      try {
        if (fs.existsSync(FLAG)) return clearInterval(t)
        if (!todosJogadores().length) return
        const n = migrar()
        fs.writeFileSync(FLAG, JSON.stringify({ feito: new Date().toISOString(), migrados: n }))
        if (n > 0) salvar()
        console.log('[classes] ' + n + ' personagem(ns) receberam o rebalanceamento')
        clearInterval(t)
      } catch (e) { console.log('[classes] migração falhou', e) }
    }, 3000)
    if (t.unref) t.unref()
  }
  console.log('[classes] ultimates carregados')
}
