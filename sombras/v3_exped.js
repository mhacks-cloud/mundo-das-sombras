// MDS EXPEDICOES + META DO MUNDO
//  🧭 EXPEDICOES: mande seu heroi numa viagem de 1, 4 ou 8h (4 destinos por nivel). Ele traz XP, ouro e materiais enquanto voce esta offline.
//     Pet e montaria aumentam o ganho. Na volta pode ter ACHADO RARO ou EMBOSCADA. O bot avisa no grupo quando voce voltar.
//  🌍 META DO MUNDO: todo dia o servidor tem uma meta de monstros abatidos. Bateu = BENCAO DO MUNDO (+20% XP e ouro por 24h) e premio
//     para quem contribuiu. Marcos de 25/50/75/100% sao anunciados no grupo.
//  Comandos: !expedicao [ir N 1|4|8 | coletar | cancelar]  (!exp)  |  !meta
import fs from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buscarJogador, todosJogadores, salvar } from './banco.js'
import { ITENS } from './loja.js'
import { subirNiveis } from './dungeon.js'
import { xpParaProximoNivel } from './config.js'

const AQUI = dirname(fileURLToPath(import.meta.url)), DADOS = join(AQUI, '..', 'dados')
const ARQ = join(DADOS, 'expedicoes.json'), ARQ_GRUPOS = join(DADOS, 'grupos.json'), ARQ_MUNDO = join(DADOS, 'mundo.json')
const L = '━━━━━━━━━━━━━━━━━━'
ITENS.poeira_gashapon ??= { nome: 'Poeira de Gashapon', emoji: '🌟', tipo: 'material', preco: 0, nivel: 1 }
ITENS.ficha_gashapon ??= { nome: 'Ficha de Gashapon', emoji: '🎟️', tipo: 'material', preco: 0, nivel: 1 }
const fmt = (n) => Math.round(Number(n) || 0).toLocaleString('pt-BR')
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1))
const tempo = (ms) => { const m = Math.max(0, Math.ceil(ms / 60000)); const h = Math.floor(m / 60), mi = m % 60; return h ? `${h}h ${mi}min` : `${mi}min` }
const brAgora = () => new Date(Date.now() - 3 * 3600000)
const diaBR = () => brAgora().toISOString().slice(0, 10)
const nomeItem = (k) => (ITENS[k] ? `${ITENS[k].emoji || ''} ${ITENS[k].nome}` : k)

// ---------- DESTINOS ----------
export const DESTINOS = [
  { id: 1, nome: 'Floresta Sombria', emoji: '🌲', nivel: 1, mult: 1, loot: [['pedra_bruta', 1, 3], ['couro', 1, 2], ['erva_pantano', 1, 2]], raro: [['gema_rubi', 1, 1]] },
  { id: 2, nome: 'Ruínas Esquecidas', emoji: '🏚️', nivel: 30, mult: 2, loot: [['pedra_bruta', 2, 4], ['fragmento_obsidiana', 1, 2], ['couro', 1, 3]], raro: [['gema_safira', 1, 1], ['gema_rubi', 1, 2]] },
  { id: 3, nome: 'Abismo de Cristal', emoji: '💎', nivel: 80, mult: 3.5, loot: [['cristal_gelo', 1, 3], ['cristal_sombrio', 1, 2], ['essencia_elite', 1, 1]], raro: [['gema_safira', 1, 2], ['essencia_espectral', 1, 1]] },
  { id: 4, nome: 'Fenda do Void', emoji: '🌌', nivel: 150, mult: 6, loot: [['cristal_sombrio', 2, 4], ['essencia_elite', 1, 2], ['essencia_espectral', 1, 2]], raro: [['gema_safira', 2, 3], ['poeira_gashapon', 5, 10]] },
]
const DURACOES = { 1: { h: 1, nome: '1 hora' }, 4: { h: 4, nome: '4 horas' }, 8: { h: 8, nome: '8 horas' } }
const LIMITE_DIA_H = 12
const HIST_OK = ['Seu herói voltou com a mochila pesada e um sorriso cansado.', 'A viagem foi tranquila e proveitosa.', 'Seguiu pelos caminhos certos e voltou com o butim.']
const HIST_ACHADO = ['✨ ACHADO RARO! Seu herói encontrou um esconderijo antigo.', '✨ Um mercador perdido deu um presente em troca de ajuda.', '✨ Uma câmara secreta se abriu no fim do caminho.']
const HIST_EMB = ['💥 EMBOSCADA! Seu herói escapou, mas largou parte do butim.', '💥 Bandidos cercaram a trilha. Voltou com menos do que esperava.', '💥 Um monstro roubou parte da carga na fuga.']

