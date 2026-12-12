// MDS DIMENSOES - Masmorra de Dimensao, Senhores Dimensionais (chefes com vida proporcional aos jogadores), forja de armas dimensionais.
//  !dimensao | !dim                      lista as 6 dimensoes
//  !dimensao entrar N                    masmorra de 10 salas (a ultima e o Senhor da dimensao)
//  !dimensao forja [TIER]                forja a arma dimensional da sua classe (essencias + ouro + materiais)
//  !dimensao armas                       catalogo das 13 armas da sua classe     !dimensao polir [N]  pedra bruta -> gemas
//  !senhor | !sd  [atacar|ranking]       chefe mundial dimensional (aparece sozinho 3x ao dia)
//  admin: !dimadmin spawn N | cancelar | resetar NOME
import fs from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buscarJogador, todosJogadores, salvar } from './banco.js'
import { ITENS } from './loja.js'
import { ehAdmin, subirNiveis } from './admin.js'
import { xpParaProximoNivel } from './config.js'
import { multXp } from './xpbonus.js'
import { bonusSkill } from './skills.js'
import { chanceCritico } from './batalha.js'
import { DIMS, MONSTROS_DIM, SENHORES, TIERS_ARMA, CLASSES_ARMA, armaChave, custoForja, dimDoTier, matKey, registrarDim } from './v3_dim_dados.js'
let passivas = null
try { passivas = await import('./passivas.js') } catch {}
let runas = null
try { runas = await import('./v3_runas.js') } catch {}

const AQUI = dirname(fileURLToPath(import.meta.url)), DADOS = join(AQUI, '..', 'dados')
const ARQ = join(DADOS, 'dimensoes.json'), ARQ_GRUPOS = join(DADOS, 'grupos.json')
const L = '━━━━━━━━━━━━━━━━━━'
const DIM = { k0: 0.0145, kS: 0.003, kBoss: 0.06, cooldown: 10 * 60000, porDia: 5, salas: 10, pocoes: 3, cura: 0.35, rodadasSala: 45, hpMin: 0.5 }
const SD = { horas: [9, 15, 23], duracao: 90 * 60000, espera: 4 * 60000, vidaMin: 0.25, ataquesEsperados: 12, fator: 0.7, defFuria: 0.12, minimo: 400000 }
registrarDimItens()
function registrarDimItens() { try { registrarDim(ITENS, {}) } catch {} }

const fmt = (n) => Math.round(Number(n) || 0).toLocaleString('pt-BR')
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1))
const br = () => new Date(Date.now() - 3 * 3600000)
const diaBR = () => br().toISOString().slice(0, 10)
const barra = (a, m, t = 12) => { const n = Math.max(0, Math.min(t, Math.round((a / (m || 1)) * t))); return '█'.repeat(n) + '░'.repeat(t - n) }
const medalha = (i) => ['🥇', '🥈', '🥉'][i] || `${i + 1}º`
const tempo = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60); return h ? `${h}h ${m}min` : m ? `${m}min ${s % 60}s` : `${s}s` }
const nomeItem = (k) => (ITENS[k] ? `${ITENS[k].emoji || ''} ${ITENS[k].nome}` : k)
const nomeDe = (id) => buscarJogador(id)?.nome || '???'
const sa = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
function darItem(j, k, q) { if (!ITENS[k] || q <= 0) return null; j.inventario ??= {}; j.inventario[k] = (j.inventario[k] || 0) + q; return `${nomeItem(k)}${q > 1 ? ` x${q}` : ''}` }
function darTitulo(j, t) { j.titulosExtra ??= []; if (!j.titulosExtra.includes(t)) j.titulosExtra.push(t) }
function darRunaNivel(j, tier) { if (!runas?.darRuna) return null; const ts = Object.keys(runas.TIPOS); return runas.darRuna(j, ts[rnd(0, ts.length - 1)], tier) }
const tem = (j, k) => (j.inventario?.[k] || 0)
const equipado = (j, k) => Object.values(j.equip || {}).includes(k)

