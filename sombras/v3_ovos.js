// MDS OVOS - sistema de ovos de pet reativado (5 raridades, incubadora, fusao) + RINHA DE PETS (duelo entre jogadores).
//  !ovo                 seus ovos e a incubadora        !ovo ninho         ovo gratis do dia (sequencia de dias da bonus)
//  !ovo incubar [rar]   coloca um ovo para chocar        !ovo chocar        abre os ovos prontos (tambem: !pet chocar, !chocar)
//  !ovo acelerar        gasta ouro para encurtar         !ovo fundir [rar]  4 ovos iguais viram 1 da proxima raridade
//  !ovo pets            pets que saem de cada ovo        !rinha NOME        duelo de pets (!rinha ranking)
import { buscarJogador, salvar, todosJogadores } from './banco.js'
import { ITENS } from './loja.js'
import { PETS, bonusPet, MAX } from './pets.js'
import './pets3.js'

const L = '━━━━━━━━━━━━━━━━━━'
const fmt = (n) => Math.round(Number(n) || 0).toLocaleString('pt-BR')
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1))
const hoje = () => new Date(Date.now() - 3 * 3600000).toISOString().slice(0, 10)
const dur = (ms) => { const m = Math.ceil(Math.max(0, ms) / 60000); return m >= 60 ? `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}` : `${m}min` }

const R = {
  comum:    { item: 'ovo_pet_comum',    nome: 'Ovo Comum',    emoji: '🥚', min: 30,   cor: '⚪', acel: 3000,  brilho: 0.03 },
  raro:     { item: 'ovo_pet_raro',     nome: 'Ovo Raro',     emoji: '🥚', min: 120,  cor: '🔵', acel: 6000,  brilho: 0.03 },
  epico:    { item: 'ovo_pet_epico',    nome: 'Ovo Épico',    emoji: '🥚', min: 300,  cor: '🟣', acel: 12000, brilho: 0.04 },
  lendario: { item: 'ovo_pet_lendario', nome: 'Ovo Lendário', emoji: '🥚', min: 600,  cor: '🟡', acel: 25000, brilho: 0.05 },
  mitico:   { item: 'ovo_pet_mitico',   nome: 'Ovo Mítico',   emoji: '🥚', min: 1200, cor: '🔴', acel: 50000, brilho: 0.06 },
}
const ORDEM = Object.keys(R)
const POOL = {
  comum: ['coruja', 'javali', 'tatu'],
  raro: ['pantera', 'rinoceronte', 'aguia', 'escorpiao', 'crocodilo', 'raposa'],
  epico: ['tigre', 'golempet', 'quimera', 'fenixnegra', 'behemoth', 'leviata'],
  lendario: ['grifodourado', 'colossoancestral', 'fenixsolar'],
  mitico: ['dragaoancestral', 'cerberoabissal', 'kirin'],
}
const NOVOS = {
  coruja:   { nome: 'Coruja Noturna [Comum]',     emoji: '🦉', campo: 'agi',   rotulo: '💨 Agilidade', por: 3, preco: 0, nivel: 1 },
  javali:   { nome: 'Javali Selvagem [Comum]',    emoji: '🐗', campo: 'atk',   rotulo: '⚔️ Ataque',    por: 3, preco: 0, nivel: 1 },
  tatu:     { nome: 'Tatu de Ferro [Comum]',      emoji: '🦔', campo: 'def',   rotulo: '🛡️ Defesa',    por: 3, preco: 0, nivel: 1 },
  grifodourado:     { nome: 'Grifo Dourado [Lendário]',     emoji: '🦚', campo: 'atk',   rotulo: '⚔️ Ataque',    por: 9, preco: 0, nivel: 1 },
  colossoancestral: { nome: 'Colosso Ancestral [Lendário]', emoji: '🗿', campo: 'def',   rotulo: '🛡️ Defesa',    por: 9, preco: 0, nivel: 1 },
  fenixsolar:       { nome: 'Fênix Solar [Lendário]',       emoji: '☀️', campo: 'todos', rotulo: '✨ Tudo',       por: 4, preco: 0, nivel: 1 },
  dragaoancestral:  { nome: 'Dragão Ancestral [Mítico]',    emoji: '🐲', campo: 'todos', rotulo: '✨ Tudo',       por: 5, preco: 0, nivel: 1 },
  cerberoabissal:   { nome: 'Cérbero Abissal [Mítico]',     emoji: '👹', campo: 'atk',   rotulo: '⚔️ Ataque',    por: 10, preco: 0, nivel: 1 },
  kirin:            { nome: 'Kirin Celestial [Mítico]',     emoji: '🦌', campo: 'agi',   rotulo: '💨 Agilidade', por: 10, preco: 0, nivel: 1 },
}
for (const [k, v] of Object.entries(NOVOS)) if (!PETS[k]) PETS[k] = v
for (const r of Object.values(R)) ITENS[r.item] ??= { nome: r.nome + ' de Pet', emoji: r.emoji, tipo: 'material', bonus: 0, preco: 0, nivel: 1, exclusivo: true }

