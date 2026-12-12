// MDS CAMPEOES = 🌀 TORRE HARDCORE + 👑 ARENA DE CAMPEOES
//  🌀 !hardcore (!hc): torre separada SEM cura entre andares. A vida da run so desce (pocoes limitadas). Morreu = run acabou.
//     Ranking MENSAL de andares, premios pros 3 melhores no fim do mes (pagos sozinhos). Marcos com ouro/poeira/ficha.
//  👑 !torneio: toda semana, domingo 20h (Brasilia), o bot monta um torneio de chaves com os inscritos (nv 20+), simula as lutas
//     rodada por rodada no grupo e premia campeao, vice e semifinalistas. !campeoes = hall dos campeoes.
import fs from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buscarJogador, todosJogadores, salvar } from './banco.js'
import { ITENS } from './loja.js'
import { subirNiveis } from './dungeon.js'
import { xpParaProximoNivel } from './config.js'
import { bonusSkill } from './skills.js'
import { passivaAtaque, passivaDefesa } from './passivas.js'
import { ehAdmin } from './admin.js'
import { instalarRunas, sortearRuna, darRuna, sortearTier, TIPOS, efeitosDe } from './v3_runas.js'

const AQUI = dirname(fileURLToPath(import.meta.url)), DADOS = join(AQUI, '..', 'dados')
const ARQ = join(DADOS, 'campeoes.json'), ARQ_GRUPOS = join(DADOS, 'grupos.json')
const L = '━━━━━━━━━━━━━━━━━━'
const DUELO = { maxRodadas: 30 }
ITENS.poeira_gashapon ??= { nome: 'Poeira de Gashapon', emoji: '🌟', tipo: 'material', preco: 0, nivel: 1 }
ITENS.ficha_gashapon ??= { nome: 'Ficha de Gashapon', emoji: '🎟️', tipo: 'material', preco: 0, nivel: 1 }
const fmt = (n) => Math.round(Number(n) || 0).toLocaleString('pt-BR')
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1))
const dorme = (ms) => new Promise((r) => setTimeout(r, ms))
const tempo = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); if (s < 60) return `${s}s`; const m = Math.ceil(s / 60); const h = Math.floor(m / 60), mi = m % 60; return h ? (h >= 24 ? `${Math.floor(h / 24)}d ${h % 24}h` : `${h}h ${mi}min`) : `${m}min` }
const br = () => new Date(Date.now() - 3 * 3600000)
const pad = (n) => String(n).padStart(2, '0')
const diaBR = () => br().toISOString().slice(0, 10)
const mesBR = () => br().toISOString().slice(0, 7)
const semanaBR = () => { const d = br(); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return d.toISOString().slice(0, 10) }
const medalha = (i) => ['🥇', '🥈', '🥉'][i] || `${i + 1}º`
const nomeDe = (id) => buscarJogador(id)?.nome || '???'
const grupoAlvo = () => { try { const g = JSON.parse(fs.readFileSync(ARQ_GRUPOS, 'utf8')); return g.chefes || g.principal || null } catch { return null } }
async function enviar(sock, texto) { const g = grupoAlvo(); if (!g || !sock) return false; try { await sock.sendMessage(g, { text: texto }); return true } catch (e) { console.log('[campeoes] envio:', e?.message); return false } }
const nomeItem = (k) => (ITENS[k] ? `${ITENS[k].emoji || ''} ${ITENS[k].nome}` : k)

// ---------- estado ----------
let E = null
const ler = () => { if (E) return E; try { E = JSON.parse(fs.readFileSync(ARQ, 'utf8')) } catch { E = {} } E.hc ??= { run: {}, rank: {}, dia: {}, pagoMes: null }; E.arena ??= { semana: null, inscritos: [], feito: null, hist: [], avisos: {} }; return E }
const gravar = () => { try { fs.mkdirSync(DADOS, { recursive: true }); fs.writeFileSync(ARQ + '.tmp', JSON.stringify(E, null, 1)); fs.renameSync(ARQ + '.tmp', ARQ) } catch (e) { console.log('[campeoes] gravar:', e?.message) } }
function darItem(j, k, q) { if (!ITENS[k]) return null; j.inventario ??= {}; j.inventario[k] = (j.inventario[k] || 0) + q; return `${nomeItem(k)} x${q}` }

// ---------- MOTOR PvP (copiado do duelo do bot) ----------
function lutador(j) {
  const eu = bonusSkill(j, { atk: j.ataque, def: j.defesa, agi: j.agilidade })
  return {
    nome: j.nome, classe: j.classe, hp: j.hpMax, hpMax: j.hpMax, run: efeitosDe(j),
    atk: eu.atk, def: eu.def, agi: eu.agi,
    stat: { dano: 0, crits: 0, esq: 0, cura: 0, duplos: 0, maior: 0 },
  }
}

function curar(f, n) {
  const real = Math.min(f.hpMax - f.hp, Math.max(1, Math.round(n)))
  if (real > 0) { f.hp += real; f.stat.cura += real }
}