// ---------- estado ----------
let E = null
const ler = () => { if (E) return E; try { E = JSON.parse(fs.readFileSync(ARQ, 'utf8')) } catch { E = {} } E.jog ??= {}; E.senhor ??= { ativo: false }; E.slot ??= {}; E.ciclo ??= 0; return E }
const gravar = () => { try { fs.mkdirSync(DADOS, { recursive: true }); fs.writeFileSync(ARQ + '.tmp', JSON.stringify(E, null, 1)); fs.renameSync(ARQ + '.tmp', ARQ) } catch (e) { console.log('[dimensoes] gravar:', e?.message) } }
const grupoAlvo = () => { try { const g = JSON.parse(fs.readFileSync(ARQ_GRUPOS, 'utf8')); return g.chefes || g.principal || null } catch { return null } }
async function enviar(sock, texto) { const g = grupoAlvo(); if (!g || !sock) return false; try { await sock.sendMessage(g, { text: texto }); return true } catch (e) { console.log('[dimensoes] envio:', e?.message); return false } }
const P = (id) => { const e = ler(); const p = (e.jog[id] ??= { dia: '', entradas: 0, ult: 0, melhor: {}, clears: {}, polir: 0 }); if (p.dia !== diaBR()) { p.dia = diaBR(); p.entradas = 0; p.polir = 0 } return p }

// ---------- combate (mesma matematica da caca) ----------
function golpe(a, d) {
  const esq = Math.min(0.4, Math.max(0.03, 0.05 + (d.agi - a.agi) * 0.02))
  if (Math.random() < esq) return { dano: 0, esquivou: true, critico: false }
  let dano = Math.max(1, Math.round(a.atk - d.def * 0.5)); dano = Math.max(1, Math.round(dano * (0.85 + Math.random() * 0.3)))
  const critico = Math.random() < chanceCritico(a.agi); if (critico) dano *= 2
  return { dano, esquivou: false, critico }
}
const euDe = (j) => bonusSkill(j, { atk: j.ataque, def: j.defesa, agi: j.agilidade })
function montarSala(j, eu, d, s) {
  const boss = s === DIM.salas, base = MONSTROS_DIM.filter((m) => m.dim === d.id)[Math.min(8, s - 1)], M = d.mult
  const hp = Math.round(eu.atk * (boss ? 11 : 4 + 0.55 * s) * M)
  return {
    nome: boss ? SENHORES[d.id - 1].nome : base.nome, emoji: boss ? SENHORES[d.id - 1].emoji : base.emoji, boss, base,
    hp, hpMax: hp, atk: Math.round((j.hpMax || 100) * (boss ? DIM.kBoss : DIM.k0 + DIM.kS * s) * M + eu.def * 0.47), def: Math.round(eu.atk * 0.3), agi: Math.round((eu.agi || 10) * 0.9 + base.agi * 0.1),
  }
}
function lutarSala(j, eu, mon, run) {
  let r = 0
  while (run.hp > 0 && mon.hp > 0 && r < DIM.rodadasSala) {
    r++
    const euPrimeiro = eu.agi >= mon.agi
    for (const q of euPrimeiro ? ['eu', 'mon'] : ['mon', 'eu']) {
      if (run.hp <= 0 || mon.hp <= 0) break
      if (q === 'eu') {
        let g = golpe(eu, mon); try { g = passivas?.passivaAtaque ? passivas.passivaAtaque(j, g, mon) : g } catch {}
        mon.hp -= g.dano
      } else {
        let g = golpe(mon, eu); try { g = passivas?.passivaDefesa ? passivas.passivaDefesa(j, g) : g } catch {}
        run.hp -= g.dano
        if (run.hp > 0 && run.hp < j.hpMax * 0.4 && run.pocoes > 0) { run.pocoes--; run.hp = Math.min(j.hpMax, run.hp + Math.round(j.hpMax * (run.cura || DIM.cura))); run.usou++ }
      }
    }
  }
  return mon.hp <= 0
}
function armaDaClasse(j, n) { const k = armaChave(j.classe, n); return ITENS[k] ? k : null }
function darArmaDim(j, n) {
  const k = armaDaClasse(j, n); if (!k) return null
  if (tem(j, k) > 0 || equipado(j, k)) return `📦 (você já tem ${nomeItem(k)})`
  return darItem(j, k, 1)
}