// ---------- estado ----------
let E = null
const ler = () => { if (E) return E; try { E = JSON.parse(fs.readFileSync(ARQ, 'utf8')) } catch { E = {} } E.exp ??= {}; E.meta ??= {}; E.horasDia ??= { dia: null, h: {} }; return E }
const gravar = () => { try { fs.mkdirSync(DADOS, { recursive: true }); fs.writeFileSync(ARQ + '.tmp', JSON.stringify(E, null, 1)); fs.renameSync(ARQ + '.tmp', ARQ) } catch (e) { console.log('[exped] gravar:', e?.message) } }
const grupoAlvo = () => { try { const m = JSON.parse(fs.readFileSync(ARQ_MUNDO, 'utf8')); if (m.grupo) return m.grupo } catch {} try { return JSON.parse(fs.readFileSync(ARQ_GRUPOS, 'utf8')).principal || null } catch { return null } }
async function enviar(sock, texto, jid) { const g = jid || grupoAlvo(); if (!g || !sock) return false; try { await sock.sendMessage(g, { text: texto }); return true } catch (e) { console.log('[exped] envio:', e?.message); return false } }
const nomeDe = (id) => buscarJogador(id)?.nome || '???'
const jogadores = () => todosJogadores().filter((j) => j && !j.banido)
const abatesDe = (j) => Object.values(j.bestiario && typeof j.bestiario === 'object' ? j.bestiario : {}).reduce((s, r) => s + (Number(r?.kills) || 0), 0)
const totalXp = (j) => { let t = j.xp || 0; for (let n = 1; n < (j.nivel || 1); n++) t += xpParaProximoNivel(n); return t }