// passivas de classe adaptadas ao PvP (valores menores que na caça para não desequilibrar)
function agir(a, d, r, ev) {
  if (a.classe === 'paladino') curar(a, a.hpMax * 0.018)

  let esq = Math.min(0.4, Math.max(0.03, 0.05 + (d.agi - a.agi) * 0.02))
  if (d.classe === 'arqueiro') esq += 0.08
  if (d.classe === 'estigio') esq += 0.05
  if (Math.random() < esq) { d.stat.esq += 1; return }

  // mago: 12% de chance de o feitiço atravessar metade da defesa
  const fura = a.classe === 'mago' && Math.random() < 0.12
  let dano = Math.max(1, Math.round(a.atk - d.def * (fura ? 0.25 : 0.5)))
  dano = Math.max(1, Math.round(dano * (0.85 + Math.random() * 0.3)))
  const fracA = Math.max(0, a.hp) / a.hpMax
  if (a.classe === 'guerreiro' && fracA < 0.3) dano = Math.round(dano * 1.15)
  if (a.classe === 'sanguinario') dano = Math.round(dano * (1 + 0.15 * (1 - fracA)))
  if (d.classe === 'estigio') dano = Math.max(1, Math.round(dano * 0.95))
  if (d.classe === 'guerreiro') dano = Math.max(1, Math.round(dano * 0.95))

  const crit = Math.random() < 0.1 + (a.classe === 'assassino' ? 0.12 : 0) + (a.run?.furia || 0)
  if (crit) dano *= 2
  const duplo = a.classe === 'laminasgemeas' && Math.random() < 0.2
  if (duplo) dano = Math.round(dano * 1.7)
  dano = Math.min(dano, d.hp)

  d.hp -= dano
  a.stat.dano += dano
  if (a.run?.sangue) curar(a, dano * a.run.sangue)
  if (d.run?.espinhos && d.hp > 0) a.hp = Math.max(1, a.hp - Math.round(dano * d.run.espinhos))
  a.stat.maior = Math.max(a.stat.maior, dano)
  if (crit) { a.stat.crits += 1; ev.push({ r, peso: dano, txt: `🎯 R${r}: *${a.nome}* acertou um CRÍTICO de ${dano}!` }) }
  if (duplo) { a.stat.duplos += 1; ev.push({ r, peso: dano * 0.9, txt: `⚡ R${r}: *Golpe duplo* de ${a.nome} (${dano})!` }) }

  if (a.classe === 'ceifador') curar(a, dano * 0.08)
  if (a.classe === 'sanguinario') curar(a, dano * 0.04)
  if (a.classe === 'bardo') curar(a, a.hpMax * 0.03)

  if (a.classe === 'necromante' && d.hp > 0) {
    const es = Math.min(d.hp, Math.max(1, Math.round(a.atk * 0.4 - d.def * 0.15)))
    d.hp -= es
    a.stat.dano += es
  }
  if (d.hp <= 0) ev.push({ r, peso: 1e6, txt: `💥 R${r}: *${a.nome}* desferiu o golpe final (${dano})!` })
}

function simular(fa, fb) {
  const ev = []
  let rodadas = 0
  while (rodadas < DUELO.maxRodadas && fa.hp > 0 && fb.hp > 0) {
    rodadas += 1
    const ordem = fa.agi >= fb.agi ? [[fa, fb], [fb, fa]] : [[fb, fa], [fa, fb]]
    for (const [at, df] of ordem) {
      if (fa.hp <= 0 || fb.hp <= 0) break
      agir(at, df, rodadas, ev)
    }
  }
  return { rodadas, ev, ko: fa.hp <= 0 || fb.hp <= 0 }
}


// =====================================================================
// 🌀 TORRE HARDCORE
// =====================================================================
const HC = { espera: 90 * 1000, runsDia: 3, pocoes: 3, curaPocao: 0.35, rodadas: 25, minNivel: 5 }
const HC_PREMIOS = [{ ouro: 150000, fichas: 3, poeira: 40 }, { ouro: 80000, fichas: 2, poeira: 25 }, { ouro: 40000, fichas: 1, poeira: 15 }]
const COMUNS = [['Sentinela de Pedra', '🗿'], ['Sombra Errante', '👤'], ['Cão Espectral', '🐕'], ['Cultista Sombrio', '🧙'], ['Armadura Viva', '🛡️'], ['Aranha Abissal', '🕷️']]
const CHEFES = [['Guardião do Portal', '⛩️'], ['Rainha das Trevas', '👸'], ['Colosso de Ferro', '🤖'], ['Devorador de Almas', '👁️'], ['Dragão Ancestral', '🐲']]
const monstroHC = (andar) => {
  const chefe = andar % 10 === 0, f = 1 + andar * 0.14
  const [nome, emoji] = chefe ? CHEFES[(andar / 10 - 1) % CHEFES.length] : COMUNS[(andar - 1) % COMUNS.length]
  const hp = Math.round(70 * f * (chefe ? 2.4 : 1))
  return { nome, emoji, chefe, hp, hpMax: hp, atk: Math.round((9 + andar * 1.8) * (chefe ? 1.35 : 1)), def: Math.round(3 + andar * 0.85), agi: Math.round(5 + andar * 0.55) }
}
function golpe(a, d) {
  const esq = Math.min(0.4, Math.max(0.03, 0.05 + (d.agi - a.agi) * 0.02))
  if (Math.random() < esq) return 0
  let dano = Math.max(1, Math.round(a.atk - d.def * 0.5))
  dano = Math.max(1, Math.round(dano * (0.85 + Math.random() * 0.3)))
  if (Math.random() < 0.1) dano *= 2
  return dano
}
const barraHp = (a, m, t = 10) => { const n = Math.max(0, Math.min(t, Math.round((a / m) * t))); return '█'.repeat(n) + '░'.repeat(t - n) }
function registrarRank(id, nome, andar) {
  const e = ler(), m = mesBR(); e.hc.rank[m] ??= {}
  const r = e.hc.rank[m][id]
  if (!r || andar > r.andar) e.hc.rank[m][id] = { nome, andar, em: Date.now() }
  else r.nome = nome
}
const topMes = (m, n = 10) => Object.entries(ler().hc.rank[m] || {}).map(([id, r]) => ({ id, ...r })).sort((a, b) => b.andar - a.andar || a.em - b.em).slice(0, n)