// ---------- DIMENSAO ----------
function listaDims(j) {
  const p = P(j.id)
  return `🌀 *MASMORRA DE DIMENSÃO*\n${L}\n${DIMS.map((d) => { const lib = (j.nivel || 1) >= d.nivel; return `${lib ? d.emoji : '🔒'} *${d.id}. ${d.nome}* — Nv ${d.nivel}+${lib ? ` · melhor sala ${p.melhor[d.id] || 0}/${DIM.salas} · ${p.clears[d.id] || 0}x vencida` : ''}\n   ${d.tiers.length} arma(s) · drop: ${nomeItem(d.ess)}` }).join('\n')}\n${L}\n▶️ *!dimensao entrar N* — ${DIM.salas} salas, a última é o Senhor da dimensão\n🔨 *!dimensao forja* — forjar sua arma dimensional (13 tiers por classe)\n📖 *!dimensao armas* · 💎 *!dimensao polir* (pedra bruta → gemas)\n👑 *!senhor* — chefe mundial dimensional\n⏳ Entradas hoje: ${p.entradas}/${DIM.porDia} · espera ${DIM.cooldown / 60000} min`
}
async function entrar(j, n) {
  const d = DIMS[n - 1]; if (!d) return '⚠️ Dimensão inválida. Use *!dimensao entrar 1* até *6*.'
  if ((j.nivel || 1) < d.nivel) return `🔒 ${d.emoji} *${d.nome}* exige nível *${d.nivel}*.`
  const p = P(j.id)
  if (p.entradas >= DIM.porDia + (globalThis.__vipExtra ? globalThis.__vipExtra(j, 'dim') : 0)) return `⏳ Você já entrou ${DIM.porDia}x hoje. Volta à meia-noite (Brasília).`
  const falta = p.ult + DIM.cooldown - Date.now(); if (falta > 0) return `⏳ O portal está instável. Espere *${tempo(falta)}*.`
  if ((j.hp || 0) < (j.hpMax || 1) * DIM.hpMin) return `🩸 Entre com pelo menos ${DIM.hpMin * 100}% de vida (*!descansar* ou poção).`
  p.entradas++; p.ult = Date.now()
  const tal = (id) => (globalThis.__talento ? globalThis.__talento(j, id) : 0)
  const eu = euDe(j), run = { hp: j.hp, pocoes: DIM.pocoes + tal('S3'), usou: 0, cura: DIM.cura + 0.05 * tal('S4') }, mx = 1 + 0.04 * tal('S2'), cartas = []
  const linhas = [], ganhos = { xp: 0, ouro: 0, itens: {} }
  const soma = (k, q) => { ganhos.itens[k] = (ganhos.itens[k] || 0) + q }
  let venceu = 0, caiu = false
  for (let s = 1; s <= DIM.salas; s++) {
    const mon = montarSala(j, eu, d, s)
    const ok = lutarSala(j, eu, mon, run)
    if (!ok) { caiu = true; linhas.push(`💀 Sala ${s}: ${mon.emoji} *${mon.nome}* te derrotou.`); break }
    venceu = s
    { const cc = mon.boss ? (Math.random() < 0.35 ? globalThis.__cartaSenhor?.(j, d.id) : null) : globalThis.__cartaDrop?.(j, mon.base.nome, 0.05); if (cc) cartas.push(cc) }
    ganhos.xp += Math.round(mon.base.xp * 0.3 * (mon.boss ? 2 : 1)); ganhos.ouro += Math.round(mon.base.ouro * 0.4 * (mon.boss ? 3 : 1))
    soma('pedra_bruta', rnd(3, 6) * (mon.boss ? 2 : 1))
    if (Math.random() < 0.5) soma(matKey(mon.base.mat), rnd(1, mon.boss ? 4 : 2))
    if (Math.random() < 0.18) soma(d.ess, 1)
    linhas.push(`${mon.boss ? '👑' : '⚔️'} Sala ${s}: ${mon.emoji} ${mon.nome} ${mon.boss ? '— *SENHOR DERROTADO!*' : '✔️'}`)
  }
  j.hp = Math.max(1, caiu ? Math.round(j.hpMax * 0.1) : run.hp)
  const parcial = caiu ? 0.6 : 1
  const xp = Math.round(ganhos.xp * parcial * multXp(j) * mx), ouro = Math.round(ganhos.ouro * parcial * mx)
  j.xp = (j.xp || 0) + xp; j.ouro = (j.ouro || 0) + ouro
  const subiu = subirNiveis(j)
  const drops = []
  for (const [k, q] of Object.entries(ganhos.itens)) { const t = darItem(j, k, Math.max(1, Math.round(q * parcial))); if (t) drops.push(t) }
  p.melhor[d.id] = Math.max(p.melhor[d.id] || 0, venceu)
  const extra = []
  if (!caiu) {
    p.clears[d.id] = (p.clears[d.id] || 0) + 1
    const ess = rnd(5, 9) + Math.round(d.id * 1.5); const t1 = darItem(j, d.ess, ess); if (t1) extra.push(t1)
    const fr = darItem(j, 'fragmento_dimensional', rnd(1, 2)); if (fr) extra.push(fr)
    if (Math.random() < 0.12) { const n2 = d.tiers[Math.random() < 0.7 ? 0 : d.tiers.length - 1]; const a = darArmaDim(j, n2); if (a) extra.push('⚔️ ' + a) }
    if (Math.random() < 0.3) { const r = darRunaNivel(j, Math.min(5, 1 + Math.floor(d.id * 0.8))); if (r) extra.push('🔮 ' + r) }
    { const sp = globalThis.__setDrop?.(j, d.id, 0.1); if (sp) extra.push(sp) }
    if (p.clears[d.id] === 1) { darTitulo(j, `🌀 Conquistador: ${d.nome}`); extra.push(`🏅 Título *Conquistador: ${d.nome}*`) }
  }
  for (const cc of cartas) extra.push(cc)
  await salvar(); gravar()
  return `🌀 *${d.emoji} ${d.nome.toUpperCase()}*\n${L}\n${linhas.join('\n')}\n${L}\n${caiu ? `💀 *Você caiu na sala ${venceu + 1}.* (prêmio parcial 60%)` : '🏆 *DIMENSÃO CONQUISTADA!*'}${run.usou ? `\n🧪 Poções usadas: ${run.usou}/${DIM.pocoes}` : ''}\n✨ +${fmt(xp)} XP · 💰 +${fmt(ouro)}${subiu ? ` · 🌟 Nível ${j.nivel}!` : ''}\n${drops.length ? '🎁 ' + drops.join(', ') + '\n' : ''}${extra.length ? '🌟 ' + extra.join('\n🌟 ') + '\n' : ''}❤️ Vida: ${fmt(j.hp)}/${fmt(j.hpMax)} · entradas hoje: ${p.entradas}/${DIM.porDia}`
}

