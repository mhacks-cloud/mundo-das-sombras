// MDS VOID - chefe mundial de SEGUNDA a SEXTA, com 4 formas. !void  |  !void atacar  |  !atacarvoid
// Se ninguem derrubar ate sexta 23:59 (horario de Brasilia), ele DORME e so volta na proxima segunda com a vida cheia.
import { readFile, writeFile, rename, mkdir } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buscarJogador, todosJogadores, salvar } from './banco.js'
import './berkas.js' // garante que os itens do Berkas ja existem
import { bonusSkill } from './skills.js'
import { ITENS } from './loja.js'
import { multXp } from './xpbonus.js'
import { xpParaProximoNivel } from './config.js'
import { subirNiveis } from './dungeon.js'

// ===== AJUSTES (mexa so aqui) =====
const NIVEL_MIN = 50              // nivel pra atacar
const ESPERA_MS = 20 * 60 * 1000  // 20 min entre ataques de cada jogador
const VIDA_MIN = 0.3              // precisa de 30% de vida pra atacar
const ATAQUES_ESPERADOS = 30      // quantos ataques por jogador a vida do Void "aguenta" na semana (suba = vida maior)
const FATOR_VIDA = 1.0            // multiplicador final da vida (1.0 = so cai se a comunidade toda ajudar)
const VIDA_MINIMA = 600000        // piso da vida total, mesmo com poucos jogadores
const FORMAS = [
  { nome: 'Void Desperto',    emoji: '🌑', parte: 0.20, def: 0.00, golpe: 0.04, texto: 'Ele ainda está acordando... mas já dói.' },
  { nome: 'Void Devorador',   emoji: '🕳️', parte: 0.25, def: 0.10, golpe: 0.06, texto: 'Devora a vida de quem o ataca e se cura com isso.' },
  { nome: 'Void Corrompido',  emoji: '💜', parte: 0.25, def: 0.20, golpe: 0.09, texto: 'A corrupção reflete parte do seu dano e às vezes dissipa golpes.' },
  { nome: 'Void, o Fim de Tudo', emoji: '👁️‍🗨️', parte: 0.30, def: 0.30, golpe: 0.14, texto: 'Regenera com o tempo e solta o Golpe do Vazio.' },
]
const REGEN_HORA = 0.002          // forma 4 regenera 0,2% da vida dessa forma por hora

const L = '━━━━━━━━━━━━━━'
const MEDALHAS = ['🥇', '🥈', '🥉']
const fmt = (n) => Number(n || 0).toLocaleString('pt-BR')
const pct = (a, m) => (m > 0 ? Math.max(0, Math.min(100, (a / m) * 100)) : 0)
const barra = (a, m, t = 10) => { const c = Math.max(0, Math.min(t, Math.round((a / m) * t))); return '█'.repeat(c) + '░'.repeat(t - c) }
function tempo(ms) {
  const t = Math.max(0, Math.ceil(ms / 1000)), d = Math.floor(t / 86400), h = Math.floor((t % 86400) / 3600), m = Math.floor((t % 3600) / 60)
  if (d > 0) return `${d}d ${h}h`
  if (h > 0) return `${h}h ${m}min`
  return m > 0 ? `${m}min ${t % 60}s` : `${t}s`
}


