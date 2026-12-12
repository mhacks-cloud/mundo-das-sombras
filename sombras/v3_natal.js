// MDS NATAL 2026 (roda por cima do "Natal das Sombras" que ja existe: bonus de XP, !presente e loja)
//  🎁 CALENDARIO DO ADVENTO  !advento          uma porta por dia (1 a 25 de dezembro); portas atrasadas podem ser abertas depois
//  🎄 ARVORE DE NATAL        !arvore / !enfeitar   o servidor inteiro decora; cada nivel da arvore da +XP para todos; Noite de Natal premia quem ajudou
//  👹 KRAMPUS                !krampus / !krampus atacar   o Anti-Natal: chefe mundial de 20/12 18h ate 26/12 (ou ate cair)
// Estado em dados/natal.json. Avisos no grupo Chefes (ou principal).
import fs from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buscarJogador, todosJogadores, salvar } from './banco.js'
import { ITENS } from './loja.js'
import { ehAdmin } from './admin.js'
import { subirNiveis } from './dungeon.js'
import { xpParaProximoNivel } from './config.js'
import { bonusSkill } from './skills.js'

let cal = null
try { cal = await import('./v3_sazonal_cal.js') } catch {}
let runas = null
try { runas = await import('./v3_runas.js') } catch {}

const AQUI = dirname(fileURLToPath(import.meta.url)), DADOS = join(AQUI, '..', 'dados')
const ARQ = join(DADOS, 'natal.json'), ARQ_GRUPOS = join(DADOS, 'grupos.json')
const L = '━━━━━━━━━━━━━━━━━━'
ITENS.poeira_gashapon ??= { nome: 'Poeira de Gashapon', emoji: '🌟', tipo: 'material', preco: 0, nivel: 1 }
ITENS.ficha_gashapon ??= { nome: 'Ficha de Gashapon', emoji: '🎟️', tipo: 'material', preco: 0, nivel: 1 }
const fmt = (n) => Math.round(Number(n) || 0).toLocaleString('pt-BR')
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1))
const br = () => new Date(Date.now() - 3 * 3600000)
const hoje = () => { const b = br(); return { y: b.getUTCFullYear(), m: b.getUTCMonth() + 1, d: b.getUTCDate(), h: b.getUTCHours(), min: b.getUTCMinutes() } }
const tempo = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)), d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60); return d ? `${d}d ${h}h` : h ? `${h}h ${m}min` : m ? `${m}min` : `${s}s` }
const barra = (a, m, t = 12) => { const n = Math.max(0, Math.min(t, Math.round((a / (m || 1)) * t))); return '█'.repeat(n) + '░'.repeat(t - n) }
const medalha = (i) => ['🥇', '🥈', '🥉'][i] || `${i + 1}º`
const nomeItem = (k) => (ITENS[k] ? `${ITENS[k].emoji || ''} ${ITENS[k].nome}` : k)
const nomeDe = (id) => buscarJogador(id)?.nome || '???'
const natalAtivo = () => { try { return cal?.temporadaAtiva?.()?.chave === 'natal' } catch { return false } }
// momento do natal (em horario de Brasilia) como numero comparavel
const ano = () => hoje().y
const inst = (y, m, d, h = 0) => Date.UTC(y, m - 1, d, h) + 3 * 3600000   // instante real de uma data BR

