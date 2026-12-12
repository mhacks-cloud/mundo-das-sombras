// MDS TUDO - evita flood no grupo:  !pet treinar tudo   |   !montaria alimentar tudo [nome da montaria]
// Repete o comando normal (mesmo custo e mesmas regras) ate acabar o ouro, bater o nivel maximo ou o limite do seu nivel,
// e responde com UMA mensagem so. Dica: !pet treinar tudo 5  treina no maximo 5 niveis.
import { buscarJogador } from './banco.js'

const MAX_VOLTAS = 100
const fmt = (n) => Number(n || 0).toLocaleString('pt-BR')
const semAcento = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()
const primeiraLinha = (r) => String(typeof r === 'object' ? (r?.legenda || '') : (r || '')).split('\n').find((x) => x.trim()) || ''

// soma dos niveis que o comando pode subir (pet ativo / montarias) - se nao subir mais, para
const nivelPet = (j) => j.pet?.nivel || 0
const nivelMont = (j) => Object.values(j.v2?.mont?.lista || {}).reduce((s, m) => s + (m?.nivel || 0), 0)

async function repetir({ ctx, orig, sub, extra, medir, limite }) {
  const j = buscarJogador(ctx.id)
  if (!j) return orig(ctx)
  const ouro0 = j.ouro || 0, n0 = medir(j)
  let ultima = '', voltas = 0
  while (voltas < Math.min(limite, MAX_VOLTAS)) {
    const antes = medir(j)
    ultima = await orig({ ...ctx, args: [sub, ...extra] })
    if (medir(j) <= antes) break          // nao subiu: acabou o ouro, nivel maximo ou limite do nivel
    voltas += 1
  }
  return { voltas, ultima, gasto: ouro0 - (j.ouro || 0), subiu: medir(j) - n0, j }
}

function envolver(COMANDOS) {
  // ---- PET ----
  for (const nome of ['!pet', '!pets']) {
    const orig = COMANDOS[nome]; if (typeof orig !== 'function' || orig.__tudo) continue
    COMANDOS[nome] = Object.assign(async (ctx) => {
      const a = (ctx.args || []).map((x) => semAcento(x))
      if (a[0] !== 'treinar' || a[1] !== 'tudo') return orig(ctx)
      const lim = Number(a[2]) > 0 ? Number(a[2]) : MAX_VOLTAS
      const j0 = buscarJogador(ctx.id)
      if (!j0) return orig(ctx)
      if (!j0.pet) return '⚠️ Você não tem pet. Veja a lista com *!pet*'
      const de = nivelPet(j0)
      const r = await repetir({ ctx, orig, sub: 'treinar', extra: [], medir: nivelPet, limite: lim })
      if (typeof r === 'string' || !r.voltas) return primeiraLinha(r?.ultima) || '⚠️ Não deu para treinar agora.'
      const para = /máximo/i.test(r.ultima) ? '👑 nível máximo' : /Treinar custa/i.test(r.ultima) ? '💰 ouro acabou' : r.voltas >= lim ? '🎯 limite pedido' : 'parou'
      return `🐾 *PET TREINADO!*\n━━━━━━━━━━━━━━━━━━\n⭐ Nível ${de} → *${r.j.pet.nivel}* (+${r.voltas})\n💰 Gasto: ${fmt(r.gasto)} ouro (restam ${fmt(r.j.ouro)})\n${para}`
    }, { __tudo: true })
  }
  // ---- MONTARIA ----
  for (const nome of ['!montaria', '!montarias', '!estabulo']) {
    const orig = COMANDOS[nome]; if (typeof orig !== 'function' || orig.__tudo) continue
    COMANDOS[nome] = Object.assign(async (ctx) => {
      const a = (ctx.args || [])
      if (semAcento(a[0]) !== 'alimentar' || semAcento(a[1]) !== 'tudo') return orig(ctx)
      const j0 = buscarJogador(ctx.id)
      if (!j0) return orig(ctx)
      let resto = a.slice(2), lim = MAX_VOLTAS
      if (resto.length && /^\d+$/.test(resto[resto.length - 1])) { lim = Math.max(1, Number(resto.pop())); }
      const de = nivelMont(j0)
      const r = await repetir({ ctx, orig, sub: 'alimentar', extra: resto, medir: nivelMont, limite: lim })
      if (typeof r === 'string' || !r.voltas) return primeiraLinha(r?.ultima) || '⚠️ Não deu para alimentar agora.'
      const para = /máximo/i.test(r.ultima) ? '🏆 nível máximo' : /passar do seu nível/i.test(r.ultima) ? '⚠️ limite do seu nível' : /Ração/i.test(r.ultima) ? '💰 ouro acabou' : r.voltas >= lim ? '🎯 limite pedido' : 'parou'
      const m = r.j.v2?.mont, k = m?.ativa || Object.keys(m?.lista || {})[0]
      const alvo = resto.length ? resto.join(' ') : (k || 'sua montaria')
      return `🍖 *MONTARIA ALIMENTADA!*\n━━━━━━━━━━━━━━━━━━\n🐎 ${alvo}: +${r.subiu} nível(is) (${r.voltas}x)\n💰 Gasto: ${fmt(r.gasto)} ouro (restam ${fmt(r.j.ouro)})\n${para}\nVeja o resultado em *!montaria*`
    }, { __tudo: true })
  }
}
export function instalarTudo(COMANDOS) {
  envolver(COMANDOS)
  // se algum comando (ex.: !montaria) for registrado depois deste modulo, envolve de novo logo em seguida
  for (const ms of [1500, 10000, 60000]) setTimeout(() => { try { envolver(COMANDOS) } catch {} }, ms).unref?.()
}
export const _t = { repetir }