// ===== EQUIPAMENTO DO VOID (MITICO) - so se faz evoluindo uma peca do BERKAS =====
// ajuste aqui os numeros (pra comparar: o equipamento Corrompido tem arma 900, armadura 720, elmo 300, colar 230, botas 2600)
const NIVEL_EQUIP = 120
const BONUS = { arma: 1800, armadura: 1400, elmo: 650, colar: 520, botas: 5200 }
const FATOR_CLASSE = 2.4
const INT_POR_BONUS = 0.65
const CLASSES_VOID = {
  guerreiro: ['Guerreiro', '⚔️', 'Espada do Vazio Eterno'], mago: ['Mago', '🔮', 'Cajado do Abismo Sem Fim'],
  assassino: ['Assassino', '🗡️', 'Adaga do Último Suspiro'], arqueiro: ['Arqueiro', '🏹', 'Arco da Estrela Morta'],
  paladino: ['Paladino', '🔨', 'Martelo do Fim da Luz'], ceifador: ['Ceifador', '🪓', 'Foice do Último Dia'],
  gladiador: ['Gladiador', '🔱', 'Tridente do Colapso'], estigio: ['Estígio', '🌑', 'Lâminas da Noite Absoluta'],
  laminasgemeas: ['Lâminas Gêmeas', '⚔️', 'Katanas do Eclipse'], sanguinario: ['Sanguinário', '🩸', 'Lâmina da Sede Infinita'],
  necromante: ['Necromante', '🦴', 'Varinha do Vazio Devorado'], bardo: ['Bardo', '🎻', 'Lira do Silêncio Final'],
}
const PECAS_VOID = {
  armadura: { nome: 'Armadura do Void [Mítico]', emoji: '🌌' },
  elmo: { nome: 'Elmo do Void [Mítico]', emoji: '🪖' },
  botas: { nome: 'Botas do Void [Mítico]', emoji: '🥾' },
  colar: { nome: 'Colar do Void [Mítico]', emoji: '📿' },
}
ITENS.fragmento_void ??= { nome: 'Fragmento do Void', emoji: '🌌', tipo: 'material', preco: 2500, nivel: 1 }
ITENS.coracao_void ??= { nome: 'Coração do Void', emoji: '🖤', tipo: 'material', preco: 40000, nivel: 1 }
for (const [c, [nome, emoji, nomeArma]] of Object.entries(CLASSES_VOID)) {
  const magico = c === 'mago' || c === 'necromante'
  ITENS['void_arma_' + c] ??= { nome: nomeArma + ' [Mítico]', emoji, tipo: 'arma', bonus: BONUS.arma, preco: 0, nivel: NIVEL_EQUIP, exclusivo: true, void: true, raridade: 'mitico', classe: c, classeNome: nome, fatorClasse: FATOR_CLASSE, ...(magico ? { magica: true, int: Math.round(BONUS.arma * INT_POR_BONUS) } : {}) }
}
for (const [slot, d] of Object.entries(PECAS_VOID)) ITENS['void_' + slot] ??= { nome: d.nome, emoji: d.emoji, tipo: slot, bonus: BONUS[slot], preco: 0, nivel: NIVEL_EQUIP, exclusivo: true, void: true, raridade: 'mitico' }