const O = (j) => { j.ovos ??= {}; j.ovos.inc ??= []; j.ovos.ninho ??= { dia: '', seq: 0 }; j.ovos.cont ??= { dia: '', rinha: 0, contra: {} }; j.ovos.total ??= 0; return j.ovos }
const qtd = (j, r) => (j.inventario?.[R[r].item] || 0)
const dar = (j, r, n = 1) => { j.inventario ??= {}; j.inventario[R[r].item] = (j.inventario[R[r].item] || 0) + n }
const slots = (j) => 2 + (j.vipAte > Date.now() ? 1 : 0) + ((j.nivel || 0) >= 100 ? 1 : 0)
const tem = (j, k) => (j.pet && j.pet.tipo === k) ? j.pet.nivel : (j.petsGuardados?.[k] || 0)

function daPet(j, k, nivel) {
  const antes = tem(j, k)
  if (antes) {
    if (antes >= MAX) return { dup: true, max: true }
    const novo = Math.min(MAX, antes + 2)
    if (j.pet && j.pet.tipo === k) j.pet.nivel = novo; else j.petsGuardados[k] = novo
    return { dup: true, de: antes, para: novo }
  }
  j.petsGuardados ??= {}
  if (!j.pet) j.pet = { tipo: k, nivel }; else j.petsGuardados[k] = nivel
  return { dup: false }
}

function abrir(j, ovo) {
  const r = ovo.r, k = POOL[r][rnd(0, POOL[r].length - 1)], p = PETS[k]
  const brilho = Math.random() < R[r].brilho
  const res = daPet(j, k, brilho ? 5 : 1)
  let txt = `${R[r].cor} ${p.emoji} *${p.nome}*${brilho ? ' ✨ BRILHANTE (já nasceu nv 5!)' : ''}`
  if (res.dup) {
    if (res.max) { j.inventario ??= {}; if (ITENS.poeira_gashapon) j.inventario.poeira_gashapon = (j.inventario.poeira_gashapon || 0) + 2; txt += `\n   ♻️ Já tinha no nível máximo → +2 poeira` }
    else txt += `\n   ♻️ Você já tinha: subiu de nv ${res.de} para nv ${res.para}!`
  } else txt += `\n   ${p.rotulo} +${p.por}/nível${j.pet?.tipo === k ? ' · já está te acompanhando!' : ' · guardado (use !pet trocar ' + k + ')'}`
  if (brilho) { j.titulosExtra ??= []; if (!j.titulosExtra.includes('✨ Chocador de Brilhantes')) j.titulosExtra.push('✨ Chocador de Brilhantes') }
  return txt
}

function lista(j) {
  const o = O(j), ag = Date.now()
  const meus = ORDEM.filter((r) => qtd(j, r) > 0).map((r) => `${R[r].cor} ${R[r].nome} x${qtd(j, r)}`)
  const inc = o.inc.map((e, i) => `  ${i + 1}. ${R[e.r].cor} ${R[e.r].nome} — ${e.fim <= ag ? '✅ *PRONTO!*' : '⏳ ' + dur(e.fim - ag)}`)
  while (inc.length < slots(j)) inc.push(`  ${inc.length + 1}. _vaga livre_`)
  return `🥚 *OVOS DE PET*\n${L}\n${meus.join('\n') || '_Você não tem ovos._'}\n${L}\n🔥 *Incubadora* (${slots(j)} vagas)\n${inc.join('\n')}\n${L}\n` +
    `🎁 *!ovo ninho* — ovo grátis do dia (sequência: ${o.ninho.seq})\n🔥 *!ovo incubar [raridade]* · ✅ *!ovo chocar* · ⚡ *!ovo acelerar*\n🔀 *!ovo fundir [raridade]* (4 iguais → 1 melhor) · 📖 *!ovo pets*\n` +
    `💡 Ovos caem ao caçar, nas masmorras e na Rinha. Cada caçada e masmorra encurta a incubação!`
}

