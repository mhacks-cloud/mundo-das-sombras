// MDS APP - servidor do aplicativo: API + arquivos do app dentro do proprio bot.
//  Jogador: !app (recebe link + codigo de acesso no PV) · !app sair (desconecta todos os aparelhos)
//  Admin:   !appurl LINK (fixa um endereco proprio) · !appinfo
// O app nao tem regras proprias: toda acao chama o mesmo comando do WhatsApp (!cacar, !equipar...), entao nada fica diferente do jogo.
import fs from 'node:fs'
import http from 'node:http'
import { join, dirname, extname, normalize, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createHash, randomBytes, randomInt, timingSafeEqual } from 'node:crypto'
import { spawn, spawnSync } from 'node:child_process'
import { buscarJogador, todosJogadores, carregar } from './banco.js'
import { CLASSES, TREINO, xpParaProximoNivel } from './config.js'
import { calcularPoder, posicaoPoder, infoArma } from './poder.js'
import { bonusSkill, infoEvolucao } from './skills.js'
import { chanceCritico } from './batalha.js'
import { ITENS } from './loja.js'
import { armaMagica } from './passivas.js'
import { ehAdmin } from './admin.js'

const AQUI = dirname(fileURLToPath(import.meta.url)), RAIZ = join(AQUI, '..'), DADOS = join(RAIZ, 'dados'), PUB = join(RAIZ, 'app')
const ARQ = join(DADOS, 'app.json')
const PORTA = Number(process.env.MDS_APP_PORTA) || 3000
const MIN = 60000, DIA = 86400000
const SESSAO_DIAS = 30
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' }
// o app pode chamar QUALQUER comando de jogador, menos os de admin/manutencao (lista abaixo). Os de admin ja se protegem sozinhos; isto e uma 2a trava.
const NEGADOS = /^!(dar|admin|adm\w*|spawn\w*|ban\w*|desban\w*|reset\w*|apagar\w*|deletar\w*|limpar\w*|\w*admin|evento\w*|equilibrio|darvip|tirarvip|vipcodigo|vipinfo|appurl|appinfo|anunciar|avisar|curaradm|espiar|presentear|setgrupo|grupoid|grupos|somente\w*|manutencao|desligar|reiniciar|backup\w*|restaurar|auditoria|seguranca|setnivel|anunc\w*|darcartao|masmorraagora|jogadores|deus|formatar|zerar|sair|dimadmin|renadm|climaadmin|app)$/i
let CATS = null
import('./v3_ajuda.js').then((m) => { CATS = m._t?.CATS || null }).catch(() => {})
const podeUsar = (c) => typeof COMANDOS?.[c] === 'function' && !NEGADOS.test(c)

let COMANDOS = null, SOCK = null
let E = null
const ler = () => { if (E) return E; try { E = JSON.parse(fs.readFileSync(ARQ, 'utf8')) } catch { E = {} } E.tokens ??= {}; E.url ??= ''; return E }
const gravar = () => { try { fs.mkdirSync(DADOS, { recursive: true }); fs.writeFileSync(ARQ + '.tmp', JSON.stringify(E, null, 1)); fs.renameSync(ARQ + '.tmp', ARQ) } catch (e) { console.log('[app] gravar:', e?.message) } }
const hash = (t) => createHash('sha256').update(String(t)).digest('hex')
const fmtN = (n) => Math.round(Number(n) || 0)

// ===== codigos de acesso (so na memoria, 10 min, uso unico) =====
const codigos = new Map() // codigo -> { id, ate }
let falhas = { n: 0, ate: 0 }
function novoCodigo(id) {
  for (const [c, v] of codigos) if (v.id === id || v.ate < Date.now()) codigos.delete(c)
  let c; do { c = String(randomInt(100000, 1000000)) } while (codigos.has(c))
  codigos.set(c, { id, ate: Date.now() + 10 * MIN }); return c
}
function trocarCodigo(codigo) {
  if (falhas.ate > Date.now()) return { erro: 'Muitas tentativas. Espere alguns minutos.' }
  const v = codigos.get(String(codigo || '').replace(/\D/g, ''))
  if (!v || v.ate < Date.now()) { if (++falhas.n >= 25) { falhas = { n: 0, ate: Date.now() + 10 * MIN } } return { erro: 'Código inválido ou vencido. Mande !app no WhatsApp.' } }
  codigos.delete(String(codigo).replace(/\D/g, ''))
  const e = ler(), tok = randomBytes(32).toString('hex')
  e.tokens[hash(tok)] = { id: v.id, criado: Date.now(), ultimo: Date.now() }
  for (const [h, t] of Object.entries(e.tokens)) if (Date.now() - t.ultimo > SESSAO_DIAS * DIA) delete e.tokens[h]
  gravar(); return { token: tok, id: v.id }
}
function idDoToken(tok) {
  const e = ler(), h = hash(tok), t = e.tokens[h]
  if (!t) return null
  if (Date.now() - t.ultimo > SESSAO_DIAS * DIA) { delete e.tokens[h]; gravar(); return null }
  if (Date.now() - t.ultimo > 3600000) { t.ultimo = Date.now(); gravar() }
  return t.id
}

