// MDS - SEGURANÇA DO JOGO
//  • Backup automático (a cada 2h) dos dados dos jogadores + estados (mercado, leilão, etc.)
//    guardado em ~/.mds-backups-seguranca e, se o celular permitir, também em /sdcard/MDS-backups
//  • Auditoria: detecta ouro/nível/itens subindo de forma absurda e valores quebrados (NaN, negativo)
//  • Registro das ações de administrador
//  • Comandos de admin: !seguranca  !auditoria  !backups  !backupagora  !restaurar N confirmar
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { todosJogadores } from './banco.js'
import { ehAdmin } from './admin.js'

const AQUI = path.dirname(fileURLToPath(import.meta.url))
const DADOS = path.join(AQUI, '..', 'dados')
const BASE = path.join(os.homedir(), '.mds-backups-seguranca')
const EXTERNO = process.env.MDS_BACKUP_EXTERNO || '/sdcard/MDS-backups'
const LOG = path.join(DADOS, 'auditoria.log')
const L = '━━━━━━━━━━━━━━━━━━'
const ESTADOS_SOMBRAS = /^(mercado|convites|semanal|grupos_anuncio|estado_.*)\.json$/
const fmt = (n) => String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')
// horário de Brasília: 2026-12-06_02-51-51
const agora = () => new Date().toLocaleString('sv-SE', { timeZone: 'America/Sao_Paulo' }).replace(' ', '_').replace(/:/g, '-')
const bonito = (n) => n.slice(3, 13) + ' ' + n.slice(14, 22).replace(/-/g, ':')
const horaBR = (iso) => new Date(iso).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })

// ---------- backup ----------
function valido(arq) {
  try { const d = JSON.parse(fs.readFileSync(arq, 'utf8')); return d?.jogadores && Object.keys(d.jogadores).length > 0 } catch { return false }
}
export function listarBackups() {
  try {
    return fs.readdirSync(BASE, { withFileTypes: true }).filter((e) => e.isDirectory() && e.name.startsWith('bk-')).map((e) => e.name).sort().reverse()
  } catch { return [] }
}
function copiarPara(dest) {
  fs.mkdirSync(path.join(dest, 'dados'), { recursive: true })
  fs.mkdirSync(path.join(dest, 'sombras'), { recursive: true })
  for (const f of fs.readdirSync(DADOS)) if (/\.json(\.seguro)?$/.test(f)) fs.copyFileSync(path.join(DADOS, f), path.join(dest, 'dados', f))
  for (const f of fs.readdirSync(AQUI)) if (ESTADOS_SOMBRAS.test(f)) fs.copyFileSync(path.join(AQUI, f), path.join(dest, 'sombras', f))
}
function limpar(base, manterRecentes, manterDias) {
  try {
    const nomes = fs.readdirSync(base).filter((n) => n.startsWith('bk-')).sort().reverse()
    const dias = new Set(); const manter = new Set(nomes.slice(0, manterRecentes))
    for (const n of [...nomes].reverse()) { const d = n.slice(3, 13); if (!dias.has(d) && dias.size < manterDias) { dias.add(d); manter.add(n) } }
    for (const n of nomes) if (!manter.has(n)) fs.rmSync(path.join(base, n), { recursive: true, force: true })
  } catch {}
}
export function fazerBackup(motivo = 'auto') {
  const origem = path.join(DADOS, 'sombras.json')
  if (!valido(origem)) throw new Error('banco vazio ou inválido: backup bloqueado')
  const nome = `bk-${agora()}-${motivo}`
  const tmp = path.join(BASE, '.tmp-' + nome)
  fs.mkdirSync(BASE, { recursive: true })
  fs.rmSync(tmp, { recursive: true, force: true })
  copiarPara(tmp)
  if (!valido(path.join(tmp, 'dados', 'sombras.json'))) { fs.rmSync(tmp, { recursive: true, force: true }); throw new Error('cópia inválida') }
  const dest = path.join(BASE, nome)
  fs.renameSync(tmp, dest)
  limpar(BASE, 48, 14)
  // cópia externa: no máximo 1 por dia (sobrevive se o Termux for reinstalado)
  let externo = false
  try {
    fs.mkdirSync(EXTERNO, { recursive: true })
    const hoje = nome.slice(3, 13)
    if (!fs.readdirSync(EXTERNO).some((n) => n.startsWith('bk-' + hoje))) copiarPara(path.join(EXTERNO, nome))
    limpar(EXTERNO, 3, 14); externo = true
  } catch {}
  return { nome, externo }
}