// ---------- EXPEDICAO ----------
function bonusDe(j) {
  const pet = j.pet?.nivel ? Math.min(0.25, j.pet.nivel * 0.01) : 0
  const mont = j.v2?.mont?.ativa ? 0.1 : 0
  return { pet, mont, total: 1 + pet + mont }
}
function calcular(j, d, horas) {
  const b = bonusDe(j), h = horas
  const ouro = Math.round((500 + (j.nivel || 1) * 40) * h * d.mult * b.total)
  const xp = Math.round(xpParaProximoNivel(j.nivel || 1) * 0.02 * Math.pow(h, 0.8) * Math.min(d.mult, 3) * b.total)
  return { ouro, xp, b }
}
function listaDestinos(j) {
  return DESTINOS.map((d) => {
    const ok = (j.nivel || 1) >= d.nivel
    const c = calcular(j, d, 4)
    return `${ok ? d.emoji : '🔒'} *${d.id}. ${d.nome}* (nv ${d.nivel}+)${ok ? `\n     ~4h: 💰 ${fmt(c.ouro)} · ✨ ${fmt(c.xp)} XP + materiais` : ''}`
  }).join('\n')
}
async function cmdExpedicao({ id, args, jid }) {
  const j = buscarJogador(id); if (!j) return '⚠️ Você ainda não tem personagem. Crie com *!criar SeuNome*'
  const e = ler(), a = String(args?.[0] || '').toLowerCase(), ex = e.exp[id], agora = Date.now()
  if (a === 'cancelar') {
    if (!ex) return '⚠️ Você não está em expedição.'
    delete e.exp[id]; gravar(); return '🚫 Expedição cancelada. Nada foi ganho.'
  }
  if (a === 'coletar' || a === 'voltar' || a === 'resgatar') {
    if (!ex) return '⚠️ Você não está em expedição. Veja os destinos em *!expedicao*'
    if (agora < ex.fim) return `⏳ Seu herói ainda está viajando para ${DESTINOS[ex.dest - 1].emoji} *${DESTINOS[ex.dest - 1].nome}*. Volta em *${tempo(ex.fim - agora)}*.`
    return coletar(j, id, ex)
  }
  if (a === 'ir' || a === 'enviar' || a === 'partir') {
    if (ex) return `⚠️ Seu herói já está em expedição (${agora >= ex.fim ? 'pronta! use *!expedicao coletar*' : 'volta em ' + tempo(ex.fim - agora)}).`
    const n = Number(args?.[1]), h = Number(args?.[2] || 4)
    const d = DESTINOS[n - 1]
    if (!d) return `Use: *!expedicao ir N horas* (horas: 1, 4 ou 8)\n${L}\n${listaDestinos(j)}`
    if ((j.nivel || 1) < d.nivel) return `🔒 ${d.nome} exige o nível *${d.nivel}*.`
    if (!DURACOES[h]) return '⚠️ Escolha a duração: *1*, *4* ou *8* horas. Ex.: *!expedicao ir 2 4*'
    if ((j.hp || 0) <= 0) return '⚠️ Você está sem vida. Recupere-se antes de partir.'
    const hd = e.horasDia; if (hd.dia !== diaBR()) { hd.dia = diaBR(); hd.h = {} }
    const usadas = hd.h[id] || 0
    if (usadas + h > LIMITE_DIA_H) return `⏳ Limite diário: *${LIMITE_DIA_H}h* de expedição por dia (você já usou ${usadas}h).`
    hd.h[id] = usadas + h
    e.exp[id] = { dest: d.id, horas: h, ini: agora, fim: agora + h * 3600000, jid: String(jid || '').endsWith('@g.us') ? jid : null, avisado: false }
    gravar()
    const c = calcular(j, d, h)
    return `🧭 *EXPEDIÇÃO INICIADA!*\n${L}\n${d.emoji} *${d.nome}* · ⏱️ ${DURACOES[h].nome}\n💰 ~${fmt(c.ouro)} · ✨ ~${fmt(c.xp)} XP + materiais\n${c.b.pet ? `🐾 Bônus do pet: +${Math.round(c.b.pet * 100)}%\n` : ''}${c.b.mont ? '🐎 Bônus da montaria: +10%\n' : ''}${L}\n⏳ Volta em *${tempo(ex ? 0 : h * 3600000)}*. Eu aviso aqui quando terminar!\n🎒 Colete com *!expedicao coletar*`
  }
  if (ex) {
    const d = DESTINOS[ex.dest - 1]
    return agora >= ex.fim
      ? `✅ *EXPEDIÇÃO PRONTA!*\n${d.emoji} ${d.nome} (${DURACOES[ex.horas].nome})\n🎒 Colete com *!expedicao coletar*`
      : `🧭 *EM EXPEDIÇÃO*\n${d.emoji} ${d.nome} · ${DURACOES[ex.horas].nome}\n⏳ Volta em *${tempo(ex.fim - agora)}*\n🚫 *!expedicao cancelar* (perde tudo)`
  }
  const usadas = e.horasDia.dia === diaBR() ? e.horasDia.h[id] || 0 : 0
  return `🧭 *EXPEDIÇÕES*\n${L}\n${listaDestinos(j)}\n${L}\n▶️ *!expedicao ir N 1|4|8*  (ex.: *!expedicao ir 2 4*)\n🎒 *!expedicao coletar* · 🚫 *!expedicao cancelar*\n⏱️ Hoje: ${usadas}/${LIMITE_DIA_H}h · 🐾 pet e 🐎 montaria dão bônus\n⚠️ Sorte na volta: ✨ achado raro ou 💥 emboscada`
}
async function coletar(j, id, ex) {
  const d = DESTINOS[ex.dest - 1], base = calcular(j, d, ex.horas)
  const r = Math.random(); let tipo = 'ok', mult = 1
  if (r < 0.2) { tipo = 'achado'; mult = 1.6 } else if (r > 0.88) { tipo = 'emboscada'; mult = 0.6 }
  const ouro = Math.round(base.ouro * mult), xp = Math.round(base.xp * mult)
  j.inventario ??= {}
  const got = {}
  const dar = (k, q) => { if (!ITENS[k]) return; j.inventario[k] = (j.inventario[k] || 0) + q; got[k] = (got[k] || 0) + q }
  const rolls = Math.max(1, Math.round(ex.horas / 2))
  for (let i = 0; i < rolls; i++) { const [k, a, b] = d.loot[rnd(0, d.loot.length - 1)]; dar(k, Math.max(1, Math.round(rnd(a, b) * (tipo === 'emboscada' ? 0.5 : 1)))) }
  if (tipo === 'achado' || Math.random() < 0.06 * ex.horas / 4) { const [k, a, b] = d.raro[rnd(0, d.raro.length - 1)]; dar(k, rnd(a, b)) }
  const itens = Object.entries(got).map(([k, q]) => `${nomeItem(k)} x${q}`)
  let ficha = false
  if (tipo === 'achado' && Math.random() < 0.04 && ex.horas >= 4) { j.inventario.ficha_gashapon = (j.inventario.ficha_gashapon || 0) + 1; ficha = true }
  j.ouro = (j.ouro || 0) + ouro; j.xp = (j.xp || 0) + xp
  const subiu = subirNiveis(j)
  delete ler().exp[id]; gravar(); await salvar()
  const hist = tipo === 'achado' ? HIST_ACHADO : tipo === 'emboscada' ? HIST_EMB : HIST_OK
  return `🎒 *EXPEDIÇÃO CONCLUÍDA!*\n${L}\n${d.emoji} ${d.nome} · ⏱️ ${DURACOES[ex.horas].nome}\n_${hist[rnd(0, hist.length - 1)]}_\n${L}\n💰 +${fmt(ouro)} ouro\n✨ +${fmt(xp)} XP${subiu > 0 ? ` 🌟 Nível ${j.nivel}!` : ''}\n${itens.length ? '🎁 ' + itens.join('\n🎁 ') : ''}${ficha ? '\n🎟️ Ficha de Gashapon x1 (rara!)' : ''}\n${L}\nPartir de novo: *!expedicao*`
}