async function cmdOvo({ id, args }) {
  const j = buscarJogador(id); if (!j) return '⚠️ Você precisa ter personagem. Crie com *!criar SeuNome*'
  j.id ??= id; const o = O(j), sub = String(args?.[0] || '').toLowerCase(), ag = Date.now()
  const rar = (t) => { t = String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); return ORDEM.find((r) => r.startsWith(t) && t.length >= 2) }

  if (sub === 'ninho') {
    const h = hoje(), ontem = new Date(Date.parse(h) - 86400000).toISOString().slice(0, 10)
    if (o.ninho.dia === h) return '🪺 Você já pegou o ovo de hoje. Volte amanhã!'
    o.ninho.seq = o.ninho.dia === ontem ? o.ninho.seq + 1 : 1; o.ninho.dia = h
    let r = 'comum', extra = ''
    if (o.ninho.seq % 30 === 0) { r = 'lendario'; extra = ' 🎊 30 DIAS SEGUIDOS!' } else if (o.ninho.seq % 7 === 0) { r = 'raro'; extra = ' 🎉 7 dias seguidos!' }
    dar(j, r); await salvar()
    return `🪺 *NINHO DO DIA*\n${L}\nVocê achou ${R[r].cor} *${R[r].nome}*!${extra}\n🔥 Sequência: ${o.ninho.seq} dia(s)\n_Dia 7 = ovo raro · dia 30 = ovo lendário._\nIncube com *!ovo incubar ${r}*`
  }

  if (sub === 'incubar') {
    if (o.inc.length >= slots(j)) return `⚠️ Incubadora cheia (${slots(j)} vagas). Abra os prontos com *!ovo chocar*.`
    let r = rar(args[1]); if (!r) r = ORDEM.slice().reverse().find((x) => qtd(j, x) > 0)
    if (!r) return '⚠️ Você não tem ovos. Pegue o grátis com *!ovo ninho* ou cace monstros.'
    if (qtd(j, r) < 1) return `⚠️ Você não tem ${R[r].nome}.`
    j.inventario[R[r].item]--; if (!j.inventario[R[r].item]) delete j.inventario[R[r].item]
    o.inc.push({ r, fim: ag + R[r].min * 60000 }); await salvar()
    return `🔥 ${R[r].cor} *${R[r].nome}* na incubadora!\n⏳ Choca em *${dur(R[r].min * 60000)}* (cace e entre em masmorras para acelerar).`
  }

  if (sub === 'chocar' || sub === 'abrir' || sub === 'coletar') return await chocar(j)

  if (sub === 'acelerar') {
    const e = o.inc.filter((x) => x.fim > ag).sort((a, b) => a.fim - b.fim)[0]
    if (!e) return '⚠️ Nenhum ovo está incubando.'
    const horas = Math.max(1, Math.ceil((e.fim - ag) / 3600000)), custo = horas * R[e.r].acel
    if ((j.ouro || 0) < custo) return `⚠️ Acelerar o ${R[e.r].nome} (${dur(e.fim - ag)}) custa *${fmt(custo)}* ouro. Você tem ${fmt(j.ouro)}.`
    j.ouro -= custo; e.fim = ag; await salvar()
    return `⚡ ${R[e.r].cor} ${R[e.r].nome} está pronto! (💰 -${fmt(custo)})\nAbra com *!ovo chocar*.`
  }

  if (sub === 'fundir') {
    const r = rar(args[1]); if (!r || r === 'mitico') return `Use: *!ovo fundir comum|raro|epico|lendario* (4 ovos iguais viram 1 da raridade seguinte)`
    if (qtd(j, r) < 4) return `⚠️ Precisa de 4 ${R[r].nome} (você tem ${qtd(j, r)}).`
    const prox = ORDEM[ORDEM.indexOf(r) + 1]
    j.inventario[R[r].item] -= 4; if (!j.inventario[R[r].item]) delete j.inventario[R[r].item]
    const sorte = Math.random() < 0.08 && prox !== 'mitico'
    const fim = sorte ? ORDEM[ORDEM.indexOf(prox) + 1] : prox
    dar(j, fim); await salvar()
    return `🔀 *FUSÃO!*\n${L}\n4x ${R[r].nome} → ${R[fim].cor} *${R[fim].nome}*${sorte ? ' 🍀 SORTE: subiu duas raridades!' : ''}`
  }

  if (sub === 'pets' || sub === 'lista') {
    return `📖 *PETS DOS OVOS*\n${L}\n` + ORDEM.map((r) => `${R[r].cor} *${R[r].nome}* (${dur(R[r].min * 60000)})\n` + POOL[r].map((k) => `   ${PETS[k].emoji} ${PETS[k].nome} — ${PETS[k].rotulo} +${PETS[k].por}/nv`).join('\n')).join('\n') +
      `\n${L}\n✨ Brilhante (3–6%): nasce no nível 5.\n♻️ Repetido: +2 níveis no pet.`
  }
  return lista(j)
}