// ---------- auditoria ----------
const eventos = []
const prev = new Map()
const jaAvisados = new Set()
function registrarEvento(tipo, j, detalhe, unico = false) {
  if (unico) { const k = `${j?.id}|${tipo}|${detalhe}`; if (jaAvisados.has(k)) return; jaAvisados.add(k) }
  const e = { t: new Date().toISOString(), tipo, id: j?.id, nome: j?.nome, detalhe }
  eventos.unshift(e); if (eventos.length > 60) eventos.pop()
  try {
    if (fs.existsSync(LOG) && fs.statSync(LOG).size > 1_000_000) fs.renameSync(LOG, LOG + '.antigo')
    fs.appendFileSync(LOG, JSON.stringify(e) + '\n')
  } catch {}
  console.log(`[SEGURANÇA] ${tipo} — ${j?.nome ?? ''}: ${detalhe}`)
}
const CAMPOS = ['ouro', 'xp', 'nivel', 'hp', 'hpMax', 'mp', 'mpMax', 'ataque', 'defesa', 'agilidade']
export function auditar() {
  for (const j of todosJogadores()) {
    const itens = Object.values(j.inventario || {}).reduce((s, q) => s + (typeof q === 'number' ? q : 0), 0)
    const cur = { ouro: Number(j.ouro) || 0, nivel: Number(j.nivel) || 0, itens }
    for (const c of CAMPOS) {
      const v = j[c]
      if (v !== undefined && (typeof v !== 'number' || !Number.isFinite(v))) registrarEvento('VALOR QUEBRADO', j, `${c} = ${String(v)}`, true)
    }
    if (typeof j.ouro === 'number' && j.ouro < 0) registrarEvento('OURO NEGATIVO', j, `ouro = ${fmt(j.ouro)}`, true)
    for (const [k, q] of Object.entries(j.inventario || {})) if (typeof q === 'number' && q < 0) registrarEvento('ITEM NEGATIVO', j, `${k} = ${q}`, true)
    const p = prev.get(j.id)
    if (p) {
      const dOuro = cur.ouro - p.ouro
      if (dOuro > Math.max(500000, p.ouro * 2)) registrarEvento('OURO SUBIU MUITO', j, `+${fmt(dOuro)} em poucos minutos (${fmt(p.ouro)} → ${fmt(cur.ouro)})`)
      if (cur.nivel - p.nivel > 3) registrarEvento('NÍVEL SUBIU MUITO', j, `${p.nivel} → ${cur.nivel}`)
      if (cur.itens - p.itens > 300) registrarEvento('MUITOS ITENS', j, `+${fmt(cur.itens - p.itens)} itens de uma vez`)
    }
    prev.set(j.id, cur)
  }
}