// receitas: peca do Berkas (a de nivel maior sai mais barata) + materiais -> peca do Void. [fragmentos, coracoes, outros, ouro]
const TIERS_BERKAS = [['esp', 'Especial', 1.0], ['mit', 'Mítico', 1.3], ['len', 'Lendário', 1.6]]
const RECEITAS = {
  elmo:     { frag: 30, cor: 0, extra: { diamante_negro: 5 }, ouro: 150000 },
  botas:    { frag: 30, cor: 0, extra: { diamante_negro: 5 }, ouro: 150000 },
  colar:    { frag: 45, cor: 1, extra: { diamante_negro: 8 }, ouro: 250000 },
  armadura: { frag: 60, cor: 1, extra: { diamante_negro: 10 }, ouro: 350000 },
  arma:     { frag: 90, cor: 2, extra: { diamante_negro: 15, estrela_caida: 3 }, ouro: 500000 },
}
const SLOT_ALIAS = { arma: 'arma', armas: 'arma', armadura: 'armadura', peitoral: 'armadura', elmo: 'elmo', capacete: 'elmo', botas: 'botas', bota: 'botas', colar: 'colar' }
const semAcento = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()
const jaTemItem = (j, k) => (j.inventario?.[k] || 0) > 0 || Object.values(j.equip || {}).includes(k)
const nomeIt = (k) => (ITENS[k] ? `${ITENS[k].emoji} ${ITENS[k].nome}` : k)
function origensBerkas(slot, classe) {
  if (slot === 'arma') return [{ chave: 'berkas_arma_' + classe, rotulo: 'Lendário', mult: 1.0 }]
  if (slot === 'colar') return [{ chave: 'berkas_colar', rotulo: 'Mítico', mult: 1.0 }]
  return TIERS_BERKAS.map(([t, rot, mult]) => ({ chave: `berkas_${t}_${slot}`, rotulo: rot, mult }))
}
function telaForja(j) {
  j.inventario ??= {}
  const lin = Object.entries(RECEITAS).map(([slot, r]) => {
    const alvo = slot === 'arma' ? 'void_arma_' + j.classe : 'void_' + slot
    const orig = origensBerkas(slot, j.classe).find((o) => jaTemItem(j, o.chave))
    return `${ITENS[alvo] ? ITENS[alvo].emoji : '❔'} *${slot}* → ${ITENS[alvo] ? ITENS[alvo].nome : '(sua classe não tem)'} (+${BONUS[slot]})\n   precisa: ${orig ? '✅ ' + nomeIt(orig.chave) : '❌ uma peça de Berkas'} · 🌌 ${Math.round(r.frag * (orig ? orig.mult : 1))} fragmentos${r.cor ? ` · 🖤 ${r.cor} coração` : ''}${Object.entries(r.extra).map(([k, q]) => ` · ${nomeIt(k)} x${q}`).join('')} · 💰 ${fmt(r.ouro)}`
  })
  return `🌌 *FORJA DO VOID*\n${L}\nTransforme uma peça do *Berkas* em uma peça *Mítica do Void* (muito mais forte). A peça do Berkas é consumida.\n${L}\n${lin.join('\n')}\n${L}\n🌌 Você tem: ${fmt(j.inventario.fragmento_void || 0)} fragmentos · 🖤 ${fmt(j.inventario.coracao_void || 0)} corações\nUse: *!void evoluir elmo* (ou arma, armadura, botas, colar)\nA peça de Berkas precisa estar na mochila (se estiver equipada, use *!desequipar* antes).\nFragmentos caem de cada forma do Void; corações só quando ele é derrotado.`
}
async function evoluir(j, slotTxt, tierTxt) {
  const slot = SLOT_ALIAS[semAcento(slotTxt)]
  if (!slot) return '⚠️ Qual peça? Use: *!void evoluir elmo* (arma, armadura, elmo, botas ou colar). Veja os custos em *!void forja*.'
  j.inventario ??= {}; j.equip ??= {}
  const alvo = slot === 'arma' ? 'void_arma_' + j.classe : 'void_' + slot
  if (!ITENS[alvo]) return '⚠️ Sua classe não tem arma do Void.'
  if (jaTemItem(j, alvo)) return `⚠️ Você já tem *${ITENS[alvo].nome}*.`
  const r = RECEITAS[slot]
  let origens = origensBerkas(slot, j.classe)
  const t = semAcento(tierTxt)
  if (t) { const f = origens.filter((o) => semAcento(o.rotulo).startsWith(t.slice(0, 3))); if (f.length) origens = f }
  const emInv = origens.filter((o) => (j.inventario[o.chave] || 0) > 0)
  const o = emInv[0]
  if (!o) {
    const equipada = origens.find((x) => Object.values(j.equip).includes(x.chave))
    return equipada ? `⚠️ Sua peça de Berkas está equipada. Use *!desequipar ${slot}* e tente de novo.` : `⚠️ Você precisa de uma peça de *Berkas* (${nomeIt(origens[0].chave)}) na mochila. Ela cai quando o Berkas morre no fim de semana.`
  }
  const frag = Math.round(r.frag * o.mult), falta = []
  const cheque = (k, q) => { const tem = j.inventario[k] || 0; if (tem < q) falta.push(`${nomeIt(k)}: ${fmt(tem)}/${fmt(q)}`) }
  cheque('fragmento_void', frag); if (r.cor) cheque('coracao_void', r.cor)
  for (const [k, q] of Object.entries(r.extra)) cheque(k, q)
  if ((j.ouro || 0) < r.ouro) falta.push(`💰 Ouro: ${fmt(j.ouro || 0)}/${fmt(r.ouro)}`)
  if (falta.length) return `⚠️ *Faltam materiais para forjar ${ITENS[alvo].nome}*\n${L}\n${falta.join('\n')}`
  const gasta = (k, q) => { j.inventario[k] -= q; if (j.inventario[k] <= 0) delete j.inventario[k] }
  gasta('fragmento_void', frag); if (r.cor) gasta('coracao_void', r.cor)
  for (const [k, q] of Object.entries(r.extra)) gasta(k, q)
  gasta(o.chave, 1); j.ouro -= r.ouro
  j.inventario[alvo] = 1
  await salvar()
  return `🌌✨ *EVOLUÇÃO DO VOID!*\n${L}\n${nomeIt(o.chave)}\n        ⬇️\n${nomeIt(alvo)}\n📈 Bônus: *+${BONUS[slot]}* · ${ITENS[alvo].classeNome ? 'exclusiva de ' + ITENS[alvo].classeNome : 'serve para todas as classes'} · Nível ${NIVEL_EQUIP}\n${L}\nEquipe com *!equipar ${slot === 'arma' ? 'arma' : slot}* (veja o nome em *!inventario*).`
}