async function chocar(j) {
  const o = O(j), ag = Date.now()
  const prontos = o.inc.filter((e) => e.fim <= ag)
  if (!o.inc.length) return '⚠️ A incubadora está vazia. Use *!ovo incubar*.'
  if (!prontos.length) return `⏳ Nenhum ovo pronto ainda. O próximo choca em *${dur(Math.min(...o.inc.map((e) => e.fim)) - ag)}*.`
  o.inc = o.inc.filter((e) => e.fim > ag)
  const txt = prontos.map((e) => abrir(j, e)); o.total += prontos.length
  try { globalThis.__passePts?.(j, 3 * prontos.length) } catch {}
  await salvar()
  return `🐣 *OVOS CHOCARAM!*\n${L}\n${txt.join('\n\n')}`
}

// ---------- Drops e aceleracao (envolvem comandos existentes) ----------
const kills = (j) => Object.values(j.bestiario || {}).reduce((s, r) => s + (Number(r?.kills) || 0), 0)
const ACEL = { '!cacar': 2, '!dungeon': 6, '!dg': 6, '!torre': 6, '!expedicao': 6, '!exp': 6, '!dimensao': 6, '!dim': 6, '!infinita': 6, '!inf': 6, '!senhor': 6, '!sd': 6, '!rinha': 3 }
const DROP = [['comum', 0.015, 1], ['raro', 0.003, 30], ['epico', 0.0007, 60], ['lendario', 0.00015, 100], ['mitico', 0.00004, 150]]
function envolver(COMANDOS) {
  for (const [nome, min] of Object.entries(ACEL)) {
    const orig = COMANDOS[nome]; if (typeof orig !== 'function' || orig.__ovo) continue
    COMANDOS[nome] = Object.assign(async (ctx) => {
      const j = buscarJogador(ctx.id), k0 = j ? kills(j) : 0
      const r = await orig(ctx)
      try {
        if (j) {
          const o = j.ovos
          if (o?.inc?.length) for (const e of o.inc) e.fim -= min * 60000
          if (nome === '!cacar') {
            const n = Math.min(12, kills(j) - k0), ganhos = []
            for (let i = 0; i < n; i++) for (const [r2, ch, nv] of DROP) if ((j.nivel || 0) >= nv && Math.random() < ch * (globalThis.__climaOvo || 1)) { dar(j, r2); ganhos.push(r2) }
            if (ganhos.length) {
              const t = `\n\n🥚 *Você encontrou ${ganhos.map((x) => R[x].cor + ' ' + R[x].nome).join(', ')}!* (!ovo incubar)`
              if (typeof r === 'string') return r + t
              if (r && typeof r.legenda === 'string') return { ...r, legenda: r.legenda + t }
            }
          }
        }
      } catch (e) { console.log('[ovos] erro:', e?.message) }
      return r
    }, { __ovo: true })
  }
  const pet = COMANDOS['!pet']
  if (typeof pet === 'function' && !pet.__ovo) COMANDOS['!pet'] = Object.assign(async (ctx) => {
    if (String(ctx.args?.[0] || '').toLowerCase() === 'chocar') return cmdOvo({ ...ctx, args: ['chocar'] })
    return pet(ctx)
  }, { __ovo: true })
}