// ===== dados do jogador =====
const ehMago = (j) => j.classe === 'mago' || j.classe === 'necromante'
const resta = (ult, int) => Math.max(0, (ult || 0) + int - Date.now())
const slotDe = (it) => (it?.tipo === 'arma' ? 'arma' : it?.tipo === 'armadura' ? 'armadura' : it?.slot || it?.tipo)
const SLOTS_EQUIP = new Set(['arma', 'armadura', 'elmo', 'colar', 'botas', 'anel', 'escudo', 'capacete', 'amuleto', 'luvas'])
const diaBR = () => new Date(Date.now() - 3 * 3600000).toISOString().slice(0, 10)
function itemInfo(k) { const it = ITENS[k]; return it ? { k, nome: it.nome || k, emoji: it.emoji || '📦', tipo: it.tipo || 'outro' } : { k, nome: k, emoji: '📦', tipo: 'outro' } }

function dadosEu(j) {
  const c = CLASSES[j.classe] || { emoji: '❔', nome: j.classe || '?' }
  const b = j.base || {}, need = xpParaProximoNivel(j.nivel), evo = infoEvolucao(j) || {}
  const ef = bonusSkill(j, { atk: j.ataque, def: j.defesa, agi: j.agilidade })
  const pos = posicaoPoder(j, todosJogadores()), ie = Object.values(j.equip || {}).reduce((s, k) => s + (ITENS[k]?.int || 0), 0)
  const arma = j.equip?.arma
  const hoje = j.ativ?.dia === diaBR() ? (j.ativ.hoje || 0) : 0
  const ferr = (t) => Math.min(5, (j.ferramentas || {})[t] || 0)
  const cd = { pescar: 6, minerar: 8, colher: 8 }
  return {
    id: j.id, nome: j.nome, classe: j.classe, classeNome: c.nome, emoji: c.emoji, evolucao: evo.nome || c.nome, evoAtual: evo.atual ?? 0, evoMax: evo.max ?? 0,
    nivel: j.nivel, xp: fmtN(j.xp), need, hp: fmtN(j.hp), hpMax: fmtN(j.hpMax), mp: fmtN(j.mp), mpMax: fmtN(j.mpMax),
    base: { hp: b.hp, mp: b.mp, ataque: b.ataque, defesa: b.defesa, agilidade: b.agilidade },
    ataque: j.ataque, ataqueEf: ef.atk, defesa: j.defesa, defesaEf: ef.def, agilidade: j.agilidade, int: ehMago(j) ? (j.inteligencia || 0) : null, intEquip: ehMago(j) ? ie : 0,
    avisoArma: ehMago(j) ? (!arma ? 'Sem arma: equipe um cajado.' : !armaMagica(arma) ? 'Arma comum corta seu dano! Use um cajado.' : '') : '',
    mago: ehMago(j), critico: chanceCritico(ef.agi), poder: fmtN(calcularPoder(j)), pos: pos.pos, total: pos.total,
    ouro: fmtN(j.ouro), pontos: j.pontos || 0, estrelas: (j.renascer && j.renascer.n) || 0,
    vipMs: Math.max(0, (j.vipAte || 0) - Date.now()), titulo: j.tituloAtivo || '', guilda: j.guilda ? j.guilda.nome : '',
    equip: Object.fromEntries(Object.entries(j.equip || {}).filter(([, v]) => v).map(([s, v]) => [s, itemInfo(v)])),
    armaInfo: (() => { try { const a = infoArma(j); return a ? { nome: a.nome, emoji: a.emoji, pct: a.pct, rotulo: a.rotulo } : null } catch { return null } })(),
    coleta: {
      pesca: { nv: j.ativ?.pesca?.nv || 1, total: j.ativ?.pesca?.total || 0 }, mineracao: { nv: j.ativ?.mineracao?.nv || 1, total: j.ativ?.mineracao?.total || 0 },
      colheitas: j.colheitas || 0, hoje, max: 10 + (globalThis.__vipExtra ? globalThis.__vipExtra(j, 'ativ') : 0),
      ferr: { minerar: ferr('minerar'), pescar: ferr('pescar'), colher: ferr('colher') },
    },
    tempos: {
      treino: resta(j.ultimoTreino, TREINO.intervaloMs), cacada: resta(j.ultimaCaca, 2 * MIN), dungeon: resta(j.ultimaDungeon, 60 * MIN), descanso: resta(j.ultimoDescanso, 10 * MIN),
      pescar: resta(j.trab?.pescar, Math.round(cd.pescar * MIN * (1 - 0.1 * ferr('pescar')))), minerar: resta(j.trab?.minerar, Math.round(cd.minerar * MIN * (1 - 0.1 * ferr('minerar')))), colher: resta(j.trab?.colher, Math.round(cd.colher * MIN * (1 - 0.1 * ferr('colher')))),
    },
    agora: Date.now(),
  }
}
function dadosMochila(j) {
  const itens = Object.entries(j.inventario || {}).filter(([, q]) => q > 0).map(([k, q]) => {
    const it = ITENS[k] || {}, base = itemInfo(k)
    const outraClasse = !!(it.classe && it.classe !== j.classe && !(j.classe === 'necromante' && it.classe === 'mago'))
    return { ...base, q, bonus: it.bonus || 0, int: it.int || 0, valor: it.valor || 0, efeito: it.efeito || '', preco: it.preco || 0, nivel: it.nivel || 1, classe: it.classe || '', outraClasse, equipavel: SLOTS_EQUIP.has(slotDe(it)), usavel: it.tipo === 'consumivel' || !!it.efeito, slot: slotDe(it) }
  })
  return { itens, ouro: fmtN(j.ouro) }
}
function dadosRanking(cat, meuId) {
  const todos = todosJogadores().filter((j) => !j.oculto && !j.banido)
  const val = { poder: (j) => calcularPoder(j), nivel: (j) => (j.nivel || 1) * 1e9 + (j.xp || 0), riqueza: (j) => j.ouro || 0 }[cat] || ((j) => calcularPoder(j))
  const ord = todos.map((j) => ({ j, v: val(j) })).sort((a, b) => b.v - a.v)
  const mostrar = { poder: (j) => fmtN(calcularPoder(j)), nivel: (j) => `Nv ${j.nivel}`, riqueza: (j) => fmtN(j.ouro) }[cat] || ((j) => fmtN(calcularPoder(j)))
  const eu = ord.findIndex((x) => x.j.id === meuId)
  return { cat, total: ord.length, eu: eu + 1, lista: ord.slice(0, 30).map((x, i) => ({ pos: i + 1, nome: x.j.nome, emoji: (CLASSES[x.j.classe] || {}).emoji || '❔', nivel: x.j.nivel, valor: mostrar(x.j), eu: x.j.id === meuId, estrelas: (x.j.renascer && x.j.renascer.n) || 0 })) }
}