function recompensaAndar(j, run, andar, chefe) {
  const linhas = []
  const ef = efeitosDe(j)
  const ouro = Math.round(andar * 20 * (chefe ? 4 : 1) * (1 + ef.fortuna))
  const xp = Math.round((1 + ef.saber) * xpParaProximoNivel(Math.min(j.nivel || 1, 199)) * 0.0009 * (1 + andar / 100) * (chefe ? 3 : 1))
  j.ouro = (j.ouro || 0) + ouro; j.xp = (j.xp || 0) + xp
  linhas.push(`💰 +${fmt(ouro)} · ✨ +${fmt(xp)} XP`)
  const marcos = run.marcos ||= []
  const marco = (n, f) => { if (andar >= n && !marcos.includes(n)) { marcos.push(n); const t = f(); if (t) linhas.push(`🏅 *Marco do andar ${n}:* ${t}`) } }
  const it = (k, q) => darItem(j, k, q)
  const rc = (p) => (Math.random() < p ? ' · ' + sortearRuna(j, andar, 2) : '')
  marco(10, () => { j.ouro += 10000; return `💰 +10.000${rc(0.40)} · ${it('pocao_vida_suprema', 2) || ''}` })
  marco(25, () => { j.ouro += 25000; return `💰 +25.000 · ${darItem(j, 'poeira_gashapon', 5)}${rc(0.35)} · ${it('diamante_negro', 2) || ''}` })
  marco(50, () => { j.ouro += 60000; return `💰 +60.000 · ${darItem(j, 'poeira_gashapon', 10)} · ${darItem(j, 'ficha_gashapon', 1)}${rc(0.30)} · ${it('estrela_caida', 1) || ''}` })
  marco(75, () => { j.ouro += 100000; return `💰 +100.000 · ${darItem(j, 'poeira_gashapon', 20)}${rc(0.25)} · ${it('diamante_negro', 4) || ''} · ${it('essencia_corrompida', 2) || ''}` })
  marco(100, () => { j.ouro += 200000; return `💰 +200.000 · ${darItem(j, 'poeira_gashapon', 30)} · ${darItem(j, 'ficha_gashapon', 2)}${rc(0.20)} · ${it('estrela_caida', 2) || ''} · ${it('nucleo_corrompido', 1) || ''}` })
  marco(150, () => { j.ouro += 300000; return `💰 +300.000 · ${darItem(j, 'ficha_gashapon', 3)}${rc(0.15)} · ${it('estrela_caida', 3) || ''}` })
  if (andar > 100 && andar % 25 === 0) { j.ouro += 100000; linhas.push(`🏅 *Andar ${andar}:* 💰 +100.000 · ${darItem(j, 'poeira_gashapon', 15)}${rc(0.2)}`) }
  // drop de runa em todo andar vencido (chefe: garantida + chance de 2a)
  const rs = []
  if (Math.random() < (chefe ? 0.25 : 0.08)) rs.push(sortearRuna(j, andar, chefe ? 0.5 : 0))
  if (andar >= 40 && Math.random() < (chefe ? 0.5 : 0.12)) { const m = it(Math.random() < 0.5 ? 'diamante_negro' : 'fragmento_obsidiana', rnd(1, 3)); if (m) rs.push(m) }
  if (rs.length) linhas.push(`🔮 ${rs.join('\n🔮 ')}`)
  const subiu = subirNiveis(j)
  if (subiu > 0) linhas.push(`🌟 Nível ${j.nivel}!`)
  return linhas.join('\n')
}

