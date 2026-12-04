// MODIFICADORES DIARIOS DE DUNGEON (muda a meia-noite de Brasilia)
const NIVEL_MIN = 15

const MODS = [
  { emoji: '🔥', nome: 'Fúria', atk: 1.3, recompensa: 1.5 },
  { emoji: '🛡️', nome: 'Blindados', def: 1.4, recompensa: 1.4 },
  { emoji: '💨', nome: 'Velozes', agi: 1.5, recompensa: 1.3 },
  { emoji: '🩸', nome: 'Colosso', hp: 1.5, recompensa: 1.4 }
]

export function modDoDia() {
  const dia = Math.floor((Date.now() - 3 * 3600000) / 86400000)
  return MODS[dia % MODS.length]
}

function escala(mon, mod) {
  return {
    ...mon,
    hp: Math.round(mon.hp * (mod.hp || 1)),
    atk: Math.round(mon.atk * (mod.atk || 1)),
    def: Math.round(mon.def * (mod.def || 1)),
    agi: Math.round(mon.agi * (mod.agi || 1))
  }
}

export function comModificador(d) {
  if (!d || d.nivel < NIVEL_MIN) return d
  const mod = modDoDia()
  return {
    ...d,
    nome: d.nome + ' [' + mod.emoji + ' ' + mod.nome + ']',
    xp: Math.round(d.xp * mod.recompensa),
    ouro: Math.round(d.ouro * mod.recompensa),
    salas: d.salas.map((s) => escala(s, mod)),
    chefe: escala(d.chefe, mod),
    modificador: mod
  }
}