// ---------- FORJA ----------
function catalogoArmas(j) {
  const c = CLASSES_ARMA[j.classe]; if (!c) return '⚠️ Sua classe não tem armas dimensionais.'
  return `📖 *ARMAS DIMENSIONAIS — ${c[2].toUpperCase()}*\n${L}\n${TIERS_ARMA.map((t) => { const k = armaChave(j.classe, t.n), it = ITENS[k], dd = dimDoTier(t.n), co = custoForja(t); const marca = equipado(j, k) ? '✅' : tem(j, k) ? '📦' : (j.nivel || 1) >= t.nivel ? '🔨' : '🔒'; return `${marca} *${t.n}.* ${it.emoji} ${it.nome}\n    ⚔️ +${it.bonus}${it.int ? ` · INT +${it.int}` : ''} · Nv ${t.nivel} · ${dd.emoji} ${co.ess}x essência` }).join('\n')}\n${L}\n🔨 *!dimensao forja N* para forjar`
}
async function forja(j, args) {
  const n = parseInt(args?.[0]); const c = CLASSES_ARMA[j.classe]
  if (!c) return '⚠️ Sua classe não tem armas dimensionais.'
  if (!n) return `🔨 *FORJA DIMENSIONAL*\n${L}\nTroque essências, materiais e ouro por uma arma dimensional da sua classe.\nUso: *!dimensao forja N* (N = 1 a 13)\n${L}\n${TIERS_ARMA.map((t) => { const co = custoForja(t), dd = dimDoTier(t.n); return `*${t.n}.* +${t.bonus} Nv ${t.nivel} — ${co.ess}x ${dd.emoji}${ITENS[dd.ess].nome.split(' ').slice(-1)[0]} + ${co.mats} mats + ${fmt(co.ouro)}💰` }).join('\n')}\n${L}\n📖 *!dimensao armas* mostra os nomes`
  const t = TIERS_ARMA[n - 1]; if (!t) return '⚠️ Tier de 1 a 13.'
  const k = armaChave(j.classe, n); if (tem(j, k) > 0 || equipado(j, k)) return '⚠️ Você já tem essa arma.'
  if ((j.nivel || 1) < t.nivel) return `🔒 Essa arma exige nível *${t.nivel}*.`
  const dd = dimDoTier(n), co = custoForja(t), mats = MONSTROS_DIM.filter((m) => m.dim === dd.id).map((m) => matKey(m.mat))
  const totalMats = mats.reduce((s, k2) => s + tem(j, k2), 0)
  const falta = []
  if (tem(j, dd.ess) < co.ess) falta.push(`${nomeItem(dd.ess)} ${tem(j, dd.ess)}/${co.ess}`)
  if (totalMats < co.mats) falta.push(`materiais da ${dd.nome} ${totalMats}/${co.mats} (qualquer monstro dela)`)
  if ((j.ouro || 0) < co.ouro) falta.push(`💰 ${fmt(j.ouro)}/${fmt(co.ouro)}`)
  if (falta.length) return `⚠️ Falta:\n• ${falta.join('\n• ')}`
  j.inventario[dd.ess] -= co.ess; j.ouro -= co.ouro
  let resta = co.mats; for (const m of mats) { const q = Math.min(resta, tem(j, m)); if (q > 0) { j.inventario[m] -= q; resta -= q } if (!resta) break }
  darItem(j, k, 1); await salvar()
  return `🔨✨ *ARMA FORJADA!*\n${nomeItem(k)}\n⚔️ +${ITENS[k].bonus} · Nv ${t.nivel}\nEquipe com *!equipar ${k}*`
}
async function polir(j, args) {
  const p = P(j.id), q = Math.max(1, Math.min(20, parseInt(args?.[0]) || 1)), usado = q * 20
  if (tem(j, 'pedra_bruta') < usado) return `🪨 *POLIR PEDRAS*\n${L}\n20 Pedras Brutas → 1 gema (Rubi ou Safira, 2% Diamante Negro).\nVocê tem ${tem(j, 'pedra_bruta')} pedras. Uso: *!dimensao polir [1-20]* (limite 20x/dia)`
  if (p.polir + q > 20) return `⏳ Limite diário de polimentos: ${p.polir}/20.`
  j.inventario.pedra_bruta -= usado; p.polir += q
  const g = {}; for (let i = 0; i < q; i++) { const k = Math.random() < 0.02 ? 'diamante_negro' : Math.random() < 0.5 ? 'gema_rubi' : 'gema_safira'; g[k] = (g[k] || 0) + 1 }
  const t = Object.entries(g).map(([k, v]) => darItem(j, k, v)).join(', ')
  await salvar(); gravar(); return `💎 Você poliu ${usado} Pedras Brutas e obteve: ${t}`
}
async function cmdDimensao({ id, args }) {
  const a = sa(args?.[0])
  if (a === 'admin') return cmdAdmin({ id, args: args.slice(1) })
  const j = buscarJogador(id); if (!j) return '⚠️ Você ainda não tem personagem. Crie com *!criar SeuNome*'
  j.id ??= id
  if (a === 'entrar' || a === 'ir') return entrar(j, parseInt(args?.[1]))
  if (a === 'forja' || a === 'forjar') return forja(j, args.slice(1))
  if (a === 'armas' || a === 'catalogo') return catalogoArmas(j)
  if (a === 'polir') return polir(j, args.slice(1))
  return listaDims(j)
}