async function cmdHardcore({ id, args }) {
  const j = buscarJogador(id); if (!j) return '⚠️ Você ainda não tem personagem. Crie com *!criar SeuNome*'
  const e = ler(), a = String(args?.[0] || '').toLowerCase(), run = e.hc.run[id], agora = Date.now()
  if (a === 'top' || a === 'rank' || a === 'ranking') {
    const t = topMes(mesBR())
    return `🌀 *TORRE HARDCORE — RANKING DO MÊS*\n${L}\n${t.map((r, i) => `${medalha(i)} ${r.nome} — andar *${r.andar}*`).join('\n') || '_ninguém subiu ainda_'}\n${L}\n🎖️ Top 10 do mês ganha título + moldura no perfil · 🏛️ *!hardcore hall*\n🎁 Fim do mês: 🥇 150k + 3🎟️ + 🟠 Runa Lendária · 🥈 80k + 2🎟️ + 🟣 Épica · 🥉 40k + 1🎟️ + 🔵 Rara (+ chance de runa 1 nível acima) + Estrelas Caídas`
  }
  if (a === 'hall' || a === 'temporadas') {
    const h = Object.entries(e.hc.hist || {}).sort().reverse().slice(0, 3)
    if (!h.length) return '🏛️ Ainda não terminou nenhuma temporada de Hardcore. A primeira fecha na virada do mês.'
    return `🏛️ *HALL DAS TEMPORADAS — HARDCORE*\n${L}\n` + h.map(([m, l]) => `*${m.split('-')[1]}/${m.split('-')[0]}*\n` + l.slice(0, 5).map((r, i) => `${medalha(i)} ${r.nome} — andar ${r.andar}`).join('\n')).join('\n\n')
  }
  if (a === 'sair' || a === 'desistir') {
    if (!run) return '⚠️ Você não está em uma run.'
    delete e.hc.run[id]; gravar()
    return `🏳️ Você desistiu no andar *${run.andar}*. Recorde do mês preservado.`
  }
  if (a === 'pocao' || a === 'poção' || a === 'curar') {
    if (!run) return '⚠️ Você não está em uma run.'
    if ((run.pocoes || 0) >= HC.pocoes) return `🧪 Você já usou as ${HC.pocoes} poções permitidas nesta run.`
    if (!((j.inventario?.pocao_vida || 0) > 0)) return '🧪 Você não tem *pocao_vida* na mochila.'
    j.inventario.pocao_vida -= 1; run.pocoes = (run.pocoes || 0) + 1
    const cura = Math.round(run.hpMax * HC.curaPocao); run.hp = Math.min(run.hpMax, run.hp + cura)
    gravar(); await salvar()
    return `🧪 +${fmt(cura)} HP (${run.pocoes}/${HC.pocoes} poções)\n❤️ [${barraHp(run.hp, run.hpMax)}] ${fmt(run.hp)}/${fmt(run.hpMax)}`
  }
  if (a === 'iniciar' || a === 'comecar' || a === 'começar' || a === 'start') {
    if (run) return `⚠️ Você já está numa run (andar ${run.andar + 1}). Suba com *!hardcore*.`
    if ((j.nivel || 1) < HC.minNivel) return `🔒 Nível mínimo: *${HC.minNivel}*.`
    const d = e.hc.dia[id] = e.hc.dia[id]?.dia === diaBR() ? e.hc.dia[id] : { dia: diaBR(), n: 0 }
    if (d.n >= HC.runsDia) return `⏳ Limite de *${HC.runsDia} runs por dia*. Volte amanhã.`
    d.n++
    e.hc.run[id] = { andar: 0, hp: j.hpMax, hpMax: j.hpMax, pocoes: 0, ultimo: 0, marcos: [], ini: agora }
    gravar()
    return `🌀☠️ *RUN HARDCORE INICIADA!*\n${L}\n❤️ Vida: ${fmt(j.hpMax)} (não regenera entre andares)\n🧪 Até ${HC.pocoes} poções por run: *!hardcore pocao*\n💀 Morreu = run acabou (o recorde fica)\n${L}\n▶️ Suba com *!hardcore* · 🏳️ *!hardcore sair*\n📅 Runs hoje: ${d.n}/${HC.runsDia}`
  }
  if (!run) {
    const m = mesBR(), meu = e.hc.rank[m]?.[id]?.andar || 0, d = e.hc.dia[id]?.dia === diaBR() ? e.hc.dia[id].n : 0
    return `🌀☠️ *TORRE HARDCORE*\n${L}\nUma torre sem descanso: sua vida *não se recupera* entre andares, só com 3 poções por run. Morreu, acabou.\n${L}\n🏆 Seu recorde no mês: andar *${meu}*\n📅 Runs hoje: ${d}/${HC.runsDia}\n${L}\n▶️ *!hardcore iniciar* · 📊 *!hardcore top*\n🎁 Prêmio mensal pro top 3 + marcos (10/25/50/75/100)`
  }
  // subir andar
  const falta = run.ultimo + HC.espera - agora
  if (falta > 0) return `⏳ Recuperando o fôlego: *${tempo(falta)}* (a vida NÃO volta).`
  run.hpMax = j.hpMax; run.hp = Math.min(run.hp, run.hpMax)
  const andar = run.andar + 1, mon = monstroHC(andar)
  const eu = bonusSkill(j, { atk: j.ataque, def: j.defesa, agi: j.agilidade })
  const hpAntes = run.hp; run.ultimo = agora
  const ef = efeitosDe(j)
  let dado = 0, receb = 0
  for (let r = 0; r < HC.rodadas && run.hp > 0 && mon.hp > 0; r++) {
    const ordem = eu.agi >= mon.agi ? ['eu', 'mon'] : ['mon', 'eu']
    for (const q of ordem) {
      if (run.hp <= 0 || mon.hp <= 0) break
      if (q === 'eu') { let d = golpe(eu, mon); try { d = passivaAtaque(j, { dano: d, esquivou: d === 0, critico: false }, mon).dano } catch {} if (d > 0 && ef.furia && Math.random() < ef.furia) d *= 2; mon.hp -= d; dado += d; if (ef.sangue && d > 0) run.hp = Math.min(run.hpMax, run.hp + Math.round(d * ef.sangue)) }
      else { let d = golpe(mon, eu); try { d = passivaDefesa(j, { dano: d, esquivou: d === 0, critico: false }).dano } catch {} run.hp -= d; receb += d; if (ef.espinhos && d > 0) mon.hp -= Math.round(d * ef.espinhos) }
    }
  }
  if (run.hp < 0) run.hp = 0
  const cab = `🌀☠️ *TORRE HARDCORE*\n${L}\n📍 Andar *${andar}*${mon.chefe ? ' 👑 CHEFE' : ''}\n${mon.emoji} ${mon.nome} · ❤️ ${fmt(mon.hpMax)} · ⚔️ ${fmt(mon.atk)}\n${L}\n⚔️ Causou *${fmt(dado)}* · 🩸 Sofreu *${fmt(receb)}*\n`
  if (mon.hp <= 0 && run.hp > 0) {
    run.andar = andar; registrarRank(id, j.nome, andar)
    if (ef.regen) run.hp = Math.min(run.hpMax, run.hp + Math.round(run.hpMax * ef.regen))
    const rec = recompensaAndar(j, run, andar, mon.chefe)
    gravar(); await salvar()
    return `${cab}✅ *ANDAR ${andar} VENCIDO!*\n${rec}\n${L}\n❤️ [${barraHp(run.hp, run.hpMax)}] ${fmt(run.hp)}/${fmt(run.hpMax)} (-${fmt(hpAntes - run.hp)})\n🧪 Poções: ${run.pocoes || 0}/${HC.pocoes} · ${run.hp < run.hpMax * 0.35 ? '⚠️ Vida crítica! ' : ''}Próximo: andar ${andar + 1}\n⏳ ${tempo(HC.espera)}`
  }
  if (run.hp <= 0) {
    delete e.hc.run[id]; gravar()
    return `${cab}💀 *VOCÊ MORREU NO ANDAR ${andar}!*\n${L}\n🏁 Run encerrada: *${run.andar}* andares vencidos\n🏆 Recorde do mês: ${e.hc.rank[mesBR()]?.[id]?.andar || 0}\n${L}\n🔁 Tente de novo: *!hardcore iniciar*`
  }
  gravar()
  return `${cab}🛡️ O ${mon.nome} resistiu e você recuou (ninguém morreu).\n❤️ [${barraHp(run.hp, run.hpMax)}] ${fmt(run.hp)}/${fmt(run.hpMax)} (-${fmt(hpAntes - run.hp)})\n⏳ Tente de novo em ${tempo(HC.espera)}`
}

