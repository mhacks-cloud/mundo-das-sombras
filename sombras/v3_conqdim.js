// MDS CONQUISTAS DAS DIMENSOES - 32 conquistas com recompensas e titulos. Destravam sozinhas enquanto voce joga.
//  !conqdim [N]       lista (por pagina de 12) · mostra quantas voce ja fez
import { buscarJogador, salvar } from './banco.js'
import { ITENS } from './loja.js'
let dm = null
try { dm = await import('./v3_dimensoes.js') } catch {}

const L = '━━━━━━━━━━━━━━━━━━'
const fmt = (n) => Math.round(Number(n) || 0).toLocaleString('pt-BR')
const clears = (j) => { try { return dm?._t?.ler().jog[j.id]?.clears || {} } catch { return {} } }
const nClears = (j) => Object.values(clears(j)).reduce((s, v) => s + v, 0)
const nDims = (j) => Object.values(clears(j)).filter((v) => v > 0).length
const cartas = (j) => Object.values(j.cartas || {})
const estrelaMax = (j) => Math.max(0, ...cartas(j).map((n) => [1, 3, 6, 10, 15].reduce((s, x) => s + (n >= x ? 1 : 0), 0)))
const armas = (j) => Object.keys({ ...(j.inventario || {}), ...Object.fromEntries(Object.values(j.equip || {}).map((v) => [v, 1])) }).filter((k) => k.startsWith('dim_arma_') && ((j.inventario?.[k] || 0) > 0 || Object.values(j.equip || {}).includes(k)))
const tierMax = (j) => Math.max(0, ...armas(j).map((k) => parseInt(k.split('_').pop()) || 0))
const pecas = (j) => { const c = {}; for (const k of Object.keys(j.inventario || {}).concat(Object.values(j.equip || {}))) { const m = /^dim_set_(\d)_/.exec(k || ''); if (m && ((j.inventario?.[k] || 0) > 0 || Object.values(j.equip || {}).includes(k))) c[m[1]] = (c[m[1]] || new Set()).add(k) } return c }
const setCompleto = (j) => Object.values(pecas(j)).filter((s) => s.size >= 4).length
const totalPecas = (j) => Object.values(pecas(j)).reduce((s, x) => s + x.size, 0)
const gastos = (j) => Object.values(j.talentos || {}).reduce((s, v) => s + v, 0)
const passeNv = (j) => Math.max(j.passeMax || 0, Math.min(50, Math.floor((j.passe?.pts || 0) / 100)))
const ataquesSenhor = (j) => j.dimStats?.senhorAtq || 0
const pesca = (j) => j.ativ?.pesca?.total || 0, mina = (j) => j.ativ?.mineracao?.total || 0