// ---------- estado ----------
let N = null
const ler = () => { if (N) return N; try { N = JSON.parse(fs.readFileSync(ARQ, 'utf8')) } catch { N = {} } N.arvore ??= { pts: 0, nivel: 0, contrib: {}, ano: null }; N.kr ??= { ano: null, ativo: false }; N.noite ??= {}; N.av ??= {}; return N }
const gravar = () => { try { fs.mkdirSync(DADOS, { recursive: true }); fs.writeFileSync(ARQ + '.tmp', JSON.stringify(N, null, 1)); fs.renameSync(ARQ + '.tmp', ARQ) } catch (e) { console.log('[natal] gravar:', e?.message) } }
const grupoAlvo = () => { try { const g = JSON.parse(fs.readFileSync(ARQ_GRUPOS, 'utf8')); return g.chefes || g.principal || null } catch { return null } }
async function enviar(sock, texto) { const g = grupoAlvo(); if (!g || !sock) return false; try { await sock.sendMessage(g, { text: texto }); return true } catch (e) { console.log('[natal] envio:', e?.message); return false } }
const Sz = (j) => (j.sazonal ??= { moedas: {}, presente: {}, caca: {}, titulos: [] })
const darMoedas = (j, q) => { const s = Sz(j); s.moedas.natal = (s.moedas.natal || 0) + q; return q }
function darItem(j, k, q) { if (!ITENS[k]) return null; j.inventario ??= {}; j.inventario[k] = (j.inventario[k] || 0) + q; return `${nomeItem(k)} x${q}` }
function darRunaNivel(j, tier) { if (!runas?.darRuna) return null; const ts = Object.keys(runas.TIPOS); return runas.darRuna(j, ts[Math.floor(Math.random() * ts.length)], tier) }
function darTitulo(j, t) { j.titulosExtra ??= []; if (!j.titulosExtra.includes(t)) j.titulosExtra.push(t) }

// ---------- itens exclusivos do Krampus ----------
const KR_ITENS = { elmo: ['Chifres do Krampus', '😈', 350], colar: ['Corrente do Krampus', '⛓️', 260], botas: ['Cascos do Krampus', '🐐', 2800], anel: ['Anel de Carvão Maldito', '🪨', 120] }
for (const [slot, [nome, emoji, bonus]] of Object.entries(KR_ITENS)) { const k = `krampus_${slot}`; ITENS[k] ??= { nome, emoji, tipo: slot, bonus, preco: 0, nivel: 60, exclusivo: true } }