async function fecharMes(sock) {
  const e = ler(), m = mesBR(), anterior = Object.keys(e.hc.rank).filter((k) => k < m).sort().pop()
  if (!anterior || e.hc.pagoMes === anterior) return
  e.hc.pagoMes = anterior
  const t10 = topMes(anterior, 10), t = t10.slice(0, 3)
  const [aa, mm] = anterior.split('-')
  e.hc.hist ??= {}; e.hc.hist[anterior] = t10.map((r) => ({ id: r.id, nome: r.nome, andar: r.andar }))
  if (t10.length) {
    // moldura da temporada anterior expira em quem nao ficou no top 10 agora
    for (const j of todosJogadores()) if (j?.moldura && j.moldura.mes !== anterior) delete j.moldura
    const linhas = []
    for (let i = 0; i < t10.length; i++) {
      const j = buscarJogador(t10[i].id); if (!j) continue
      const tier = i < 3 ? i + 1 : 10
      j.titulosExtra ??= []
      const tit = `${i < 3 ? medalha(i) : '🌀'} Hardcore Top ${i + 1} (${mm}/${aa})`
      if (!j.titulosExtra.includes(tit)) j.titulosExtra.push(tit)
      j.moldura = { tier, mes: anterior, pos: i + 1 }
      if (i >= 3) {
        const ouro = 20000 - (i - 3) * 2000; j.ouro = (j.ouro || 0) + ouro
        const it = [darItem(j, 'poeira_gashapon', 8 - (i - 3))].filter(Boolean)
        linhas.push(`${i + 1}º *${t10[i].nome}* — andar ${t10[i].andar} · 💰 ${fmt(ouro)} · ${it.join(' · ')}`)
        continue
      }
      const p = HC_PREMIOS[i]
      j.ouro = (j.ouro || 0) + p.ouro
      const ts = Object.keys(TIPOS), rr = (tier2) => darRuna(j, ts[Math.floor(Math.random() * ts.length)], tier2)
      const it = [p.fichas ? darItem(j, 'ficha_gashapon', p.fichas) : null, darItem(j, 'poeira_gashapon', p.poeira), rr([4, 3, 2][i]), Math.random() < [0.2, 0.3, 0.3][i] ? rr([5, 4, 3][i]) : null, darItem(j, 'estrela_caida', 3 - i)].filter(Boolean)
      linhas.push(`${medalha(i)} *${t10[i].nome}* — andar ${t10[i].andar}\n     💰 ${fmt(p.ouro)}\n     ${it.join('\n     ')}`)
    }
    await salvar()
    await enviar(sock, `🌀☠️ *TORRE HARDCORE — FIM DA TEMPORADA (${mm}/${aa})*\n${L}\n${linhas.join('\n')}\n${L}\n🎖️ O *top 10* ganhou um *título* (!titulo) e uma *moldura no perfil* até o fim da próxima temporada.\nUma nova temporada começou, o ranking zerou. *!hardcore iniciar*`)
  }
  gravar()
}

