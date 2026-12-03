import { CLASSES, CRESCIMENTO, RARIDADES, SLOTS, NOMES, NIVEL_MAX, xpNec } from './dados.js'

const REGEN_PCT = 0.01
const REGEN_MS = 15000

function rnd(n, rng) { return Math.floor(rng() * n) }

export function novoPersonagem(classe, agora = Date.now()) {
  return {
    classe, nivel: 1, xp: 0, hp: CLASSES[classe].hp, regenEm: agora, zona: 0,
    eq: { arma: null, armadura: null, amuleto: null },
    inv: [],
    ultimaCaca: 0, ultimaMasmorra: 0,
    est: { vitorias: 0, derrotas: 0, masmorras: 0, abates: 0, ouroTotal: 0, melhorDrop: null },
  }
}

export function stats(f) {
  const C = CLASSES[f.classe]
  let hpMax = C.hp + (f.nivel - 1) * CRESCIMENTO.hp
  let atk = C.atk + (f.nivel - 1) * CRESCIMENTO.atk
  let def = C.def + (f.nivel - 1) * CRESCIMENTO.def
  let crit = C.crit
  for (const it of Object.values(f.eq)) {
    if (!it) continue
    hpMax += it.hp || 0
    atk += it.atk || 0
    def += it.def || 0
    crit += it.crit || 0
  }
  return { hpMax, atk, def, crit: Math.min(0.75, crit) }
}

export function aplicarRegen(f, agora = Date.now()) {
  const S = stats(f)
  if (f.hp >= S.hpMax) { f.hp = S.hpMax; f.regenEm = agora; return S }
  const base = f.regenEm || agora
  const ticks = Math.floor((agora - base) / REGEN_MS)
  if (ticks > 0) {
    const por = Math.max(1, Math.round(S.hpMax * REGEN_PCT))
    f.hp = Math.min(S.hpMax, f.hp + por * ticks)
    f.regenEm = base + ticks * REGEN_MS
  }
  return S
}

export function lutar(S, hp, classe, mon, rng = Math.random) {
  const C = CLASSES[classe]
  const hpMax = S.hpMax
  let hpM = mon.hp
  let turno = 0
  let crits = 0
  let habs = 0
  let esquivas = 0
  while (hp > 0 && hpM > 0 && turno < 40) {
    turno++
    const habil = turno % C.hab.cd === 0
    const crit = rng() < S.crit
    let hm = habil ? C.hab.mult : 1
    if (habil && C.hab.chance !== undefined && rng() >= C.hab.chance) hm = C.hab.falha ?? 0.5
    const mult = hm * (crit ? 2 : 1)
    const defEf = Math.floor((mon.def * (1 - (C.penetra || 0))) / 2)
    const d = Math.max(1, Math.round(S.atk * mult * (0.9 + rng() * 0.2)) - defEf)
    hpM -= d
    if (habil) habs++
    if (crit) crits++
    if (C.vampiro) hp = Math.min(hpMax, hp + Math.round(d * C.vampiro))
    if (habil && C.hab.cura) hp = Math.min(hpMax, hp + Math.round(hpMax * C.hab.cura))
    if (hpM <= 0) break
    if (C.esquiva && rng() < C.esquiva) {
      esquivas++
    } else {
      let dm = Math.max(1, Math.round(mon.atk * (0.9 + rng() * 0.2)) - Math.floor(S.def / 2))
      dm = Math.max(1, Math.round(dm * (1 - (C.reducao || 0))))
      hp -= dm
    }
    if (C.regen && hp > 0) hp = Math.min(hpMax, hp + Math.round(hpMax * C.regen))
  }
  return { vitoria: hpM <= 0, morreu: hp <= 0, turnos: turno, crits, habs, esquivas, hp: Math.max(0, hp) }
}

export function darXp(f, xp) {
  if (f.nivel >= NIVEL_MAX) return 0
  f.xp += xp
  let subiu = 0
  while (f.nivel < NIVEL_MAX && f.xp >= xpNec(f.nivel)) {
    f.xp -= xpNec(f.nivel)
    f.nivel++
    subiu++
  }
  if (subiu) f.hp = stats(f).hpMax
  return subiu
}

export function recompensa(f, zona, mon, mult = 1, rng = Math.random) {
  const fator = Math.max(0.25, 1 - (f.nivel - zona.nivelMin) * 0.06)
  return {
    xp: Math.max(1, Math.round(mon.xp * fator * mult)),
    ouro: Math.max(1, Math.round(mon.ouro * mult * (1 + (CLASSES[f.classe].ouroBonus || 0)) * (0.85 + rng() * 0.3))),
  }
}

export function sortearRaridade(rng = Math.random, bonus = 0) {
  const pesos = RARIDADES.map((r, i) => r.peso * (1 + bonus * i))
  let t = pesos.reduce((a, b) => a + b, 0) * rng()
  for (let i = 0; i < pesos.length; i++) {
    t -= pesos[i]
    if (t < 0) return i
  }
  return 0
}

export function gerarItem(tier, rng = Math.random, bonus = 0) {
  const slot = SLOTS[rnd(SLOTS.length, rng)]
  const rar = sortearRaridade(rng, bonus)
  const t = Math.min(tier, NOMES[slot].length)
  const k = t * RARIDADES[rar].mult
  const it = { slot, rar, tier: t, nome: NOMES[slot][t - 1] }
  if (slot === 'arma') {
    it.atk = Math.round(5 * k)
  } else if (slot === 'armadura') {
    it.def = Math.round(2.5 * k)
    it.hp = Math.round(10 * k)
  } else {
    it.crit = Math.round(0.012 * k * 1000) / 1000
    it.atk = Math.round(2 * k)
  }
  return it
}