// =====================================================================
// 🎁 ADVENTO
// =====================================================================
const ESPECIAIS = { // dia -> funcao que da algo a mais (retorna texto)
  5: (j) => darItem(j, 'poeira_gashapon', 5), 10: (j) => darItem(j, 'poeira_gashapon', 10),
  12: (j) => darRunaNivel(j, 1), 15: (j) => darItem(j, 'poeira_gashapon', 15), 18: (j) => darRunaNivel(j, 2),
  20: (j) => darItem(j, 'ficha_gashapon', 1),
  24: (j) => [darItem(j, 'ficha_gashapon', 2), darItem(j, 'poeira_gashapon', 20), darRunaNivel(j, 3)].filter(Boolean).join(' · '),
  25: (j) => { darTitulo(j, `🎅 Natal ${ano()}`); return [darItem(j, 'ficha_gashapon', 3), darItem(j, 'poeira_gashapon', 30), darRunaNivel(j, Math.random() < 0.3 ? 4 : 3), `título 🎅 Natal ${ano()} (!titulo)`].filter(Boolean).join(' · ') },
}
function avDoJogador(j) { j.advento ??= {}; if (j.advento.ano !== ano()) j.advento = { ano: ano(), abertas: [] }; return j.advento }
function gradeAdvento(av, ate) {
  const L5 = []
  for (let r = 0; r < 5; r++) { let l = ''; for (let c = 1; c <= 5; c++) { const d = r * 5 + c; l += av.abertas.includes(d) ? '✅' : d <= ate ? '🎁' : '🔒'; l += ' ' } L5.push(l.trim()) }
  return L5.join('\n')
}
async function cmdAdvento({ id, args }) {
  const j = buscarJogador(id); if (!j) return '⚠️ Você ainda não tem personagem. Crie com *!criar SeuNome*'
  const h = hoje()
  if (h.m !== 12 && !(h.m === 1 && h.d <= 6)) return '🎄 O Calendário do Advento acontece em dezembro. Volte em 1º de dezembro!'
  const ate = h.m === 12 ? Math.min(25, h.d) : 25
  const av = avDoJogador(j)
  const pedido = args?.[0] ? Number(args[0]) : null
  const livres = []; for (let d = 1; d <= ate; d++) if (!av.abertas.includes(d)) livres.push(d)
  if (pedido == null && String(args?.[0] || '').toLowerCase() !== 'abrir') {
    return `🎄 *CALENDÁRIO DO ADVENTO ${ano()}*\n${L}\n${gradeAdvento(av, ate)}\n${L}\n✅ aberta · 🎁 disponível · 🔒 ainda não chegou\n📬 Portas disponíveis: *${livres.length}*\n${livres.length ? '▶️ *!advento abrir* abre a mais antiga (ou *!advento 12* para uma específica)' : '✨ Volte amanhã para a próxima porta!'}\n🎁 Dia 24 e 25 têm prêmios especiais!`
  }
  const d = pedido && Number.isInteger(pedido) ? pedido : livres[0]
  if (!d || d < 1 || d > 25) return '⚠️ Porta inválida (1 a 25).'
  if (d > ate) return `🔒 A porta *${d}* ainda não chegou (hoje é dia ${ate}).`
  if (av.abertas.includes(d)) return `✅ Você já abriu a porta *${d}*.`
  av.abertas.push(d)
  const nv = j.nivel || 1, esc = 1 + d / 12
  const ouro = Math.round((900 + nv * 45) * esc), xp = Math.round(xpParaProximoNivel(Math.min(nv, 199)) * 0.012 * esc), moedas = 2 + Math.floor(d / 6)
  j.ouro = (j.ouro || 0) + ouro; j.xp = (j.xp || 0) + xp; darMoedas(j, moedas)
  const lin = [`💰 +${fmt(ouro)} ouro`, `✨ +${fmt(xp)} XP`, `🎄 +${moedas} Moedas de Natal`]
  const esp = ESPECIAIS[d]?.(j); if (esp) lin.push(`🎁 ${esp}`)
  if (subirNiveis(j) > 0) lin.push(`🌟 Nível ${j.nivel}!`)
  await salvar()
  const faltam = livres.filter((x) => x !== d).length
  return `🎁 *PORTA ${d} DO ADVENTO!*\n${L}\n${lin.join('\n')}\n${L}\n${gradeAdvento(av, ate)}${faltam ? `\n📬 Ainda tem *${faltam}* porta(s) para abrir: *!advento abrir*` : ''}`
}