// =====================================================================
// 👑 ARENA DE CAMPEOES (torneio semanal)
// =====================================================================
const AR = { minNivel: 20, max: 32, min: 4, dia: 0, hora: 20 }   // dia 0 = domingo
const AR_PREMIOS = { campeao: { ouro: 120000, fichas: 3, poeira: 30 }, vice: { ouro: 60000, fichas: 1, poeira: 15 }, semi: { ouro: 25000, fichas: 0, poeira: 5 }, part: { ouro: 3000 } }
const nomeRodada = (n) => (n === 2 ? '🏆 FINAL' : n === 4 ? '⚔️ SEMIFINAIS' : n === 8 ? '⚔️ QUARTAS DE FINAL' : n === 16 ? '⚔️ OITAVAS DE FINAL' : `⚔️ RODADA DE ${n}`)
const proxTorneio = () => { const d = br(); const falta = ((AR.dia - d.getUTCDay() + 7) % 7); const alvo = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + falta, AR.hora, 0, 0)); let ms = alvo - d; if (ms <= 0) ms += 7 * 86400000; return ms }
function garantirSemana() { const e = ler(), s = semanaBR(); if (e.arena.semana !== s) { e.arena.semana = s; e.arena.inscritos = []; e.arena.avisos = {} } return e.arena }
async function cmdTorneio({ id, args }) {
  const j = buscarJogador(id); const A = garantirSemana(), a = String(args?.[0] || '').toLowerCase()
  if (a === 'iniciar') { if (!ehAdmin(id)) return '🚫 Só admin.'; if (A.inscritos.length < AR.min) return `⚠️ Precisa de ${AR.min}+ inscritos (tem ${A.inscritos.length}).`; if (!globalThis.__campSock) return '⚠️ Bot ainda inicializando.'; runTorneio(globalThis.__campSock, true); return '👑 Torneio iniciado!' }
  if (!j) return '⚠️ Você ainda não tem personagem. Crie com *!criar SeuNome*'
  if (A.feito === A.semana) { if (a === 'inscrever' || a === 'entrar') return '⏳ O torneio desta semana já aconteceu. Inscrições abrem segunda 00h.' }
  if (a === 'inscrever' || a === 'entrar' || a === 'participar') {
    if ((j.nivel || 1) < AR.minNivel) return `🔒 Nível mínimo: *${AR.minNivel}*.`
    if (A.inscritos.includes(id)) return '✅ Você já está inscrito.'
    if (A.inscritos.length >= AR.max) return `⚠️ Torneio lotado (${AR.max}).`
    A.inscritos.push(id); gravar()
    return `👑 *INSCRIÇÃO CONFIRMADA!*\nVocê é o competidor *#${A.inscritos.length}*. As lutas começam domingo às ${AR.hora}h.\n_Vida cheia em toda luta — vale o poder do personagem (arma, armadura, pet, skills)._`
  }
  if (a === 'sair' || a === 'cancelar') { A.inscritos = A.inscritos.filter((x) => x !== id); gravar(); return '🚪 Inscrição cancelada.' }
  const ult = ler().arena.hist.slice(-1)[0]
  return `👑 *ARENA DE CAMPEÕES*\n${L}\n📅 Todo domingo às ${AR.hora}h (Brasília), torneio de chaves automático\n👥 Inscritos: *${A.inscritos.length}/${AR.max}* (mín. ${AR.min}) · *!torneio lista*\n⏳ Próximo em *${tempo(proxTorneio())}*\n${A.inscritos.includes(id) ? '✅ Você está inscrito' : '▶️ *!torneio inscrever* (nv ' + AR.minNivel + '+)'}\n${L}\n🎁 Campeão: 120k + 3🎟️ + 30🌟 · Vice: 60k + 1🎟️ · Semi: 25k\n${ult ? `👑 Último campeão: *${ult.campeao}* (${ult.semana})\n` : ''}🏛️ *!campeoes*`
}
function cmdListaTorneio() { const A = garantirSemana(); return `👥 *INSCRITOS (${A.inscritos.length})*\n${L}\n${A.inscritos.map((x, i) => `${i + 1}. ${nomeDe(x)} (nv ${buscarJogador(x)?.nivel || '?'})`).join('\n') || '_ninguém ainda_'}` }
function cmdCampeoes() { const h = ler().arena.hist.slice(-10).reverse(); return `🏛️ *SALÃO DOS CAMPEÕES*\n${L}\n${h.map((x) => `👑 ${x.semana} — *${x.campeao}*\n     🥈 ${x.vice}`).join('\n') || '_ainda não houve torneio_'}` }