function catalogo() {
  const todos = Object.keys(COMANDOS || {}).filter(podeUsar), usados = new Set(), cats = []
  for (const [k, c] of Object.entries(CATS || {})) {
    if (k === 'admin') continue
    const cmds = c[1].filter(([cmd]) => podeUsar(cmd.split(' ')[0])).map(([cmd, d]) => ({ c: cmd, d })); cmds.forEach((x) => usados.add(x.c.split(' ')[0]))
    if (cmds.length) cats.push({ nome: c[0], cmds })
  }
  const outros = todos.filter((c) => !usados.has(c)).sort()
  return { categorias: cats, outros, total: todos.length }
}

// cartao do !p (mesma imagem/animacao do WhatsApp)
const cartaoCache = new Map()
async function cartao(id) {
  const c = cartaoCache.get(id); if (c && Date.now() - c.t < 60000) return c.v
  const fn = COMANDOS?.['!p'] || COMANDOS?.['!perfil']; if (typeof fn !== 'function') return { ok: false, erro: 'Cartão indisponível.' }
  let r; try { r = await fn({ id, jid: id + '@s.whatsapp.net', args: [], nomeBruto: '' }) } catch (e) { return { ok: false, erro: 'Não consegui gerar o cartão.' } }
  if (!r || typeof r !== 'object' || !(r.imagem || r.video)) return { ok: false, erro: 'Cartão indisponível agora.' }
  const v = { ok: true }
  if (Buffer.isBuffer(r.imagem)) v.img = 'data:image/jpeg;base64,' + r.imagem.toString('base64')
  if (Buffer.isBuffer(r.video)) v.video = 'data:video/mp4;base64,' + r.video.toString('base64')
  cartaoCache.set(id, { t: Date.now(), v }); if (cartaoCache.size > 200) cartaoCache.delete(cartaoCache.keys().next().value)
  return v
}