// ===== tempo (horario de Brasilia, UTC-3) =====
const BR = 3 * 3600 * 1000, DIA = 86400 * 1000
function semanaBR(agora = Date.now()) {
  const d = new Date(agora - BR)
  const dow = (d.getUTCDay() + 6) % 7                       // 0 = segunda ... 6 = domingo
  const meiaNoite = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - dow * DIA
  const seg = meiaNoite + BR                                // segunda 00:00 (BR) em ms reais
  return { chave: new Date(meiaNoite).toISOString().slice(0, 10), seg, fim: seg + 5 * DIA - 1, proxima: seg + 7 * DIA, dow }
}

// ===== estado salvo em dados/void.json =====
const pasta = join(dirname(fileURLToPath(import.meta.url)), '..', 'dados')
const arquivo = join(pasta, 'void.json')
let estado = null, fila = Promise.resolve()
async function carregar() {
  if (estado) return
  try { estado = JSON.parse(await readFile(arquivo, 'utf8')) } catch { estado = { semana: null } }
}
function gravar() {
  fila = fila.then(async () => {
    await mkdir(pasta, { recursive: true })
    const tmp = arquivo + '.tmp'
    await writeFile(tmp, JSON.stringify(estado, null, 2), 'utf8')
    await rename(tmp, arquivo)
  }).catch((e) => console.log('[void] erro ao salvar:', e.message))
  return fila
}

// dano medio de um ataque do jogador (usado pra dimensionar a vida do Void)
function danoMedio(j) {
  const eu = bonusSkill(j, { atk: j.ataque, def: j.defesa, agi: j.agilidade })
  return Math.max(5, eu.atk * 5 + (j.nivel || 1) * 2)
}
function vidaDaSemana() {
  const jog = todosJogadores().filter((j) => (j.nivel || 1) >= NIVEL_MIN)
  const cap = jog.reduce((a, j) => a + danoMedio(j) * ATAQUES_ESPERADOS, 0)
  return Math.max(VIDA_MINIMA, Math.round(cap * FATOR_VIDA))
}
function novaSemana(w) {
  const total = vidaDaSemana()
  const hpMax = FORMAS.map((f) => Math.round(total * f.parte))
  estado = {
    semana: w.chave, inicio: w.seg, fim: w.fim, status: 'ativo', forma: 0,
    hpMax, hp: [...hpMax], total, dano: {}, danoForma: FORMAS.map(() => ({})), regenT: 0, ultimo: null, derrotadoEm: 0,
  }
}

async function garantir() {
  await carregar()
  const w = semanaBR(), agora = Date.now()
  if (estado.semana !== w.chave && w.dow <= 4) { novaSemana(w); await gravar() }
  if (estado.status === 'ativo' && agora > estado.fim) { estado.status = 'dormiu'; await gravar() }
  if (estado.status === 'ativo' && estado.forma === 3) {          // regeneracao da forma final
    if (!estado.regenT) estado.regenT = agora
    const h = (agora - estado.regenT) / 3600000
    if (h >= 0.05) {
      estado.hp[3] = Math.min(estado.hpMax[3], estado.hp[3] + Math.round(estado.hpMax[3] * REGEN_HORA * h))
      estado.regenT = agora
    }
  }
  return { w, agora }
}