const sortearRunaTier = (j, tier) => { const ts = Object.keys(TIPOS); return darRuna(j, ts[Math.floor(Math.random() * ts.length)], tier) }
let rodandoT = false
async function runTorneio(sock, forcado = false) {
  const A = garantirSemana(); if (rodandoT || (A.feito === A.semana && !forcado)) return; rodandoT = true
  try {
    const ids = A.inscritos.filter((x) => { const j = buscarJogador(x); return j && !j.banido })
    if (ids.length < AR.min) { A.feito = A.semana; gravar(); await enviar(sock, `👑 *ARENA DE CAMPEÕES*\nSó ${ids.length} inscrito(s) — mínimo ${AR.min}. Torneio adiado para a próxima semana! Inscrevam-se com *!torneio inscrever*`); return }
    A.feito = A.semana; gravar()
    await enviar(sock, `👑🔥 *ARENA DE CAMPEÕES — COMEÇOU!*\n${L}\n${ids.length} guerreiros entram na arena:\n${ids.map((x) => nomeDe(x)).join(', ')}\n\n⏳ As lutas começam em instantes...`)
    await dorme(8000)
    let vivos = ids.slice().sort(() => Math.random() - 0.5)
    const tam = 2 ** Math.ceil(Math.log2(vivos.length)), byes = tam - vivos.length
    const semis = [], part = new Set()
    let rodada = tam, ultimo = null
    let fila = vivos
    while (fila.length > 1) {
      const passa = fila.slice(0, rodada === tam ? byes : 0), lutam = fila.slice(rodada === tam ? byes : 0)
      const linhas = [], vencedores = [...passa]
      for (let i = 0; i + 1 < lutam.length; i += 2) {
        const ja = buscarJogador(lutam[i]), jb = buscarJogador(lutam[i + 1]); part.add(lutam[i]); part.add(lutam[i + 1])
        const fa = lutador(ja), fb = lutador(jb); const sim = simular(fa, fb)
        const pa = Math.max(0, fa.hp) / fa.hpMax, pb = Math.max(0, fb.hp) / fb.hpMax
        const venceuA = pa === pb ? Math.random() < 0.5 : pa > pb
        const [v, p, fv] = venceuA ? [ja, jb, fa] : [jb, ja, fb]
        vencedores.push(v.id); if (rodada === 4) semis.push(p.id); if (rodada === 2) ultimo = p.id
        linhas.push(`⚔️ *${ja.nome}* 🆚 *${jb.nome}*\n   ✅ ${v.nome} vence${sim.ko ? ' por nocaute' : ' por decisão'} (❤️ ${Math.round(Math.max(0, fv.hp) / fv.hpMax * 100)}%)`)
      }
      if (passa.length) linhas.push(`🎟️ Passam direto: ${passa.map(nomeDe).join(', ')}`)
      await enviar(sock, `${nomeRodada(rodada)}\n${L}\n${linhas.join('\n')}`)
      fila = vencedores.sort(() => Math.random() - 0.5); rodada = rodada / 2
      await dorme(9000)
    }
    const campeao = fila[0], jc = buscarJogador(campeao), jv = buscarJogador(ultimo)
    const pr = []
    const pagar = (idj, p) => { const j = buscarJogador(idj); if (!j) return; j.ouro = (j.ouro || 0) + p.ouro; if (p.fichas) darItem(j, 'ficha_gashapon', p.fichas); if (p.poeira) darItem(j, 'poeira_gashapon', p.poeira) }
    const extras = []
    const rn = (idj, tier) => { const j = buscarJogador(idj); if (j) return sortearRunaTier(j, tier) }
    const sorteio = Math.random
    rn(campeao, 4); if (sorteio() < 0.15) { rn(campeao, 5); extras.push(`🔴 *${nomeDe(campeao)}* também ganhou uma *Runa Mítica*!`) }; if (ultimo) rn(ultimo, 3); for (const s of semis) rn(s, sorteio() < 0.4 ? 3 : 2)
    pagar(campeao, AR_PREMIOS.campeao); if (ultimo) pagar(ultimo, AR_PREMIOS.vice); for (const s of semis) pagar(s, AR_PREMIOS.semi)
    for (const x of part) if (x !== campeao && x !== ultimo && !semis.includes(x)) pagar(x, AR_PREMIOS.part)
    if (jc) jc.arenaTitulos = (jc.arenaTitulos || 0) + 1
    await salvar()
    A.hist.push({ semana: A.semana, campeao: jc?.nome || '???', vice: jv?.nome || '???', n: ids.length }); if (A.hist.length > 50) A.hist.shift(); gravar()
    await enviar(sock, `👑🏆 *CAMPEÃO DA ARENA: ${jc?.nome}!* 🏆👑\n${L}\n🥇 *${jc?.nome}* — 💰 120.000 + 3🎟️ + 30🌟 + 🟠 Runa Lendária\n🥈 *${jv?.nome}* — 💰 60.000 + 1🎟️ + 15🌟 + 🟣 Runa Épica\n🥉 ${semis.map(nomeDe).join(' e ')} — 💰 25.000 + 5🌟 + 🔵 Runa (40% Épica)\n🎖️ Demais lutadores: 💰 3.000\n${extras.length ? extras.join('\\n') + '\\n' : ''}${L}\n${jc?.arenaTitulos > 1 ? `🔥 ${jc.arenaTitulos}x campeão!\n` : ''}Próximo torneio: domingo às ${AR.hora}h. *!torneio inscrever*`)
  } catch (err) { console.log('[campeoes] torneio:', err?.message) } finally { rodandoT = false }
}
async function avisosArena(sock) {
  const A = garantirSemana(), d = br(), h = d.getUTCHours(), dia = d.getUTCDay()
  const aviso = async (k, txt) => { if (A.avisos[k]) return; A.avisos[k] = 1; gravar(); await enviar(sock, txt) }
  if (A.feito === A.semana) return
  if (dia === 6 && h >= 18) await aviso('sab', `👑 *ARENA DE CAMPEÕES — AMANHÃ!*\nTorneio domingo às ${AR.hora}h. Inscritos: ${A.inscritos.length}. Entre com *!torneio inscrever* (nv ${AR.minNivel}+)`)
  if (dia === AR.dia && h >= 12 && h < AR.hora) await aviso('dom', `👑 *ARENA DE CAMPEÕES — HOJE ÀS ${AR.hora}H!*\nInscritos: ${A.inscritos.length}/${AR.max}. Últimas vagas: *!torneio inscrever*`)
  if (dia === AR.dia && h >= AR.hora) await runTorneio(sock)
}