// [id, nome, descricao, teste(j), recompensa ouro, titulo?]
const C = [
  ['c1', 'Primeiro Portal', 'Vença 1 masmorra de dimensão', (j) => nClears(j) >= 1, 20000],
  ['c2', 'Viajante', 'Vença em 3 dimensões diferentes', (j) => nDims(j) >= 3, 60000],
  ['c3', 'Conquistador de Mundos', 'Vença em todas as 6 dimensões', (j) => nDims(j) >= 6, 400000, '🌌 Conquistador de Mundos'],
  ['c4', 'Veterano Dimensional', '50 masmorras vencidas', (j) => nClears(j) >= 50, 150000, '🌀 Veterano Dimensional'],
  ['c5', 'Mestre das Dimensões', '200 masmorras vencidas', (j) => nClears(j) >= 200, 600000, '🌀 Mestre das Dimensões'],
  ['c6', 'Primeiro Sangue', 'Ataque um Senhor Dimensional', (j) => ataquesSenhor(j) >= 1, 15000],
  ['c7', 'Caçador', '25 ataques em Senhores', (j) => ataquesSenhor(j) >= 25, 80000],
  ['c8', 'Exterminador de Senhores', '150 ataques em Senhores', (j) => ataquesSenhor(j) >= 150, 350000, '👑 Exterminador de Senhores'],
  ['c9', 'Colecionador', '10 cartas diferentes', (j) => cartas(j).length >= 10, 40000],
  ['c10', 'Arquivista', '30 cartas diferentes', (j) => cartas(j).length >= 30, 150000],
  ['c11', 'Álbum Completo', 'As 60 cartas', (j) => cartas(j).length >= 60, 800000, '🃏 Mestre do Álbum'],
  ['c12', 'Estrela Brilhante', 'Uma carta ★3', (j) => estrelaMax(j) >= 3, 70000],
  ['c13', 'Carta Suprema', 'Uma carta ★5', (j) => estrelaMax(j) >= 5, 300000, '⭐ Carta Suprema'],
  ['c14', 'Forjador', 'Tenha 1 arma dimensional', (j) => armas(j).length >= 1, 30000],
  ['c15', 'Arsenal', 'Tenha 4 armas dimensionais', (j) => armas(j).length >= 4, 150000],
  ['c16', 'Lenda Armada', 'Arma dimensional tier 9 ou maior', (j) => tierMax(j) >= 9, 300000, '⚔️ Lenda Armada'],
  ['c17', 'A Arma Final', 'Arma dimensional tier 13', (j) => tierMax(j) >= 13, 1000000, '🌑 Portador do Fim'],
  ['c18', 'Meio Set', '2 peças de set dimensional', (j) => Object.values(pecas(j)).some((s) => s.size >= 2), 40000],
  ['c19', 'Set Completo', 'Um set dimensional completo', (j) => setCompleto(j) >= 1, 200000, '🎽 Set Completo'],
  ['c20', 'Colecionador de Sets', '2 sets completos', (j) => setCompleto(j) >= 2, 500000],
  ['c21', 'Primeiro Talento', 'Gaste 1 ponto de talento', (j) => gastos(j) >= 1, 10000],
  ['c22', 'Árvore Madura', 'Gaste 20 pontos de talento', (j) => gastos(j) >= 20, 150000],
  ['c23', 'Especialista', 'Um talento no rank máximo (5)', (j) => Object.values(j.talentos || {}).some((v) => v >= 5), 80000],
  ['c24', 'Passe Nível 10', 'Chegue ao nível 10 do Passe', (j) => passeNv(j) >= 10, 50000],
  ['c25', 'Passe Completo', 'Chegue ao nível 50 do Passe', (j) => passeNv(j) >= 50, 400000, '🎟️ Passe Completo'],
  ['c26', 'Infinita 10', 'Andar 10 da Dimensão Infinita', (j) => (j.infBest || 0) >= 10, 60000],
  ['c27', 'Infinita 30', 'Andar 30', (j) => (j.infBest || 0) >= 30, 200000],
  ['c28', 'Infinita 60', 'Andar 60', (j) => (j.infBest || 0) >= 60, 700000, '♾️ Sem Limites'],
  ['c29', 'Pescador', '50 pescarias', (j) => pesca(j) >= 50, 50000, '🎣 Pescador'],
  ['c30', 'Mineiro', '50 mineradas', (j) => mina(j) >= 50, 50000, '⛏️ Mineiro'],
  ['c31', 'Mestre do Rio', 'Pesca nível 10', (j) => (j.ativ?.pesca?.nv || 1) >= 10, 100000],
  ['c32', 'Mestre da Mina', 'Mineração nível 10', (j) => (j.ativ?.mineracao?.nv || 1) >= 10, 100000],
]
export function verificar(j) {
  j.conqDim ??= {}; const novas = []
  for (const [id, nome, , teste, ouro, tit] of C) {
    if (j.conqDim[id]) continue
    let ok = false; try { ok = !!teste(j) } catch {}
    if (!ok) continue
    j.conqDim[id] = Date.now(); j.ouro = (j.ouro || 0) + ouro
    if (tit) { j.titulosExtra ??= []; if (!j.titulosExtra.includes(tit)) j.titulosExtra.push(tit) }
    if (ITENS.poeira_gashapon) { j.inventario ??= {}; j.inventario.poeira_gashapon = (j.inventario.poeira_gashapon || 0) + 2 }
    novas.push(`🏆 *Conquista:* ${nome} — +${fmt(ouro)} ouro${tit ? ` · título ${tit}` : ''}`)
  }
  return novas
}
function lista(j, pg) {
  const feitas = C.filter((c) => j.conqDim?.[c[0]]).length, POR = 12, pag = Math.max(1, Math.min(Math.ceil(C.length / POR), pg || 1))
  return `🏆 *CONQUISTAS DAS DIMENSÕES* (${feitas}/${C.length})\n${L}\n${C.slice((pag - 1) * POR, pag * POR).map((c) => `${j.conqDim?.[c[0]] ? '✅' : '⬜'} *${c[1]}* — ${c[2]} (${fmt(c[4])}💰${c[5] ? ' + título' : ''})`).join('\n')}\n${L}\nPágina ${pag}/${Math.ceil(C.length / POR)} · *!conqdim ${pag % Math.ceil(C.length / POR) + 1}*`
}
const CMDS = ['!dimensao', '!dim', '!senhor', '!sd', '!cartas', '!setdim', '!talentos', '!passe', '!infinita', '!inf', '!pescar', '!minerar', '!cacar']
function envolver(COMANDOS) {
  for (const nome of CMDS) {
    const orig = COMANDOS[nome]; if (typeof orig !== 'function' || orig.__cd) continue
    COMANDOS[nome] = Object.assign(async (ctx) => {
      let r = await orig(ctx)
      try {
        const j = buscarJogador(ctx.id); if (!j) return r
        j.id ??= ctx.id
        const txt = typeof r === 'string' ? r : (r && typeof r.legenda === 'string' ? r.legenda : '')
        if ((nome === '!senhor' || nome === '!sd') && /Você causou/.test(txt)) { j.dimStats ??= {}; j.dimStats.senhorAtq = (j.dimStats.senhorAtq || 0) + 1 }
        const p = j.passe?.pts ? Math.min(50, Math.floor(j.passe.pts / 100)) : 0; if (p > (j.passeMax || 0)) j.passeMax = p
        const n = verificar(j)
        if (n.length) { await salvar(); const extra = '\n\n' + n.join('\n'); if (typeof r === 'string') r += extra; else if (r && typeof r.legenda === 'string') r = { ...r, legenda: r.legenda + extra } }
      } catch (e) { console.log('[conqdim] erro:', e?.message) }
      return r
    }, { __cd: true })
  }
}
export function instalarConqDim(COMANDOS) {
  for (const n of ['!conqdim', '!conquistasdim']) COMANDOS[n] = async ({ id, args }) => { const j = buscarJogador(id); if (!j) return '⚠️ Você ainda não tem personagem. Crie com *!criar SeuNome*'; j.id ??= id; const n2 = verificar(j); if (n2.length) await salvar(); return lista(j, parseInt(args?.[0])) + (n2.length ? '\n\n' + n2.join('\n') : '') }
  envolver(COMANDOS)
  for (const ms of [1500, 10000, 60000]) setTimeout(() => { try { envolver(COMANDOS) } catch {} }, ms).unref?.()
}
export const _t = { C, verificar, lista }
