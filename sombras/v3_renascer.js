// MDS RENASCER - prestigio: zera o personagem e ganha estrelas permanentes (ate 15).
//  !renascer             mostra requisito, bonus e o aviso       !renascer confirmar   executa (precisa ver o aviso antes)
//  !renadmin NOME N      (admin) define o numero de estrelas
// Estrelas: 1-5 = ✩ (bronze) · 6-10 viram ☆ (prata) · 11-15 viram ★ (ouro). Aparece em !p, !status e !rpg.
// Bonus por estrela: +10% de XP e +2% de ataque/defesa/vida/agilidade (reconciliador sem acumulo).
import fs from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buscarJogador, salvar } from './banco.js'
import { CLASSES, CRIACAO } from './config.js'
import { ITENS } from './loja.js'
import { ehAdmin } from './admin.js'

const AQUI = dirname(fileURLToPath(import.meta.url)), DADOS = join(AQUI, '..', 'dados'), BKP = join(DADOS, 'renascer_backup')
const L = '━━━━━━━━━━━━━━━━━━'
const MAXN = 15, XP_ESTRELA = 0.10, STAT_ESTRELA = 0.02
const fmt = (n) => Math.round(Number(n) || 0).toLocaleString('pt-BR')
const nivelReq = (n) => Math.min(200, 100 + 5 * n)
const MANTER = /^(id|nome|classe|criadoEm|vipAte|titulosExtra|tituloAtivo|moldura|renascer|oculto|banido|guilda)$|convit|indic/i

export function estrelasTexto(j) {
  const n = Math.max(0, Math.min(MAXN, Number(j?.renascer?.n) || 0)); if (!n) return ''
  const tier = Math.ceil(n / 5), no = n - (tier - 1) * 5
  const nova = ['✩', '☆', '★'][tier - 1], velha = tier === 1 ? null : ['✩', '☆', '★'][tier - 2]
  let s = ''
  for (let i = 0; i < 5; i++) s += i < no ? nova : (velha || '')
  return s
}
globalThis.__renEstrelas = estrelasTexto
globalThis.__renXp = (j) => (Number(j?.renascer?.n) || 0) * XP_ESTRELA

// reconciliador: aplica +2%/estrela sobre o que o jogador tem, retirando antes o que ele mesmo deu (sem acumular)
export function reconciliar(j) {
  if (!j) return
  const n = Math.min(MAXN, Number(j.renascer?.n) || 0), old = j.ren || { atk: 0, def: 0, agi: 0, hp: 0 }
  const p = n * STAT_ESTRELA
  const bA = (j.ataque || 0) - old.atk, bD = (j.defesa || 0) - old.def, bG = (j.agilidade || 0) - old.agi, bH = (j.hpMax || 0) - old.hp
  const nv = { atk: Math.round(bA * p), def: Math.round(bD * p), agi: Math.round(bG * p), hp: Math.round(bH * p) }
  if (nv.atk === old.atk && nv.def === old.def && nv.agi === old.agi && nv.hp === old.hp) return
  j.ataque = bA + nv.atk; j.defesa = bD + nv.def; j.agilidade = bG + nv.agi; j.hpMax = bH + nv.hp
  if (j.hp > j.hpMax) j.hp = j.hpMax
  j.ren = nv
}

function resumoAviso(j, n) {
  const req = nivelReq(n)
  return `🔥 *RENASCER*\n${L}\nEstrelas: ${estrelasTexto(j) || '_nenhuma_'} (*${n}/${MAXN}*)\n` +
    (n >= MAXN ? '👑 Você já renasceu todas as vezes!' : `Próximo renascimento: nível *${req}* (você: ${j.nivel})\n` +
    `${L}\n🎁 *Ganha:* +1 estrela (+${Math.round(XP_ESTRELA * 100)}% XP e +${Math.round(STAT_ESTRELA * 100)}% nos atributos, permanentes) · ouro inicial ${fmt(25000 * (n + 1))} · título 🔥 Renascido ${n + 1}` + ((n + 1) % 5 === 0 ? ' · 🥚 ovo especial' : '') +
    `\n${L}\n⚠️ *VOCÊ PERDE TUDO:* nível, XP, ouro, itens, equipamentos, runas, pets, cartas, talentos, passe, progresso das dimensões…\n✅ *Mantém:* nome, classe, guilda, VIP, títulos e as estrelas.\n💾 Um backup do que você tinha fica guardado com o admin.\n${L}\n` +
    (j.nivel >= req ? 'Para confirmar digite *!renascer confirmar* (em até 5 minutos).' : `🔒 Falta chegar no nível ${req}.`))
}