// ---------- tick / ligacao ----------
let ocupado = false
export async function tick(sock) { if (ocupado) return; ocupado = true; try { ler(); await fecharMes(sock); await avisosArena(sock) } catch (e) { console.log('[campeoes] tick:', e?.message) } finally { ocupado = false } }
const feitos = new WeakSet()
export function hookCampeoes(sock) {
  try {
    if (!sock || feitos.has(sock)) return false; feitos.add(sock); globalThis.__campSock = sock
    if (globalThis.__campTimer) clearInterval(globalThis.__campTimer)
    globalThis.__campTimer = setInterval(() => tick(sock), 60 * 1000); globalThis.__campTimer.unref?.()
    setTimeout(() => tick(sock), 15000).unref?.()
  } catch (e) { console.log('[campeoes] hook:', e?.message) }
  return false
}
const TIT_MARK = '__camp'
function envolverTitulo(COMANDOS) {
  const orig = COMANDOS['!titulo']; if (typeof orig !== 'function' || orig[TIT_MARK]) return
  COMANDOS['!titulo'] = Object.assign(async (ctx) => {
    const j = buscarJogador(ctx.id), ex = j?.titulosExtra || []
    if (!j || !ex.length) return orig(ctx)
    const a = ctx.args?.[0]
    const base = await orig({ ...ctx, args: [] })
    const n = typeof base === 'string' ? (base.match(/^\*\d+\.\*/gm) || []).length : 0
    if (!a) {
      const cab = n ? base : `🏷️ *SEUS TÍTULOS*\n${L}\nUsar: *!titulo N*\nRemover: *!titulo limpar*\nAtual: ${j.tituloAtivo || '_automático_'}`
      return `${cab}\n${L}\n🌀 *Títulos de temporada*\n${ex.map((t, i) => `*${n + i + 1}.* ${t}`).join('\n')}`
    }
    const k = Number(a) - n - 1
    if (Number.isInteger(k) && k >= 0 && k < ex.length) { j.tituloAtivo = ex[k]; await salvar(); return `✅ Título ativo: *${ex[k]}*\nEle aparece no seu *!perfil*.` }
    return orig(ctx)
  }, { [TIT_MARK]: true })
}
async function cmdMoldura({ id, args }) {
  const j = buscarJogador(id); if (!j) return '⚠️ Você ainda não tem personagem.'
  if (!j.moldura) return '🖼️ Você não tem moldura. O *top 10* da temporada de Hardcore ganha uma (veja *!hardcore top*).'
  const a = String(args?.[0] || '').toLowerCase()
  if (a === 'off' || a === 'desligar') { j.moldura.oculta = true; await salvar(); return '🖼️ Moldura escondida. Use *!moldura on* para mostrar.' }
  if (a === 'on' || a === 'ligar') { delete j.moldura.oculta; await salvar(); return '🖼️ Moldura ativada no seu perfil!' }
  return `🖼️ *SUA MOLDURA*\nHardcore Top ${j.moldura.pos} (${j.moldura.mes.split('-')[1]}/${j.moldura.mes.split('-')[0]})\nStatus: ${j.moldura.oculta ? 'escondida' : 'ativa'}\n*!moldura on* / *!moldura off*`
}
export function instalarCampeoes(COMANDOS) {
  envolverTitulo(COMANDOS)
  for (const ms of [1500, 10000, 60000]) setTimeout(() => { try { envolverTitulo(COMANDOS) } catch {} }, ms).unref?.()
  COMANDOS['!moldura'] = cmdMoldura
  for (const n of ['!hardcore', '!hc', '!torrehardcore']) COMANDOS[n] = cmdHardcore
  const tor = async (ctx) => (String(ctx.args?.[0] || '').toLowerCase() === 'lista' ? cmdListaTorneio() : cmdTorneio(ctx))
  for (const n of ['!torneio', '!arenacampeoes', '!torneioarena']) COMANDOS[n] = tor
  COMANDOS['!campeoes'] = async () => cmdCampeoes()
  instalarRunas(COMANDOS)
}
export const _t = { cmdMoldura, cmdHardcore, cmdTorneio, runTorneio, tick, ler, fecharMes, semanaBR, proxTorneio, reset() { E = null } }