// ---------- SENHORES (chefe mundial) ----------
const danoDe = (j) => { const eu = euDe(j); return Math.max(5, Math.round((eu.atk * 5 + (j.nivel || 1) * 2) * (0.85 + Math.random() * 0.3))) }
const ativos = (nMin) => todosJogadores().filter((j) => j && !j.banido && (j.nivel || 1) >= nMin && Date.now() - (j.ultimaCaca || 0) < 7 * 86400000)
function vidaPara(S) { let tot = 0; for (const j of ativos(S.nivelMin)) tot += danoDe(j) * SD.ataquesEsperados; return Math.max(SD.minimo * S.dim, Math.round(tot * SD.fator)) }
function spawnSenhor(sock, dim, forcado) {
  const S = SENHORES[(dim || 1) - 1], e = ler(), vida = vidaPara(S)
  e.senhor = { ativo: true, dim: S.dim, nome: S.nome, vida, vidaMax: vida, dano: {}, ult: {}, ini: Date.now(), fim: Date.now() + SD.duracao, forcado: !!forcado }; gravar()
  if (sock) enviar(sock, `${S.emoji}🌀 *${S.nome.toUpperCase()}* 🌀${S.emoji}\n${L}\nUma fenda se abriu e o Senhor da ${DIMS[S.dim - 1].nome} invadiu o mundo!\n❤️ Vida: *${fmt(vida)}* (cresce com o poder do servidor)\n⚔️ Nível mínimo ${S.nivelMin} · ataque a cada ${SD.espera / 60000} min · dura ${SD.duracao / 60000} min\n🎁 Todos que baterem ganham prêmios, o MVP leva a arma dimensional!\n${L}\n▶️ *!senhor atacar* · 📊 *!senhor*\nCHEFE MUNDIAL APARECEU! Derrubem-no!`)
  return e.senhor
}
async function cmdSenhor({ id, args }) {
  const a = sa(args?.[0]), e = ler(), K = e.senhor
  const j = buscarJogador(id); if (!j) return '⚠️ Você ainda não tem personagem. Crie com *!criar SeuNome*'
  if (!K.ativo) { const prox = proximoSlot(); return `🌀 Nenhum Senhor Dimensional está ativo.${K.fim === 'derrotado' ? `\n✅ O último (${K.nome}) foi derrotado.` : K.fim === 'fugiu' ? `\n💨 O último (${K.nome}) fugiu.` : ''}\n⏰ Próxima fenda: *${String(prox).padStart(2, '0')}h* (horário de Brasília) · ${SD.horas.map((h) => h + 'h').join(' / ')}` }
  const S = SENHORES[K.dim - 1], rk = Object.entries(K.dano).sort((x, y) => y[1] - x[1])
  if (a === 'ranking' || a === 'top') return `🏆 *RANKING — ${K.nome}*\n${L}\n${rk.slice(0, 10).map(([i, d], n) => `${medalha(n)} ${nomeDe(i)} — ${fmt(d)}`).join('\n') || '_ninguém bateu ainda_'}`
  if (a !== 'atacar' && a !== 'bater' && a !== 'a') {
    const pct = K.vida / K.vidaMax
    return `${S.emoji} *${K.nome.toUpperCase()}* ${pct < 0.4 ? '🔥 (ENFURECIDO)' : ''}\n${L}\n❤️ [${barra(K.vida, K.vidaMax)}] ${Math.ceil(pct * 100)}%\n${fmt(K.vida)} / ${fmt(K.vidaMax)}\n⏳ Some em *${tempo(K.fim - Date.now())}*\n${L}\n🏆 Top 3: ${rk.slice(0, 3).map(([i, d], n) => `${medalha(n)} ${nomeDe(i)} (${fmt(d)})`).join(' · ') || '—'}\n👤 Seu dano: ${fmt(K.dano[id] || 0)}\n▶️ *!senhor atacar* · 🏆 *!senhor ranking*`
  }
  j.id ??= id
  if ((j.nivel || 1) < S.nivelMin) return `🔒 Nível mínimo *${S.nivelMin}* para enfrentar ${S.nome}.`
  if ((j.hp || 0) < (j.hpMax || 1) * SD.vidaMin) return `🩸 Vida abaixo de ${SD.vidaMin * 100}%. Use *!descansar* ou uma poção.`
  const falta = (K.ult[id] || 0) + SD.espera - Date.now(); if (falta > 0) return `⏳ Espere *${tempo(falta)}* para atacar de novo.`
  K.ult[id] = Date.now()
  let dano = Math.round(danoDe(j) * (1 + 0.04 * (globalThis.__talento ? globalThis.__talento(j, 'S1') : 0))); const furia = K.vida / K.vidaMax < 0.4; if (furia) dano = Math.round(dano * (1 - SD.defFuria))
  const crit = Math.random() < 0.12; if (crit) dano = Math.round(dano * 1.6)
  dano = Math.min(dano, K.vida); K.vida -= dano; K.dano[id] = (K.dano[id] || 0) + dano
  const recuo = Math.round((j.hpMax || 100) * (0.04 + Math.random() * 0.05) * (furia ? 1.5 : 1)); j.hp = Math.max(1, (j.hp || 0) - recuo)
  const xp = Math.round(xpParaProximoNivel(Math.min(j.nivel || 1, 199)) * 0.004 * multXp(j)); j.xp = (j.xp || 0) + xp; subirNiveis(j)
  if (Math.random() < 0.35) darItem(j, DIMS[K.dim - 1].ess, 1)
  await salvar(); gravar()
  let msg = `${S.emoji} *${K.nome.split(',')[0].toUpperCase()}*\n${L}\n${S.falas[rnd(0, S.falas.length - 1)]}\n⚔️ Você causou *${fmt(dano)}*${crit ? ' 💥 CRÍTICO!' : ''}\n🩸 Contra-ataque: -${fmt(recuo)} vida\n✨ +${fmt(xp)} XP\n${L}\n❤️ [${barra(K.vida, K.vidaMax)}] ${Math.ceil((K.vida / K.vidaMax) * 100)}%`
  if (K.vida <= 0) msg += '\n\n' + (await senhorDerrotado(globalThis.__dimSock))
  return msg
}
async function senhorDerrotado(sock) {
  const K = ler().senhor; if (!K.ativo) return ''
  K.ativo = false; K.fim = 'derrotado'
  const S = SENHORES[K.dim - 1], d = DIMS[K.dim - 1], rk = Object.entries(K.dano).sort((x, y) => y[1] - x[1]), tot = rk.reduce((s, [, v]) => s + v, 0) || 1
  const mes = `${String(br().getUTCMonth() + 1).padStart(2, '0')}/${br().getUTCFullYear()}`
  for (let i = 0; i < rk.length; i++) {
    const [id, dn] = rk[i], j = buscarJogador(id); if (!j) continue
    const parte = dn / tot, ouro = Math.round(10000 + (j.nivel || 1) * 150 + parte * 500000 * K.dim)
    j.ouro = (j.ouro || 0) + ouro
    darItem(j, d.ess, 6 + Math.round(parte * 30) + K.dim * 2); darItem(j, 'pedra_bruta', rnd(10, 25)); darItem(j, 'fragmento_dimensional', rnd(1, 3))
    for (const m of MONSTROS_DIM.filter((x) => x.dim === K.dim)) if (Math.random() < 0.25) darItem(j, matKey(m.mat), rnd(1, 2))
    if (Math.random() < 0.4) darRunaNivel(j, Math.min(5, 1 + Math.floor(K.dim * 0.8)))
    darTitulo(j, `⚔️ Caçador de Senhores (${mes})`)
    try { if (i === 0 || Math.random() < 0.6) globalThis.__cartaSenhor?.(j, K.dim); globalThis.__setDrop?.(j, K.dim, i === 0 ? 1 : i < 3 ? 0.4 : 0.1) } catch {}
    if (i === 0) { darItem(j, 'ficha_gashapon', 3); const a = darArmaDim(j, S.tier); if (a) j._ultArmaSD = a; darTitulo(j, `👑 Matador de ${K.nome.split(',')[0]}`) }
    else if (i < 3 && Math.random() < 0.5) darArmaDim(j, Math.max(1, S.tier - 1))
    else if (i < 10 && Math.random() < 0.15) darArmaDim(j, Math.max(1, S.tier - 2))
  }
  await salvar(); gravar()
  const txt = `${S.emoji}✨ *${K.nome.toUpperCase()} FOI DERROTADO!* ✨\n${L}\nTodos que bateram ganharam prêmios, essências e o título *Caçador de Senhores*.\n${L}\n🏆 *Top dano*\n${rk.slice(0, 5).map(([i, v], n) => `${medalha(n)} ${nomeDe(i)} — ${fmt(v)}`).join('\n')}\n${L}\n👑 O MVP *${rk[0] ? nomeDe(rk[0][0]) : '?'}* levou a arma dimensional *tier ${S.tier}*!\nO CHEFE CAIU!`
  if (sock) enviar(sock, txt)
  return `${S.emoji} *${K.nome.split(',')[0].toUpperCase()} DERROTADO!* Seus prêmios já estão na mochila.`
}
async function senhorFim(sock) {
  const K = ler().senhor
  if (K.ativo && Date.now() > K.fim) {
    K.ativo = false; K.fim = 'fugiu'; gravar()
    enviar(sock, `💨 *${K.nome}* voltou para a fenda com ${Math.ceil((K.vida / K.vidaMax) * 100)}% de vida... Quem bateu ganha uma consolação.`)
    for (const [id] of Object.entries(K.dano || {})) { const j = buscarJogador(id); if (j) { j.ouro = (j.ouro || 0) + 6000 + (j.nivel || 1) * 60; darItem(j, DIMS[K.dim - 1].ess, 3); darItem(j, 'pedra_bruta', 8) } }
    await salvar()
  }
}
function proximoSlot() { const h = br().getUTCHours(); return SD.horas.find((x) => x > h) ?? SD.horas[0] }
async function agendar(sock) {
  const e = ler(), b = br(), h = b.getUTCHours()
  if (e.senhor.ativo) return
  const slotAtual = SD.horas.filter((x) => x <= h).pop(); if (slotAtual === undefined) return
  const chave = `${diaBR()}|${slotAtual}`; if (e.slot[chave]) return
  if (b.getUTCMinutes() > 30) { e.slot[chave] = 'perdido'; gravar(); return }   // ficou fora do ar: nao nasce atrasado
  e.slot[chave] = 'ok'
  for (const k of Object.keys(e.slot)) if (!k.startsWith(diaBR())) delete e.slot[k]
  // escolhe o proximo senhor do ciclo que tenha pelo menos 1 jogador apto
  for (let t = 0; t < 6; t++) { const dim = ((e.ciclo + t) % 6) + 1; if (ativos(SENHORES[dim - 1].nivelMin).length) { e.ciclo = dim % 6; spawnSenhor(sock, dim, false); return } }
  gravar()
}