// ===== executa um comando do jogo e devolve o texto =====
const ultimoCmd = new Map()
async function executar(id, cmd, args) {
  cmd = String(cmd || '').toLowerCase(); if (!cmd.startsWith('!')) cmd = '!' + cmd
  if (!podeUsar(cmd)) return { ok: false, texto: 'Comando não disponível no app.' }
  const j = buscarJogador(id); if (!j) return { ok: false, texto: 'Você não tem personagem. Crie com !criar no WhatsApp.' }
  if (j.banido) return { ok: false, texto: 'Conta bloqueada.' }
  const t = ultimoCmd.get(id) || 0; if (Date.now() - t < 600) return { ok: false, texto: 'Calma! Um comando por vez.' }
  ultimoCmd.set(id, Date.now())
  args = (Array.isArray(args) ? args : []).slice(0, 6).map((a) => String(a).slice(0, 60))
  let r
  try { r = await COMANDOS[cmd]({ id, jid: id + '@s.whatsapp.net', args, nomeBruto: args.join(' ') }) } catch (e) { console.log('[app] cmd', cmd, e?.message); return { ok: false, texto: 'Erro ao executar. Tente de novo.' } }
  if (!r) return { ok: true, texto: '✅ Feito.' }
  if (typeof r === 'string') return { ok: true, texto: r }
  const out = { ok: true, texto: r.legenda || r.textoAlternativo || '' }
  if (r.imagem && Buffer.isBuffer(r.imagem)) out.img = 'data:image/jpeg;base64,' + r.imagem.toString('base64')
  if (r.paginasInventario) { const imgs = []; try { for await (const p of r.paginasInventario) { if (p?.imagem && Buffer.isBuffer(p.imagem)) imgs.push('data:image/jpeg;base64,' + p.imagem.toString('base64')); if (p?.legenda && !out.texto) out.texto = p.legenda; if (imgs.length >= 3) break } } catch {} if (imgs.length) out.imgs = imgs }
  if (!out.texto && !out.img) out.texto = '✅ Feito.'
  return out
}