// ---------- Rinha de pets ----------
const RINHA = { taxa: 1500, premio: 3000, porDia: 6, mesmo: 2 }
const poder = (j) => { const b = bonusPet(j); return b.atk + b.def + b.agi }
async function cmdRinha({ id, args }) {
  const j = buscarJogador(id); if (!j) return '⚠️ Você precisa ter personagem. Crie com *!criar SeuNome*'
  j.id ??= id; const o = O(j), a0 = String(args?.[0] || '').toLowerCase()
  if (a0 === 'ranking' || a0 === 'top') {
    const t = todosJogadores().filter((x) => x.ovos?.rinha?.pts > 0 || x.ovos?.rinha?.v > 0).sort((a, b) => b.ovos.rinha.pts - a.ovos.rinha.pts).slice(0, 10)
    return `🐾 *RANKING DA RINHA*\n${L}\n` + (t.map((x, i) => `${['🥇', '🥈', '🥉'][i] || (i + 1) + 'º'} ${x.nome} — ${x.ovos.rinha.pts} pts (${x.ovos.rinha.v}V/${x.ovos.rinha.d}D)`).join('\n') || '_Ninguém lutou ainda._')
  }
  o.rinha ??= { pts: 0, v: 0, d: 0 }
  if (!j.pet || !PETS[j.pet.tipo]) return '⚠️ Você precisa de um pet ativo para a Rinha. Veja *!pet*.'
  const nome = (args || []).join(' ').trim()
  if (!nome) { const p = PETS[j.pet.tipo]; return `🐾 *RINHA DE PETS*\n${L}\nSeu lutador: ${p.emoji} ${p.nome} nv ${j.pet.nivel} (poder ${poder(j)})\n🏆 ${o.rinha.pts} pts · ${o.rinha.v}V/${o.rinha.d}D\n${L}\nDesafie: *!rinha NomeDoJogador* (taxa 💰 ${fmt(RINHA.taxa)}, vitória paga ${fmt(RINHA.premio)})\n*!rinha ranking*\n_Treine o pet (!pet treinar) e troque por um melhor (!pet trocar)._` }
  const norm = (t) => String(t || '').normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '')
  const k = norm(nome), todos = todosJogadores().filter((x) => x.id !== id)
  const alvo = todos.find((x) => norm(x.nome) === k) || (todos.filter((x) => norm(x.nome).includes(k)).length === 1 ? todos.find((x) => norm(x.nome).includes(k)) : null)
  if (!alvo) return '⚠️ Jogador não encontrado (ou mais de um com esse nome). Use o nome do personagem.'
  if (!alvo.pet || !PETS[alvo.pet.tipo]) return `⚠️ ${alvo.nome} não tem pet ativo.`
  const h = hoje(); if (o.cont.dia !== h) o.cont = { dia: h, rinha: 0, contra: {} }
  if (o.cont.rinha >= RINHA.porDia) return `⚠️ Limite de ${RINHA.porDia} rinhas por dia.`
  if ((o.cont.contra[alvo.id] || 0) >= RINHA.mesmo) return `⚠️ Você já lutou ${RINHA.mesmo}x contra ${alvo.nome} hoje.`
  if ((j.ouro || 0) < RINHA.taxa) return `⚠️ A taxa é ${fmt(RINHA.taxa)} ouro.`
  j.ouro -= RINHA.taxa; o.cont.rinha++; o.cont.contra[alvo.id] = (o.cont.contra[alvo.id] || 0) + 1
  const pa = poder(j), pb = poder(alvo), fa = pa * (0.75 + Math.random() * 0.5) + j.pet.nivel, fb = pb * (0.75 + Math.random() * 0.5) + alvo.pet.nivel
  const A = PETS[j.pet.tipo], B = PETS[alvo.pet.tipo], venceu = fa >= fb
  let out = `🐾 *RINHA DE PETS*\n${L}\n${A.emoji} ${A.nome} nv ${j.pet.nivel} (${j.nome}) ⚔️ ${B.emoji} ${B.nome} nv ${alvo.pet.nivel} (${alvo.nome})\n💪 Poder ${fmt(pa)} × ${fmt(pb)}\n${L}\n`
  o.rinha ??= { pts: 0, v: 0, d: 0 }
  if (venceu) {
    o.rinha.v++; o.rinha.pts += pb > pa ? 3 : 2; j.ouro += RINHA.premio
    out += `🏆 *VITÓRIA!* +${fmt(RINHA.premio)} ouro (taxa devolvida em dobro)\n🏅 +${pb > pa ? 3 : 2} pts (${o.rinha.pts} total)`
    if (Math.random() < 0.08) { dar(j, 'comum'); out += `\n🥚 O pet achou um ${R.comum.nome}!` }
  } else { o.rinha.d++; o.rinha.pts = Math.max(0, o.rinha.pts - 1); out += `💀 *DERROTA.* -${fmt(RINHA.taxa)} ouro · -1 pt (${o.rinha.pts})\nTreine o pet e tente de novo!` }
  try { globalThis.__passePts?.(j, 1) } catch {}
  await salvar(); return out
}

export function instalarOvos(COMANDOS) {
  const f = cmdOvo
  for (const n of ['!ovo', '!ovos', '!incubadora']) COMANDOS[n] = f
  COMANDOS['!chocar'] = (ctx) => cmdOvo({ ...ctx, args: ['chocar'] })
  COMANDOS['!rinha'] = cmdRinha
  envolver(COMANDOS)
  for (const ms of [1500, 10000, 60000]) setTimeout(() => { try { envolver(COMANDOS) } catch {} }, ms).unref?.()
}
export const _t = { R, POOL, abrir, chocar, cmdRinha }