// ===== telas =====
function totalVivo() { return estado.hp.reduce((a, b) => a + Math.max(0, b), 0) }
function linhaFormas() {
  return FORMAS.map((f, i) => {
    const fim = estado.hp[i] <= 0
    const atual = i === estado.forma && estado.status === 'ativo'
    const marca = fim ? '☠️' : atual ? '▶️' : '🔒'
    return `${marca} ${i + 1}ª ${f.emoji} *${f.nome}*${fim ? ' — derrotada' : atual ? `\n     ❤️ ${fmt(estado.hp[i])}/${fmt(estado.hpMax[i])} (${pct(estado.hp[i], estado.hpMax[i]).toFixed(1).replace('.', ',')}%)\n     [${barra(estado.hp[i], estado.hpMax[i])}]` : ''}`
  }).join('\n')
}
function top(meuId, n = 5) {
  const todos = Object.entries(estado.dano).sort((x, y) => y[1] - x[1])
  if (!todos.length) return '_Ninguém atacou ainda. Seja o primeiro!_'
  const lin = (pid, d, i) => { const p = buscarJogador(pid); return `${MEDALHAS[i] || `*${i + 1}º*`} ${p ? p.nome : '?'}${pid === meuId ? ' ◀ você' : ''} — 💥 ${fmt(d)}` }
  const r = todos.slice(0, n).map(([pid, d], i) => lin(pid, d, i))
  const pos = todos.findIndex(([pid]) => pid === meuId)
  if (pos >= n) r.push('⋯\n' + lin(todos[pos][0], todos[pos][1], pos))
  return r.join('\n')
}

async function status(id, j) {
  const { w, agora } = await garantir()
  const nome = '🌌 *VOID — O DEVORADOR DE MUNDOS*'
  if (!estado.semana) return `${nome}\n${L}\n😴 O Void dorme. Ele acorda na *segunda-feira 00h* (Brasília) com a vida cheia.`
  if (estado.status === 'derrotado') return `${nome}\n${L}\n💀 *O Void foi derrotado esta semana!*\n🏆 Golpe final: ${estado.ultimo || '?'}\n${linhaFormas()}\n${L}\n🏆 *MAIORES DANOS*\n${top(id)}\n${L}\n😴 Ele só volta na segunda-feira, daqui a ${tempo(w.proxima - agora)}.`
  if (estado.status === 'dormiu') return `${nome}\n${L}\n😴 *O Void adormeceu* — ninguém o derrubou a tempo e ele ainda tinha *${pct(totalVivo(), estado.total).toFixed(1).replace('.', ',')}%* da vida.\n${L}\n🏆 *MAIORES DANOS DA SEMANA*\n${top(id)}\n${L}\n⏰ Acorda na segunda-feira 00h (em ${tempo(w.proxima - agora)}).`
  const falta = (j?.ultimoVoid || 0) + ESPERA_MS - agora
  const f = FORMAS[estado.forma]
  return `${nome}\n${L}\n${f.emoji} Forma atual: *${estado.forma + 1}/4 — ${f.nome}*\n_${f.texto}_\n${L}\n${linhaFormas()}\n${L}\n` +
    `❤️ Vida total restante: *${pct(totalVivo(), estado.total).toFixed(1).replace('.', ',')}%*\n⏳ Ele dorme em *${tempo(estado.fim - agora)}* (sexta 23:59) se ninguém o derrubar\n👥 Combatentes: ${Object.keys(estado.dano).length}\n${L}\n` +
    `🏆 *MAIORES DANOS*\n${top(id)}\n${L}\nAtacar: *!void atacar* (a cada ${tempo(ESPERA_MS)})\nForja do Void (Berkas → Mítico): *!void forja*\n` +
    (j ? (falta > 0 ? `⏳ Seu próximo ataque em ${tempo(falta)}` : '✅ Você pode atacar agora!') : '')
}