// ---------- admin ----------
async function cmdAdmin({ id, args }) {
  if (!ehAdmin(id)) return '⛔ Só administradores.'
  const a = sa(args?.[0]), e = ler()
  if (a === 'spawn') { const n = parseInt(args?.[1]) || rnd(1, 6); if (!SENHORES[n - 1]) return '⚠️ Use: *!dimadmin spawn 1-6*'; const s = spawnSenhor(globalThis.__dimSock, n, true); return `${SENHORES[n - 1].emoji} ${s.nome} invocado com ${fmt(s.vida)} de vida.` }
  if (a === 'cancelar') { e.senhor = { ativo: false, fim: 'cancelado', nome: e.senhor.nome }; gravar(); return '🚫 Senhor dimensional cancelado.' }
  if (a === 'resetar') { const nome = sa((args || []).slice(1).join(' ')); const j = todosJogadores().find((x) => sa(x.nome) === nome); if (!j) return '⚠️ Jogador não encontrado. Use *!dimadmin resetar NOME*'; delete e.jog[j.id]; gravar(); return `♻️ Limites da dimensão de ${j.nome} zerados.` }
  return `🛠️ *ADMIN DIMENSÕES*\n*!dimadmin spawn 1-6* · *cancelar* · *resetar NOME*`
}