// =====================================================================
// 🎄 ARVORE DE NATAL
// =====================================================================
const NIVEIS_ARVORE = [60, 180, 400, 800, 1400, 2300, 3600, 5500, 8500, 12000]   // pontos para o nivel 1..10
const XP_POR_NIVEL = 0.01                                                    // +1% de XP por nivel (max +10%), para todos
const ENFEITES = { bola: { nome: 'Bola Vermelha', e: '🔴', pts: 1, custo: { ouro: 2000 } }, fita: { nome: 'Fita Dourada', e: '🎀', pts: 3, custo: { item: ['gema_rubi', 1] } }, pisca: { nome: 'Pisca-pisca', e: '💡', pts: 4, custo: { item: ['cristal_gelo', 1] } }, anjo: { nome: 'Anjinho', e: '👼', pts: 6, custo: { item: ['pedra_bruta', 5] } }, estrela: { nome: 'Estrela do Topo', e: '⭐', pts: 12, custo: { item: ['poeira_gashapon', 5] } } }
function nivelArvore(pts) { let n = 0; for (let i = 0; i < NIVEIS_ARVORE.length; i++) if (pts >= NIVEIS_ARVORE[i]) n = i + 1; return n }
function aplicarBuffArvore() { const A = ler().arvore; globalThis.__arvoreXp = natalAtivo() && A.ano === ano() ? A.nivel * XP_POR_NIVEL : 0 }
function arvAno() { const A = ler().arvore; if (A.ano !== ano()) { A.ano = ano(); A.pts = 0; A.nivel = 0; A.contrib = {} } return A }
const desenhoArvore = (n) => ['🌲', '🌲', '🎄', '🎄✨', '🎄🎁', '🎄🎁✨', '🎄🎁⭐', '🎄🎁⭐✨', '🎅🎄🎁⭐', '🎅🎄🎁⭐✨', '🎅🎄🎁⭐✨🔔'][n]
async function cmdArvore({ id, args }) {
  const j = buscarJogador(id); if (!j) return '⚠️ Você ainda não tem personagem. Crie com *!criar SeuNome*'
  if (!natalAtivo()) return '🎄 A Árvore de Natal só aparece durante o Natal das Sombras.'
  const A = arvAno(), a = String(args?.[0] || '').toLowerCase()
  const prox = NIVEIS_ARVORE[A.nivel] || null
  if (a && ENFEITES[a]) {
    const E = ENFEITES[a], qtd = Math.max(1, Math.min(50, Number(args[1]) || 1))
    if (E.custo.ouro) { if ((j.ouro || 0) < E.custo.ouro * qtd) return `⚠️ Faltam ${fmt(E.custo.ouro * qtd - (j.ouro || 0))} de ouro (${fmt(E.custo.ouro)} cada).` }
    else { const [k, q] = E.custo.item; if (!ITENS[k] || (j.inventario?.[k] || 0) < q * qtd) return `⚠️ Você precisa de ${q * qtd}x ${nomeItem(k)} (tem ${j.inventario?.[k] || 0}).` }
    if (E.custo.ouro) j.ouro -= E.custo.ouro * qtd; else { const [k, q] = E.custo.item; j.inventario[k] -= q * qtd; if (j.inventario[k] <= 0) delete j.inventario[k] }
    const pts = E.pts * qtd; A.pts += pts; A.contrib[id] = { nome: j.nome, pts: (A.contrib[id]?.pts || 0) + pts }
    const antes = A.nivel; A.nivel = nivelArvore(A.pts); aplicarBuffArvore()
    darMoedas(j, Math.max(1, Math.floor(qtd / 2)))
    await salvar(); gravar()
    const subiu = A.nivel > antes
    if (subiu && globalThis.__natalSock) enviar(globalThis.__natalSock, `🎄✨ *A ÁRVORE DE NATAL SUBIU PARA O NÍVEL ${A.nivel}!*\n${desenhoArvore(A.nivel)}\nTodo o servidor ganhou *+${A.nivel}% de XP*! Graças a ${j.nome} e a todos que enfeitaram.\nEnfeite também: *!arvore*`)
    return `${E.e} *${qtd}x ${E.nome}* na árvore! (+${pts} pontos)\n🎄 Árvore: nível *${A.nivel}* · ${fmt(A.pts)} pts${subiu ? '\n🎉 *A árvore subiu de nível!* +' + A.nivel + '% de XP para todos' : ''}\n🎄 +${Math.max(1, Math.floor(qtd / 2))} Moeda(s) de Natal`
  }
  const top = Object.values(A.contrib).sort((x, y) => y.pts - x.pts).slice(0, 5)
  const noite = inst(ano(), 12, 24, 20)
  return `🎄 *ÁRVORE DE NATAL DAS SOMBRAS*\n${desenhoArvore(A.nivel)}\n${L}\nNível *${A.nivel}/10* · *+${A.nivel}% de XP* para todos\n${prox ? `[${barra(A.pts - (NIVEIS_ARVORE[A.nivel - 1] || 0), prox - (NIVEIS_ARVORE[A.nivel - 1] || 0))}] ${fmt(A.pts)}/${fmt(prox)} pts` : '✨ Nível máximo!'}\n${L}\n*Enfeitar:* *!arvore ENFEITE [qtd]*\n${Object.entries(ENFEITES).map(([k, E]) => `${E.e} *${k}* (${E.pts} pt${E.pts > 1 ? 's' : ''}): ${E.custo.ouro ? fmt(E.custo.ouro) + ' ouro' : `${E.custo.item[1]}x ${nomeItem(E.custo.item[0])}`}`).join('\n')}\n${L}\n🏆 *Maiores enfeitadores*\n${top.map((c, i) => `${medalha(i)} ${c.nome} — ${fmt(c.pts)} pts`).join('\n') || '_ninguém ainda_'}\n${L}\n🌟 *Noite de Natal* (24/12 às 20h): quem enfeitou ganha prêmios${Date.now() < noite ? ` (faltam ${tempo(noite - Date.now())})` : ''}`
}
async function noiteDeNatal(sock) {
  const e = ler(), A = arvAno()
  if (e.noite[ano()]) return
  const h = hoje(); if (!(h.m === 12 && ((h.d === 24 && h.h >= 20) || h.d > 24))) return
  e.noite[ano()] = true; gravar()
  const lista = Object.entries(A.contrib).sort((x, y) => y[1].pts - x[1].pts)
  const nv = A.nivel
  const linhas = []
  for (let i = 0; i < lista.length; i++) {
    const [id, c] = lista[i], j = buscarJogador(id); if (!j) continue
    const ouro = Math.round((3000 + (j.nivel || 1) * 80) * (0.6 + nv * 0.15)), poeira = 2 + nv
    j.ouro = (j.ouro || 0) + ouro; darItem(j, 'poeira_gashapon', poeira); darMoedas(j, 5 + nv)
    if (i < 3) { darItem(j, 'ficha_gashapon', 3 - i); darRunaNivel(j, 4 - i) }
    if (i < 10) darTitulo(j, `🎄 Enfeitador Top ${i + 1} (${ano()})`)
    if (i < 3) linhas.push(`${medalha(i)} ${c.nome} — ${fmt(c.pts)} pts · 🎟️ x${3 - i} + runa`)
  }
  await salvar()
  await enviar(sock, `🎅🎄 *NOITE DE NATAL!* 🎄🎅\n${L}\nAs luzes da árvore acenderam (nível *${nv}*) e o Papai Noel passou pelo servidor!\n${lista.length ? `🎁 *${lista.length}* enfeitador(es) receberam presentes (ouro, poeira e moedas).\n${L}\n🏆 *Top enfeitadores*\n${linhas.join('\n')}\n🏷️ O top 10 ganhou um título: *!titulo*` : '😔 Ninguém enfeitou a árvore este ano...'}\n${L}\n🎅 Feliz Natal, aventureiros das Sombras!`)
}