// ===== HTTP =====
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Max-Age': '86400' }
const SEG = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' }
function json(res, code, obj) { const s = JSON.stringify(obj); res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...CORS, ...SEG }); res.end(s) }
function corpo(req) { return new Promise((ok) => { let b = ''; req.on('data', (c) => { b += c; if (b.length > 4096) { req.destroy(); ok(null) } }); req.on('end', () => { try { ok(b ? JSON.parse(b) : {}) } catch { ok(null) } }); req.on('error', () => ok(null)) }) }
const limitesIp = new Map()
function limitado(ip, n = 120) { const k = ip, t = Date.now(), v = limitesIp.get(k) || { h: t, n: 0 }; if (t - v.h > 60000) { v.h = t; v.n = 0 } v.n++; limitesIp.set(k, v); return v.n > n }
function servirArquivo(req, res, url) {
  let p = decodeURIComponent(url.split('?')[0]); if (p === '/' || p === '') p = '/index.html'
  const f = normalize(join(PUB, p))
  if (f !== PUB && !f.startsWith(PUB + sep)) { res.writeHead(403); return res.end() }
  fs.readFile(f, (err, data) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain' }); return res.end('Não encontrado') }
    res.writeHead(200, { 'Content-Type': MIME[extname(f).toLowerCase()] || 'application/octet-stream', 'Cache-Control': p === '/sw.js' ? 'no-cache' : 'public, max-age=300', ...SEG }); res.end(data)
  })
}
async function tratar(req, res) {
  const url = req.url || '/', ip = String(req.headers['cf-connecting-ip'] || req.socket.remoteAddress || '?')
  if (req.method === 'OPTIONS') { res.writeHead(204, CORS); return res.end() }
  if (!url.startsWith('/api/')) { if (req.method !== 'GET') { res.writeHead(405); return res.end() } return servirArquivo(req, res, url) }
  if (limitado(ip)) return json(res, 429, { ok: false, erro: 'Muitas requisições.' })
  const rota = url.split('?')[0]
  if (rota === '/api/ping') return json(res, 200, { ok: true, app: 'mds', v: 1 })
  if (rota === '/api/login' && req.method === 'POST') {
    const b = await corpo(req); if (!b) return json(res, 400, { ok: false, erro: 'Pedido inválido.' })
    const r = trocarCodigo(b.codigo); if (r.erro) return json(res, 401, { ok: false, erro: r.erro })
    await carregar().catch(() => {}); const j = buscarJogador(r.id)
    return json(res, 200, { ok: true, token: r.token, nome: j?.nome || '' })
  }
  const auth = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '')
  const id = auth ? idDoToken(auth) : null
  if (!id) return json(res, 401, { ok: false, erro: 'Sessão expirada. Entre de novo.' })
  try { await carregar() } catch {}
  const j = buscarJogador(id)
  if (!j) return json(res, 404, { ok: false, erro: 'Personagem não encontrado.' })
  if (j.banido) return json(res, 403, { ok: false, erro: 'Conta bloqueada.' })
  j.id ??= id
  if (rota === '/api/eu') return json(res, 200, { ok: true, eu: dadosEu(j) })
  if (rota === '/api/cartao') return json(res, 200, await cartao(id))
  if (rota === '/api/mochila') return json(res, 200, { ok: true, ...dadosMochila(j) })
  if (rota === '/api/ranking') { const cat = new URL(url, 'http://x').searchParams.get('cat') || 'poder'; return json(res, 200, { ok: true, ...dadosRanking(cat, id) }) }
  if (rota === '/api/comandos') return json(res, 200, { ok: true, ...catalogo() })
  if (rota === '/api/cmd' && req.method === 'POST') {
    const b = await corpo(req); if (!b) return json(res, 400, { ok: false, erro: 'Pedido inválido.' })
    const r = await executar(id, b.cmd, b.args); return json(res, 200, r)
  }
  if (rota === '/api/sair' && req.method === 'POST') { const e = ler(); delete e.tokens[hash(auth)]; gravar(); return json(res, 200, { ok: true }) }
  return json(res, 404, { ok: false, erro: 'Rota não encontrada.' })
}
let servidor = null
function iniciarServidor() {
  if (servidor) return
  servidor = http.createServer((req, res) => { tratar(req, res).catch((e) => { console.log('[app] erro:', e?.message); try { json(res, 500, { ok: false, erro: 'Erro interno.' }) } catch {} }) })
  servidor.on('error', (e) => { console.log('[app] servidor:', e?.code === 'EADDRINUSE' ? `porta ${PORTA} ocupada (MDS_APP_PORTA=outra)` : e?.message); servidor = null })
  servidor.listen(PORTA, '0.0.0.0', () => console.log(`[app] servidor do app na porta ${PORTA}`))
  servidor.unref?.()
}

// ===== tunel (cloudflared) - da um endereco https publico sozinho =====
let tunel = null, urlTunel = ''
function iniciarTunel() {
  if (tunel || process.env.MDS_APP_SEM_TUNEL) return
  if (spawnSync('cloudflared', ['--version'], { timeout: 5000 }).status !== 0) { console.log('[app] cloudflared não instalado (pkg install cloudflared). O app só abre na rede local.'); return }
  const sobe = () => {
    tunel = spawn('cloudflared', ['tunnel', '--no-autoupdate', '--url', `http://localhost:${PORTA}`], { stdio: ['ignore', 'pipe', 'pipe'] })
    const ver = (d) => { const m = String(d).match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/); if (m && m[0] !== urlTunel) { urlTunel = m[0]; console.log('[app] endereço do app:', urlTunel) } }
    tunel.stdout.on('data', ver); tunel.stderr.on('data', ver)
    tunel.on('exit', () => { tunel = null; urlTunel = ''; setTimeout(sobe, 15000).unref?.() })
  }
  sobe()
  process.on('exit', () => { try { tunel?.kill() } catch {} })
}
const enderecoApp = () => ler().url || urlTunel || ''