// ---------- comandos ----------
const SO_ADMIN = '⛔ Só administradores podem usar isso.'
function status() {
  const b = listarBackups()
  const ult = b[0]
  let ext = '—'
  try { ext = fs.readdirSync(EXTERNO).filter((n) => n.startsWith('bk-')).length + ' no celular (' + EXTERNO + ')' } catch { ext = 'indisponível (rode *termux-setup-storage*)' }
  return `🛡️ *SEGURANÇA DO JOGO*\n${L}\n💾 Backups guardados: *${b.length}*\n🕐 Último: ${ult ? bonito(ult) : 'nenhum'}\n📱 Cópia externa: ${ext}\n🚨 Alertas recentes: *${eventos.length}*\n${L}\n*!auditoria* • *!backups* • *!backupagora* • *!restaurar N confirmar*`
}
async function cmdSeguranca({ id }) { return ehAdmin(id) ? status() : SO_ADMIN }
async function cmdAuditoria({ id }) {
  if (!ehAdmin(id)) return SO_ADMIN
  auditar()
  if (!eventos.length) return `🚨 *AUDITORIA*\n${L}\n✅ Nenhum alerta desde que o bot ligou.\nLog completo: dados/auditoria.log`
  return `🚨 *AUDITORIA* (últimos ${Math.min(12, eventos.length)})\n${L}\n` + eventos.slice(0, 12).map((e) => `• ${horaBR(e.t)} *${e.tipo}*\n   ${e.nome ?? e.id}: ${e.detalhe}`).join('\n') + `\n${L}\nLog completo: dados/auditoria.log`
}
async function cmdBackups({ id }) {
  if (!ehAdmin(id)) return SO_ADMIN
  const b = listarBackups().slice(0, 12)
  if (!b.length) return '💾 Nenhum backup ainda. Use *!backupagora*.'
  return `💾 *BACKUPS*\n${L}\n` + b.map((n, i) => `*${i + 1}.* ${bonito(n)} (${n.slice(23)})`).join('\n') + `\n${L}\nRestaurar: *!restaurar N confirmar*`
}
async function cmdBackupAgora({ id }) {
  if (!ehAdmin(id)) return SO_ADMIN
  try { const r = fazerBackup('manual'); return `✅ Backup criado: ${r.nome}\n📱 Cópia externa: ${r.externo ? 'ok' : 'indisponível'}` } catch (e) { return `⚠️ Não consegui fazer o backup: ${e.message}` }
}
async function cmdRestaurar({ id, args }) {
  if (!ehAdmin(id)) return SO_ADMIN
  const n = Number(args[0]); const b = listarBackups()
  if (!n || !b[n - 1]) return 'Use: *!restaurar N confirmar* (veja os números em *!backups*)'
  if (String(args[1] || '').toLowerCase() !== 'confirmar') return `⚠️ Isso volta TODOS os dados para o backup *${n}* (${bonito(b[n - 1])}).\nO progresso feito depois dele será perdido.\nPara confirmar: *!restaurar ${n} confirmar*`
  const dir = path.join(BASE, b[n - 1])
  try {
    fazerBackup('antes-de-restaurar')
    const aplicar = () => {
      for (const f of fs.readdirSync(path.join(dir, 'dados'))) fs.copyFileSync(path.join(dir, 'dados', f), path.join(DADOS, f))
      for (const f of fs.readdirSync(path.join(dir, 'sombras'))) fs.copyFileSync(path.join(dir, 'sombras', f), path.join(AQUI, f))
    }
    aplicar()
    registrarEvento('RESTAURAÇÃO', { id, nome: 'admin' }, `backup ${b[n - 1]}`)
    // o bot guarda os dados na memória: precisa reiniciar para ler o arquivo restaurado
    setTimeout(() => { try { aplicar() } catch {} ; process.exit(0) }, 1500)
    return '♻️ Backup restaurado. O bot vai reiniciar agora.\nSe ele não voltar sozinho, ligue com: *bash iniciar_bot.sh*'
  } catch (e) { return `⚠️ Não consegui restaurar: ${e.message}` }
}

const ACOES_ADMIN = ['!dar', '!curar', '!resetcd', '!backup', '!manutencao', '!admin', '!mdsadmin']
let ligado = false
export function instalarSeguranca(COMANDOS) {
  const novos = { '!seguranca': cmdSeguranca, '!auditoria': cmdAuditoria, '!backups': cmdBackups, '!backupagora': cmdBackupAgora, '!restaurar': cmdRestaurar }
  for (const [n, fn] of Object.entries(novos)) {
    if (Object.hasOwn(COMANDOS, n)) { console.log(`[SEGURANÇA] ${n} já existe; mantive o original.`); continue }
    COMANDOS[n] = async (ctx) => { try { return await fn(ctx) } catch (e) { console.log('[SEGURANÇA] erro em ' + n, e?.message); return '⚠️ Algo deu errado nesse comando.' } }
  }
  // registra quem usou comandos de administrador
  for (const n of ACOES_ADMIN) {
    const original = COMANDOS[n]
    if (typeof original !== 'function') continue
    COMANDOS[n] = async (ctx) => {
      if (ehAdmin(ctx.id)) registrarEvento('AÇÃO ADMIN', { id: ctx.id, nome: ctx.id }, `${n} ${(ctx.args || []).join(' ')}`.trim())
      return original(ctx)
    }
  }
  if (ligado) return
  ligado = true
  const rodar = () => { try { fazerBackup('auto') } catch (e) { console.log('[SEGURANÇA] backup:', e.message) } }
  const ultimo = listarBackups()[0]
  const recente = ultimo && Date.now() - fs.statSync(path.join(BASE, ultimo)).mtimeMs < 3600000
  if (!recente) setTimeout(rodar, 20000).unref()
  setInterval(rodar, 2 * 3600000).unref()
  setTimeout(() => { try { auditar() } catch {} }, 30000).unref()
  setInterval(() => { try { auditar() } catch (e) { console.log('[SEGURANÇA] auditoria:', e.message) } }, 180000).unref()
  console.log('[SEGURANÇA] ✅ backup automático e auditoria ligados')
}