// =====================================================================
// 👹 KRAMPUS
// =====================================================================
const KR = { nivelMin: 40, espera: 15 * 60000, vidaMin: 0.25, inicio: [12, 20, 18], fim: [12, 26, 23], ataquesEsperados: 14, fator: 0.75, vidaMinima: 800000, defFuria: 0.15 }
const KR_MIMOS = ['😈 Krampus ri e joga carvão em você!', '⛓️ Krampus balança as correntes!', '🔥 Krampus ruge: "Ninguém terá Natal!"', '🐐 Krampus investe com os chifres!']
function danoDe(j) { const eu = bonusSkill(j, { atk: j.ataque, def: j.defesa, agi: j.agilidade }); return Math.max(5, Math.round((eu.atk * 5 + (j.nivel || 1) * 2) * (0.85 + Math.random() * 0.3))) }
function krAtivoJanela() { const a = ano(), t = Date.now(); return t >= inst(a, ...KR.inicio) && t <= inst(a, KR.fim[0], KR.fim[1], KR.fim[2] + 1) }
function krGarantir(sock) {
  const e = ler(), K = e.kr
  if (K.ano === ano() && (K.ativo || K.fim)) return K
  if (!krAtivoJanela()) return K
  const jogs = todosJogadores().filter((j) => j && !j.banido && (j.nivel || 1) >= KR.nivelMin)
  let tot = 0; for (const j of jogs) tot += danoDe(j) * KR.ataquesEsperados
  const vida = Math.max(KR.vidaMinima, Math.round(tot * KR.fator))
  e.kr = { ano: ano(), ativo: true, vida, vidaMax: vida, dano: {}, ult: {}, nome: 'Krampus, o Anti-Natal', ini: Date.now() }
  gravar()
  if (sock) enviar(sock, `👹🎄 *KRAMPUS APARECEU!* 🎄👹\n${L}\nO Anti-Natal desceu das montanhas para roubar a festa!\n❤️ Vida: *${fmt(vida)}* (cresce com o poder do servidor)\n⚔️ Nível mínimo ${KR.nivelMin} · ataque a cada ${KR.espera / 60000} min\n🎁 Todos que baterem ganham prêmios; o MVP leva itens exclusivos!\n${L}\n▶️ *!krampus atacar* · 📊 *!krampus*\nCHEFE MUNDIAL APARECEU! Derrotem-no até 26/12!`)
  return e.kr
}
async function cmdKrampus({ id, args }) {
  const a = String(args?.[0] || '').toLowerCase(), e = ler()
  if (a === 'spawn' || a === 'cancelar') {
    if (!ehAdmin(id)) return '⛔ Só administradores.'
    if (a === 'cancelar') { e.kr = { ano: ano(), ativo: false, fim: 'cancelado' }; gravar(); return '🚫 Krampus cancelado.' }
    e.kr = { ano: null, ativo: false }; const forcado = true; e.kr.ano = ano()
    const jogs = todosJogadores().filter((j) => j && !j.banido && (j.nivel || 1) >= KR.nivelMin); let tot = 0; for (const j of jogs) tot += danoDe(j) * KR.ataquesEsperados
    const vida = Math.max(KR.vidaMinima, Math.round(tot * KR.fator)); e.kr = { ano: ano(), ativo: true, vida, vidaMax: vida, dano: {}, ult: {}, nome: 'Krampus, o Anti-Natal', ini: Date.now(), forcado }
    gravar(); if (globalThis.__natalSock) enviar(globalThis.__natalSock, `👹🎄 *KRAMPUS APARECEU!* (convocado pelo admin)\n❤️ ${fmt(vida)} · *!krampus atacar*`)
    return `👹 Krampus invocado com ${fmt(vida)} de vida.`
  }
  const j = buscarJogador(id); if (!j) return '⚠️ Você ainda não tem personagem. Crie com *!criar SeuNome*'
  const K = krGarantir(globalThis.__natalSock)
  if (!K.ativo) {
    if (K.fim === 'derrotado') return `🎅 O Krampus foi *derrotado* este ano. Feliz Natal!\n🏆 *!krampus ranking*`
    const ini = inst(ano(), ...KR.inicio)
    return Date.now() < ini ? `👹 O *Krampus* chega em *${tempo(ini - Date.now())}* (20/12 às 18h). Prepare-se!` : '👹 O Krampus já foi embora. Até o próximo Natal!'
  }
  const rk = Object.entries(K.dano).sort((x, y) => y[1] - x[1])
  if (a === 'ranking' || a === 'top') return `🏆 *RANKING — KRAMPUS*\n${L}\n${rk.slice(0, 10).map(([i, d], n) => `${medalha(n)} ${nomeDe(i)} — ${fmt(d)}`).join('\n') || '_ninguém bateu ainda_'}`
  if (a !== 'atacar' && a !== 'bater' && a !== 'a') {
    const fim = inst(ano(), KR.fim[0], KR.fim[1], KR.fim[2] + 1)
    const pct = K.vida / K.vidaMax, furia = pct < 0.5
    return `👹 *${K.nome.toUpperCase()}* ${furia ? '🔥 (ENFURECIDO)' : ''}\n${L}\n❤️ [${barra(K.vida, K.vidaMax)}] ${Math.ceil(pct * 100)}%\n${fmt(K.vida)} / ${fmt(K.vidaMax)}\n${furia ? '🛡️ Enfurecido: defende 15% do dano\n' : ''}⏳ Foge em *${tempo(fim - Date.now())}*\n${L}\n🏆 Top 3: ${rk.slice(0, 3).map(([i, d], n) => `${medalha(n)} ${nomeDe(i)} (${fmt(d)})`).join(' · ') || '—'}\n👤 Seu dano: ${fmt(K.dano[id] || 0)}\n▶️ *!krampus atacar* · 🏆 *!krampus ranking*`
  }
  if ((j.nivel || 1) < KR.nivelMin) return `🔒 Nível mínimo *${KR.nivelMin}* para enfrentar o Krampus.`
  if ((j.hp || 0) < (j.hpMax || 1) * KR.vidaMin) return `🩸 Vida abaixo de ${KR.vidaMin * 100}%. Use *!descansar* ou uma poção.`
  const falta = (K.ult[id] || 0) + KR.espera - Date.now()
  if (falta > 0) return `⏳ Espere *${tempo(falta)}* para atacar de novo.`
  K.ult[id] = Date.now()
  let dano = danoDe(j); const furia = K.vida / K.vidaMax < 0.5
  if (furia) dano = Math.round(dano * (1 - KR.defFuria))
  const crit = Math.random() < 0.12; if (crit) dano = Math.round(dano * 1.6)
  dano = Math.min(dano, K.vida); K.vida -= dano; K.dano[id] = (K.dano[id] || 0) + dano
  const recuo = Math.round((j.hpMax || 100) * (0.04 + Math.random() * 0.05)); j.hp = Math.max(1, (j.hp || 0) - recuo)
  const xp = Math.round(xpParaProximoNivel(Math.min(j.nivel || 1, 199)) * 0.004); j.xp = (j.xp || 0) + xp; subirNiveis(j)
  darMoedas(j, 1)
  await salvar(); gravar()
  let msg = `👹 *KRAMPUS*\n${L}\n${KR_MIMOS[rnd(0, KR_MIMOS.length - 1)]}\n⚔️ Você causou *${fmt(dano)}*${crit ? ' 💥 CRÍTICO!' : ''}\n🩸 Contra-ataque: -${fmt(recuo)} vida\n✨ +${fmt(xp)} XP · 🎄 +1 Moeda de Natal\n${L}\n❤️ [${barra(K.vida, K.vidaMax)}] ${Math.ceil((K.vida / K.vidaMax) * 100)}%`
  if (K.vida <= 0) msg += '\n\n' + (await krDerrotado(globalThis.__natalSock))
  return msg
}
async function krDerrotado(sock) {
  const K = ler().kr; if (!K.ativo) return ''
  K.ativo = false; K.fim = 'derrotado'
  const rk = Object.entries(K.dano).sort((x, y) => y[1] - x[1]), tot = rk.reduce((s, [, d]) => s + d, 0) || 1
  for (let i = 0; i < rk.length; i++) {
    const [id, d] = rk[i], j = buscarJogador(id); if (!j) continue
    const parte = d / tot, ouro = Math.round(8000 + (j.nivel || 1) * 120 + parte * 400000), poeira = 5 + Math.round(parte * 40)
    j.ouro = (j.ouro || 0) + ouro; darItem(j, 'poeira_gashapon', poeira); darMoedas(j, 10 + Math.round(parte * 30))
    darTitulo(j, `🎅 Salvador do Natal ${ano()}`)
    if (Math.random() < 0.35) darRunaNivel(j, rnd(1, 3))
    if (i < 10) { darItem(j, 'ficha_gashapon', i < 3 ? 2 : 1); if (Math.random() < 0.5) darRunaNivel(j, i < 3 ? 4 : 3) }
    const pecas = Object.keys(KR_ITENS)
    if (i === 0) for (const p of pecas) { if (!(j.inventario?.[`krampus_${p}`] > 0)) darItem(j, `krampus_${p}`, 1) }
    else if (i < 10 && Math.random() < 0.5) { const p = `krampus_${pecas[rnd(0, 3)]}`; if (!(j.inventario?.[p] > 0) && !Object.values(j.equip || {}).includes(p)) darItem(j, p, 1) }
  }
  await salvar(); gravar()
  const txt = `🎅✨ *O KRAMPUS FOI DERROTADO!* ✨🎅\n${L}\nO Natal está salvo! Todos que bateram ganharam presentes e o título *🎅 Salvador do Natal*.\n${L}\n🏆 *Top dano*\n${rk.slice(0, 5).map(([i, d], n) => `${medalha(n)} ${nomeDe(i)} — ${fmt(d)}`).join('\n')}\n${L}\n👑 O MVP *${rk[0] ? nomeDe(rk[0][0]) : '?'}* levou o conjunto exclusivo do Krampus (elmo, colar, botas e anel)!\nO CHEFE CAIU! Feliz Natal! 🎄`
  if (sock) enviar(sock, txt)
  return `🎅 *KRAMPUS DERROTADO!* Seus prêmios já estão na mochila e título ativo em *!titulo*.`
}
async function krFim(sock) {
  const K = ler().kr
  if (K.ativo && Date.now() > inst(ano(), KR.fim[0], KR.fim[1], KR.fim[2] + 1)) {
    K.ativo = false; K.fim = 'fugiu'; gravar()
    enviar(sock, `👹 O *Krampus fugiu* de volta às montanhas... ele ainda tinha ${Math.ceil((K.vida / K.vidaMax) * 100)}% de vida. Quem bateu ganha uma recompensa de consolação.`)
    const rk = Object.entries(K.dano || {})
    for (const [id] of rk) { const j = buscarJogador(id); if (j) { j.ouro = (j.ouro || 0) + 5000 + (j.nivel || 1) * 50; darMoedas(j, 5); darItem(j, 'poeira_gashapon', 3) } }
    await salvar()
  }
}