// ===== recompensas =====
function darItem(j, k, q, ch, ganhos) {
  if (!ITENS[k] || Math.random() >= ch) return
  j.inventario ??= {}
  j.inventario[k] = (j.inventario[k] || 0) + q
  ganhos.push(`${ITENS[k].emoji} ${ITENS[k].nome}${q > 1 ? ` x${q}` : ''}`)
}
function premiarForma(i, final, idKiller) {
  const linhas = [], dano = estado.danoForma[i]
  for (const [pid, d] of Object.entries(dano)) {
    const p = buscarJogador(pid); if (!p) continue
    const share = d / estado.hpMax[i]
    const nv = Math.min(p.nivel || 1, 199)
    const k = final ? 1 : 0.35
    const xp = Math.round(xpParaProximoNivel(nv) * (0.02 + 0.30 * share) * k * 4 * multXp(p))
    const ouro = Math.round((4000 + nv * 120) * (0.4 + 3 * share) * (final ? 3 : 1))
    p.xp = (p.xp || 0) + xp; p.ouro = (p.ouro || 0) + ouro
    const ganhos = []
    if (final) {
      darItem(p, 'essencia_corrompida', 8 + Math.round(share * 30), 1, ganhos)
      darItem(p, 'nucleo_corrompido', 1 + (share > 0.05 ? 1 : 0), 0.8, ganhos)
      darItem(p, 'diamante_negro', 3, 0.7, ganhos)
      darItem(p, 'estrela_caida', 1, 0.4 + share, ganhos)
      darItem(p, 'pocao_vida_suprema', 3, 0.8, ganhos)
      if (pid === idKiller) { p.ouro += 50000; darItem(p, 'estrela_caida', 1, 1, ganhos) }
      p.void ??= {}; p.void.vitorias = (p.void.vitorias || 0) + 1
    } else { darItem(p, 'essencia_corrompida', 2, 0.6, ganhos) }
    const qf = Math.max(1, Math.round((final ? 12 : 4) + share * (final ? 160 : 60) * (0.8 + Math.random() * 0.4)))
    p.inventario ??= {}; p.inventario.fragmento_void = (p.inventario.fragmento_void || 0) + qf; ganhos.push(`🌌 Fragmento do Void x${qf}`)
    if (final && share >= 0.02) { p.inventario.coracao_void = (p.inventario.coracao_void || 0) + 1; ganhos.push('🖤 Coração do Void') }
    const subiu = subirNiveis(p)
    linhas.push(`• ${p.nome}: +${fmt(xp)} XP, +${fmt(ouro)} 💰${ganhos.length ? ' · ' + ganhos.join(', ') : ''}${subiu > 0 ? ` 🌟 Nv ${p.nivel}` : ''}${pid === idKiller && final ? ' (golpe final +50.000 💰)' : ''}`)
  }
  return linhas.sort((a, b) => 0).slice(0, 12).join('\n') + (Object.keys(dano).length > 12 ? `\n… e mais ${Object.keys(dano).length - 12} combatente(s)` : '')
}