// ---------- META DO MUNDO ----------
const BENCAO = { xp: 1.2, ouro: 1.2 }
function totalDia(M) { let t = 0; for (const j of jogadores()) { const d = abatesDe(j) - (M.base?.[j.id] ?? 0); if (d > 0) t += d } return t }
function contribuicoes(M) { const r = []; for (const j of jogadores()) { const d = abatesDe(j) - (M.base?.[j.id] ?? 0); if (d > 0) r.push({ id: j.id, v: d }) } return r.sort((a, b) => b.v - a.v) }
const barra = (p) => { const n = Math.round(Math.min(1, p) * 12); return '█'.repeat(n) + '░'.repeat(12 - n) }
function novoDia(M, anterior) {
  if (anterior && anterior.total > 0) M.ontem = anterior.total
  M.alvo = M.ontem ? Math.min(200000, Math.max(200, Math.round(M.ontem * 1.15))) : M.alvo || 500
  M.dia = diaBR(); M.base = {}; M.feito = false; M.marcos = []
  for (const j of jogadores()) M.base[j.id] = abatesDe(j)
}
async function metaTick(sock) {
  const e = ler(), M = e.meta
  if (M.dia !== diaBR()) {
    const ant = M.dia ? { total: totalDia(M), feito: M.feito, alvo: M.alvo } : null
    if (ant && !ant.feito && ant.total > 0) await enviar(sock, `🌍 *META DO MUNDO — ENCERRADA*\nFaltaram ${fmt(Math.max(0, ant.alvo - ant.total))} abates (${fmt(ant.total)}/${fmt(ant.alvo)}). Hoje tem outra chance!`)
    novoDia(M, ant)
    await enviar(sock, `🌍 *META DO MUNDO — HOJE*\n${L}\n🎯 Abatam *${fmt(M.alvo)}* monstros juntos até 23:59!\n🎁 Bateu = *Bênção do Mundo* (+20% XP e ouro por 24h) + prêmio para quem ajudou (20+ abates).\n📊 Acompanhe: *!meta*`)
    return
  }
  const t = totalDia(M), p = t / M.alvo
  for (const m of [25, 50, 75]) if (p >= m / 100 && !M.marcos.includes(m) && !M.feito) { M.marcos.push(m); await enviar(sock, `🌍 *META DO MUNDO: ${m}%*\n[${barra(p)}] ${fmt(t)}/${fmt(M.alvo)} abates\nContinuem! 💪`) }
  if (p >= 1 && !M.feito) {
    M.feito = true; M.bencaoAte = Date.now() + 24 * 3600000
    const lista = contribuicoes(M), pagos = []
    for (const c of lista) { if (c.v < 20) continue; const j = buscarJogador(c.id); if (!j) continue; j.inventario ??= {}; j.ouro = (j.ouro || 0) + 3000 + (j.nivel || 1) * 50; j.inventario.poeira_gashapon = (j.inventario.poeira_gashapon || 0) + (c.v >= 100 ? 5 : 3); pagos.push(c) }
    await salvar()
    await enviar(sock, `🌍✨ *META DO MUNDO CUMPRIDA!*\n${L}\n🎯 ${fmt(t)}/${fmt(M.alvo)} monstros abatidos!\n🎁 *Bênção do Mundo* ativa por 24h: *+20% XP e ouro* em *!cacar* e *!dungeon*\n💰 Prêmio (ouro + 🌟 poeira) já na mochila de ${pagos.length} jogador(es)\n${L}\n🏆 *Maiores contribuições*\n${lista.slice(0, 5).map((c, i) => `${['🥇', '🥈', '🥉'][i] || i + 1 + 'º'} ${nomeDe(c.id)} — ${fmt(c.v)}`).join('\n')}`)
  }
}
async function cmdMeta({ id }) {
  const M = ler().meta
  if (M.dia !== diaBR()) novoDia(M, M.dia ? { total: totalDia(M) } : null)
  const t = totalDia(M), p = t / M.alvo, lista = contribuicoes(M), eu = lista.find((c) => c.id === id)
  const fim = brAgora(); const resto = ((24 * 60) - (fim.getUTCHours() * 60 + fim.getUTCMinutes())) * 60000
  const bencao = M.bencaoAte && M.bencaoAte > Date.now() ? `\n✨ *Bênção do Mundo ativa* (${tempo(M.bencaoAte - Date.now())}): +20% XP e ouro` : ''
  return `🌍 *META DO MUNDO*\n${L}\n🎯 Abater *${fmt(M.alvo)}* monstros hoje\n[${barra(p)}] *${Math.min(100, Math.round(p * 100))}%* — ${fmt(t)}/${fmt(M.alvo)}${M.feito ? '\n✅ *META CUMPRIDA!*' : ''}\n⏳ Fecha em ${tempo(resto)}${bencao}\n${L}\n🏆 *Top contribuições*\n${lista.slice(0, 5).map((c, i) => `${['🥇', '🥈', '🥉'][i] || i + 1 + 'º'} ${nomeDe(c.id)} — ${fmt(c.v)}`).join('\n') || '_ninguém ainda_'}\n${L}\n👤 Você: ${fmt(eu?.v || 0)} abates${(eu?.v || 0) < 20 ? ' (20+ para ganhar prêmio)' : ' ✅'}`
}
function envolver(COMANDOS) {
  for (const nome of ['!cacar', '!dungeon', '!dg']) {
    const orig = COMANDOS[nome]; if (typeof orig !== 'function' || orig.__bencao) continue
    COMANDOS[nome] = Object.assign(async (ctx) => {
      const M = ler().meta
      if (!(M.bencaoAte > Date.now())) return orig(ctx)
      const j = buscarJogador(ctx.id); if (!j) return orig(ctx)
      const xp0 = totalXp(j), o0 = j.ouro || 0
      const r = await orig(ctx)
      try {
        const dx = totalXp(j) - xp0, dO = (j.ouro || 0) - o0
        const ex = dx > 0 ? Math.round(dx * (BENCAO.xp - 1)) : 0, eo = dO > 0 ? Math.round(dO * (BENCAO.ouro - 1)) : 0
        if (ex) { j.xp += ex; subirNiveis(j) } if (eo) j.ouro += eo
        if (ex || eo) {
          await salvar()
          const linha = `\n🌍 *Bênção do Mundo:* ${ex ? `+${fmt(ex)} XP ` : ''}${eo ? `+${fmt(eo)} 💰` : ''}`.trimEnd()
          if (typeof r === 'string') return r + linha
          if (r && typeof r === 'object' && typeof r.legenda === 'string') return { ...r, legenda: r.legenda + linha }
        }
      } catch (er) { console.log('[exped] bencao:', er?.message) }
      return r
    }, { __bencao: true })
  }
}