// ---------- tick / ligacao ----------
let ocupado = false
export async function tick(sock) {
  if (ocupado) return; ocupado = true
  try { ler(); aplicarBuffArvore(); if (natalAtivo()) { krGarantir(sock); await krFim(sock); await noiteDeNatal(sock) } } catch (e) { console.log('[natal] tick:', e?.message) } finally { ocupado = false }
}
const feitos = new WeakSet()
export function hookNatal(sock) {
  try {
    if (!sock || feitos.has(sock)) return false; feitos.add(sock); globalThis.__natalSock = sock
    if (globalThis.__natalTimer) clearInterval(globalThis.__natalTimer)
    globalThis.__natalTimer = setInterval(() => tick(sock), 60000); globalThis.__natalTimer.unref?.()
    setTimeout(() => tick(sock), 15000).unref?.()
  } catch (e) { console.log('[natal] hook:', e?.message) }
  return false
}
export function instalarNatal(COMANDOS) {
  COMANDOS['!advento'] = cmdAdvento
  for (const n of ['!arvore', '!árvore', '!enfeitar']) COMANDOS[n] = cmdArvore
  for (const n of ['!krampus', '!anticristo']) COMANDOS[n] = cmdKrampus
  try { ler(); aplicarBuffArvore() } catch {}
}
export const _t = { cmdAdvento, cmdArvore, cmdKrampus, tick, ler, noiteDeNatal, krGarantir, aplicarBuffArvore, natalAtivo, reset() { N = null } }