// ===== comandos do WhatsApp =====
async function cmdApp({ id, jid, args, quem }) {
  const j = buscarJogador(id); if (!j) return '⚠️ Você precisa ter personagem. Crie com *!criar SeuNome*'
  const sub = String(args?.[0] || '').toLowerCase()
  if (sub === 'sair') { const e = ler(); let n = 0; for (const [h, t] of Object.entries(e.tokens)) if (t.id === id) { delete e.tokens[h]; n++ } gravar(); return `✅ ${n} aparelho(s) desconectado(s) do app.` }
  const cod = novoCodigo(id), url = enderecoApp()
  const msg = `📱 *APP MUNDO DAS SOMBRAS*\n━━━━━━━━━━━━━━━━━━\n${url ? `🔗 Endereço: ${url}\n` : '🔗 Endereço: peça ao admin (o app ainda não está no ar).\n'}🔑 Seu código: *${cod}*\n⏳ Vale 10 minutos e funciona uma vez.\n━━━━━━━━━━━━━━━━━━\nAbra o app, cole o endereço (se pedir) e digite o código.\n⚠️ Não passe esse código pra ninguém.`
  if (String(jid || '').endsWith('@g.us')) {
    const alvo = quem || (id + '@s.whatsapp.net') // 'quem' = numero real de quem mandou (igual ao !comandos); o id pode ser um LID
    try { await SOCK.sendMessage(alvo, { text: msg }); console.log('[app] código enviado no PV de', alvo); return '📩 Mandei seu código de acesso no PV! Se não chegar, mande *!app* direto no privado do bot.' } catch (e) { console.log('[app] falha ao mandar no PV:', e?.message); codigos.delete(cod); return '⚠️ Não consegui te chamar no PV. Mande *!app* direto pra mim no privado.' }
  }
  return msg
}
async function cmdAppUrl({ id, args }) {
  if (!ehAdmin(id)) return '⛔ Só administradores podem usar isso.'
  const u = String(args?.[0] || '').trim()
  if (u === 'limpar') { ler().url = ''; gravar(); return '✅ Endereço fixo removido (volta a usar o túnel).' }
  if (!/^https?:\/\/[^\s]+$/.test(u)) return 'Use: *!appurl https://seu-endereco* (ou *!appurl limpar*)'
  ler().url = u.replace(/\/+$/, ''); gravar(); return `✅ Endereço do app: ${ler().url}`
}
async function cmdAppInfo({ id }) {
  if (!ehAdmin(id)) return '⛔ Só administradores podem usar isso.'
  const e = ler(), n = Object.keys(e.tokens).length
  return `📱 *APP*\n━━━━━━━━━━━━━━━━━━\n🌐 Porta: ${PORTA} · servidor ${servidor ? '✅ no ar' : '❌ parado'}\n🔗 Endereço: ${enderecoApp() || '—'}${e.url ? ' (fixo)' : urlTunel ? ' (túnel)' : ''}\n🔐 Sessões ativas: ${n}\n📂 Arquivos do app: ${fs.existsSync(join(PUB, 'index.html')) ? '✅' : '❌ pasta app/ ausente'}`
}
// sobe sozinho quando o bot liga (nao depende de chegar mensagem do WhatsApp)
setTimeout(async () => {
  try {
    iniciarServidor(); iniciarTunel()
    await carregar().catch(() => {})
    const adm = todosJogadores().find((j) => ehAdmin(j.id))
    if (adm) console.log(`[app] 🔑 código de acesso do admin (${adm.nome}): ${novoCodigo(adm.id)}  (vale 10 min)`)
  } catch (e) { console.log('[app] partida:', e?.message) }
}, 6000).unref?.()
const feitos = new WeakSet()
export function hookApp(sock) { SOCK = sock; try { if (sock && !feitos.has(sock)) { feitos.add(sock); iniciarServidor(); iniciarTunel() } } catch (e) { console.log('[app] hook:', e?.message) } return false }
export function instalarApp(C) { COMANDOS = C; C['!app'] = cmdApp; C['!appurl'] = cmdAppUrl; C['!appinfo'] = cmdAppInfo }
export const _t = { get C() { return COMANDOS }, cartao, dadosEu, dadosMochila, dadosRanking, novoCodigo, trocarCodigo, idDoToken, executar, iniciarServidor, PORTA }