// ---------- tick ----------
let rodando = false
export async function tick(sock) {
  if (rodando) return; rodando = true
  try {
    const e = ler(), agora = Date.now()
    for (const [id, ex] of Object.entries(e.exp)) {
      if (agora >= ex.fim && !ex.avisado) {
        ex.avisado = true; const d = DESTINOS[ex.dest - 1]
        await enviar(sock, `🧭 *${nomeDe(id)}*, seu herói voltou de ${d.emoji} *${d.nome}*!\n🎒 Colete com *!expedicao coletar*`, ex.jid)
      }
    }
    await metaTick(sock)
    gravar()
  } catch (err) { console.log('[exped] erro:', err?.message) } finally { rodando = false }
}
const feitos = new WeakSet()
export function hookExpedicoes(sock) {
  try {
    if (!sock || feitos.has(sock)) return false
    feitos.add(sock)
    if (globalThis.__expTimer) clearInterval(globalThis.__expTimer)
    globalThis.__expTimer = setInterval(() => tick(sock), 30 * 1000); globalThis.__expTimer.unref?.()
    setTimeout(() => tick(sock), 12000).unref?.()
  } catch (e) { console.log('[exped] hook:', e?.message) }
  return false
}
export function instalarExpedicoes(COMANDOS) {
  for (const n of ['!expedicao', '!exp', '!expedicoes', '!expedição']) COMANDOS[n] = cmdExpedicao
  COMANDOS['!meta'] = cmdMeta; COMANDOS['!metamundo'] = cmdMeta
  envolver(COMANDOS)
  for (const ms of [1500, 10000, 60000]) setTimeout(() => { try { envolver(COMANDOS) } catch {} }, ms).unref?.()
}
export const _t = { cmdExpedicao, cmdMeta, tick, ler, calcular, metaTick, totalDia, reset() { E = null } }