// ---------- ligacao ----------
let ocupado = false
export async function tick(sock) { if (ocupado) return; ocupado = true; try { ler(); await senhorFim(sock); await agendar(sock) } catch (e) { console.log('[dimensoes] tick:', e?.message) } finally { ocupado = false } }
const feitos = new WeakSet()
export function hookDimensoes(sock) {
  try {
    if (!sock || feitos.has(sock)) return false; feitos.add(sock); globalThis.__dimSock = sock
    if (globalThis.__dimTimer) clearInterval(globalThis.__dimTimer)
    globalThis.__dimTimer = setInterval(() => tick(sock), 60000); globalThis.__dimTimer.unref?.()
    setTimeout(() => tick(sock), 20000).unref?.()
  } catch (e) { console.log('[dimensoes] hook:', e?.message) }
  return false
}
export function instalarDimensoes(COMANDOS) {
  for (const n of ['!dimensao', '!dimensão', '!dim', '!dimensoes']) COMANDOS[n] = cmdDimensao
  for (const n of ['!senhor', '!sd', '!senhores']) COMANDOS[n] = cmdSenhor
  COMANDOS['!dimadmin'] = cmdAdmin
}
export const _t = { cmdDimensao, cmdSenhor, entrar, montarSala, lutarSala, spawnSenhor, senhorDerrotado, tick, agendar, ler, euDe, DIM, SD, reset() { E = null } }