// ===== ataque =====
async function atacar(id, j) {
  const { agora } = await garantir()
  if (estado.status === 'derrotado') return '💀 O Void já foi derrotado esta semana. Ele volta na segunda!'
  if (estado.status !== 'ativo') return '😴 O Void está dormindo. Ele acorda na *segunda-feira 00h* (Brasília).'
  if ((j.nivel || 1) < NIVEL_MIN) return `⚠️ Você precisa do nível ${NIVEL_MIN} para encarar o Void.`
  const falta = (j.ultimoVoid || 0) + ESPERA_MS - agora
  if (falta > 0) return `⏳ Você está exausto! Espere *${tempo(falta)}* para atacar de novo.`
  if (j.hp < j.hpMax * VIDA_MIN) return `🩸 Vida baixa demais (${fmt(j.hp)}/${fmt(j.hpMax)}). Recupere antes de enfrentar o Void.`

  const i = estado.forma, F = FORMAS[i], eu = bonusSkill(j, { atk: j.ataque, def: j.defesa, agi: j.agilidade })
  let dano = Math.max(5, Math.round((eu.atk * 5 + (j.nivel || 1) * 2) * (0.85 + Math.random() * 0.3) * (1 - F.def)))
  const crit = Math.random() < 0.1
  if (crit) dano *= 2
  const efeitos = []
  if (i === 2 && Math.random() < 0.15) { dano = Math.round(dano * 0.5); efeitos.push('🌫️ A névoa corrompida dissipou metade do seu golpe!') }
  dano = Math.min(dano, estado.hp[i])
  estado.hp[i] -= dano
  estado.dano[id] = (estado.dano[id] || 0) + dano
  estado.danoForma[i][id] = (estado.danoForma[i][id] || 0) + dano

  // golpe do Void em quem atacou (percentual da vida do atacante, amortecido pela defesa)
  const amort = Math.max(0.35, 1 - eu.def / (eu.def + (j.nivel || 1) * 25))
  let rec = Math.round(j.hpMax * F.golpe * amort * (0.85 + Math.random() * 0.3))
  if (i === 3 && Math.random() < 0.12) { rec *= 3; efeitos.push('🌀 *GOLPE DO VAZIO!* Dano triplicado!') }
  if (i === 2) { const ref = Math.round(dano * 0.05); rec += ref; efeitos.push(`💜 A corrupção refletiu ${fmt(ref)} do seu dano.`) }
  if (i === 1 && Math.random() < 0.25 && estado.hp[i] > 0) {
    const cura = Math.round(estado.hpMax[i] * 0.01); estado.hp[i] = Math.min(estado.hpMax[i], estado.hp[i] + cura)
    efeitos.push(`🕳️ O Void devorou sua energia e se curou ${fmt(cura)}.`)
  }
  j.hp = Math.max(1, j.hp - rec)
  j.ultimoVoid = agora
  j.void ??= {}; j.void.dano = (j.void.dano || 0) + dano

  let r = `${F.emoji} *ATAQUE AO ${F.nome.toUpperCase()}!*\n${L}\n💥 Você causou *${fmt(dano)}* de dano${crit ? ' 🎯 CRÍTICO!' : ''}\n🩸 O Void te acertou: -${fmt(rec)} vida (${fmt(j.hp)}/${fmt(j.hpMax)})\n`
  if (efeitos.length) r += efeitos.join('\n') + '\n'
  r += `📈 Sua contribuição: ${fmt(estado.dano[id])}\n`

  if (estado.hp[i] <= 0) {
    if (i < 3) {
      r += `\n☠️ *A ${i + 1}ª FORMA CAIU!*\n${L}\n🎁 *RECOMPENSAS DA FORMA*\n${premiarForma(i, false, id)}\n${L}\n`
      estado.forma = i + 1
      if (estado.forma === 3) estado.regenT = agora
      r += `⚠️ O Void se transforma em *${FORMAS[estado.forma].emoji} ${FORMAS[estado.forma].nome}*!\n_${FORMAS[estado.forma].texto}_\n`
    } else {
      estado.status = 'derrotado'; estado.ultimo = j.nome; estado.derrotadoEm = agora
      r += `\n🌌💀 *O VOID FOI DERROTADO!*\n${L}\n🎁 *RECOMPENSAS FINAIS*\n${premiarForma(3, true, id)}\n${L}\n🏆 Golpe final: ${j.nome}\n😴 Ele só volta na próxima segunda-feira.\n`
    }
  } else {
    r += `${F.emoji} Forma ${i + 1}/4 — ❤️ ${fmt(estado.hp[i])}/${fmt(estado.hpMax[i])} (${pct(estado.hp[i], estado.hpMax[i]).toFixed(1).replace('.', ',')}%)\n[${barra(estado.hp[i], estado.hpMax[i])}]\n⏳ Próximo ataque em ${tempo(ESPERA_MS)}`
  }
  await salvar(); await gravar()
  return r
}

export async function cmdVoid({ id, args }) {
  const j = buscarJogador(id)
  const a = String((args || [])[0] || '').toLowerCase()
  if (a === 'atacar' || a === 'ataque' || a === 'bater') {
    if (!j) return '⚠️ Você ainda não tem personagem. Crie o seu com: *!criar SeuNome*'
    return atacar(id, j)
  }
  if (a === 'forja' || a === 'evoluir' || a === 'evolucao') {
    if (!j) return '⚠️ Você ainda não tem personagem. Crie o seu com: *!criar SeuNome*'
    return a === 'forja' || !(args || [])[1] ? telaForja(j) : evoluir(j, args[1], args[2])
  }
  if (a === 'ranking' || a === 'top') { await garantir(); return `🌌 *RANKING DO VOID*\n${L}\n${top(id, 10)}` }
  return status(id, j)
}
export async function cmdAtacarVoid({ id }) {
  const j = buscarJogador(id)
  if (!j) return '⚠️ Você ainda não tem personagem. Crie o seu com: *!criar SeuNome*'
  return atacar(id, j)
}
export function instalarVoid(COMANDOS) {
  COMANDOS['!void'] = cmdVoid
  COMANDOS['!atacarvoid'] = cmdAtacarVoid
}
export const _t = { garantir, atacar, semanaBR, FORMAS, get estado() { return estado }, reset() { estado = null } }
