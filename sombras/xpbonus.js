import { bonusSazonalXp } from './v3_sazonal_cal.js'
import { ehVip } from './sorteio.js'
import { bonusSocial } from './social.js'

export function multXp(j) {
  if (!j) return 1
  let m = bonusSocial(j.id)
  if (ehVip(j)) m += 0.20
  m += bonusSazonalXp() + (globalThis.__arvoreXp || 0) + (globalThis.__eventoXp || 0) + (globalThis.__climaXp || 0)
  return m * (globalThis.__eqXp ? globalThis.__eqXp(j) : 1) // MDS equilibrio
}