const pendente = new Map()
async function cmdRenascer({ id, args }) {
  const j = buscarJogador(id); if (!j) return '⚠️ Você precisa ter personagem. Crie com *!criar SeuNome*'
  j.id ??= id
  const n = Math.min(MAXN, Number(j.renascer?.n) || 0), sub = String(args?.[0] || '').toLowerCase()
  if (sub !== 'confirmar') { if (j.nivel >= nivelReq(n) && n < MAXN) pendente.set(id, Date.now() + 5 * 60000); return resumoAviso(j, n) }
  if (n >= MAXN) return '👑 Você já tem as 15 estrelas.'
  if (j.nivel < nivelReq(n)) return `🔒 Precisa do nível ${nivelReq(n)}.`
  if ((pendente.get(id) || 0) < Date.now()) return '⚠️ Primeiro leia o aviso com *!renascer* e depois confirme (vale 5 min).'
  pendente.delete(id)
  const c = CLASSES[j.classe]; if (!c) return '⚠️ Classe inválida, fale com um admin.'
  try { fs.mkdirSync(BKP, { recursive: true }); fs.writeFileSync(join(BKP, `${id}-${Date.now()}.json`), JSON.stringify(j)) } catch (e) { return '⚠️ Não consegui salvar o backup, nada foi alterado.' }
  const nome = j.nome, guarda = {}
  for (const k of Object.keys(j)) if (MANTER.test(k)) guarda[k] = j[k]
  for (const k of Object.keys(j)) delete j[k]
  const novoN = n + 1
  Object.assign(j, guarda, {
    id, nivel: 1, xp: 0, hp: c.hp, hpMax: c.hp, mp: c.mp, mpMax: c.mp, ataque: c.ataque, defesa: c.defesa, agilidade: c.agilidade,
    ouro: (CRIACAO?.ouroInicial || 0) + 25000 * novoN, pontos: 0, ultimoTreino: 0,
    base: { hp: c.hp, mp: c.mp, ataque: c.ataque, defesa: c.defesa, agilidade: c.agilidade },
    renascer: { n: novoN, ultimo: Date.now(), historico: [...(guarda.renascer?.historico || []), Date.now()] },
  })
  j.inventario = {}; j.equip = {}
  const t = `🔥 Renascido ${novoN}`; j.titulosExtra ??= []; if (!j.titulosExtra.includes(t)) j.titulosExtra.push(t)
  const extra = novoN === 15 ? 'ovo_pet_mitico' : novoN % 5 === 0 ? 'ovo_pet_lendario' : null
  if (extra && ITENS[extra]) j.inventario[extra] = 1
  reconciliar(j); j.hp = j.hpMax; j.mp = j.mpMax
  await salvar()
  return `🔥 *VOCÊ RENASCEU!*\n${L}\n${estrelasTexto(j)}  *${nome}* — ${novoN}/${MAXN} estrelas\n${L}\n+${Math.round(novoN * XP_ESTRELA * 100)}% XP e +${Math.round(novoN * STAT_ESTRELA * 100)}% atributos para sempre\n💰 ${fmt(j.ouro)} ouro inicial\n🏷️ Título: ${t}` + (extra && ITENS[extra] ? `\n🥚 ${ITENS[extra].nome} no inventário!` : '') + `\n${L}\nUse *!treinar* e *!cacar* para começar de novo. Boa jornada!`
}

async function cmdRenAdmin({ id, args }) {
  if (!ehAdmin(id)) return '⛔ Só administradores podem usar isso.'
  const a = (args || []).map(String), q = a.pop(), nome = a.join(' ')
  if (!/^\d{1,2}$/.test(q || '') || !nome) return 'Use: *!renadmin NOME NUMERO* (0 a 15)'
  const norm = (t) => String(t || '').normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '')
  const { todosJogadores } = await import('./banco.js'), k = norm(nome), todos = todosJogadores()
  const j = todos.find((x) => norm(x.nome) === k) || (todos.filter((x) => norm(x.nome).includes(k)).length === 1 ? todos.find((x) => norm(x.nome).includes(k)) : null)
  if (!j) return '⚠️ Jogador não encontrado.'
  const n = Math.min(MAXN, Number(q)); j.renascer = { ...(j.renascer || {}), n }; reconciliar(j); await salvar()
  return `✅ ${j.nome} agora tem ${n} estrela(s) ${estrelasTexto(j)}`
}

const CMDS = ['!cacar', '!perfil', '!p', '!status', '!rpg', '!menu', '!equipar', '!desequipar', '!dungeon', '!dg', '!torre', '!duelar', '!aceitar', '!dimensao', '!dim', '!senhor', '!sd', '!infinita', '!inf', '!chefao', '!golpear', '!hardcore', '!hc', '!expedicao', '!exp', '!treinar', '!descansar']
function envolver(COMANDOS) {
  for (const nome of CMDS) {
    const orig = COMANDOS[nome]; if (typeof orig !== 'function' || orig.__ren) continue
    COMANDOS[nome] = Object.assign(async (ctx) => {
      const j = buscarJogador(ctx.id); if (j && j.renascer?.n) { try { reconciliar(j) } catch {} }
      return orig(ctx)
    }, { __ren: true })
  }
}
export function instalarRenascer(COMANDOS) {
  COMANDOS['!renascer'] = cmdRenascer; COMANDOS['!renascimento'] = cmdRenascer; COMANDOS['!renadmin'] = cmdRenAdmin
  envolver(COMANDOS)
  for (const ms of [1500, 10000, 60000]) setTimeout(() => { try { envolver(COMANDOS) } catch {} }, ms).unref?.()
}
export const _t = { estrelasTexto, reconciliar, cmdRenascer }
