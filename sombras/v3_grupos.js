// MDS GRUPOS - separa o RPG em varios grupos (principal, mercado, chefes, avisos) sem precisar digitar ID.
// O admin entra no grupo e usa:  !setgrupo principal | mercado | chefes | avisos      (o bot guarda o ID sozinho em dados/grupos.json)
//   !grupos  mostra a configuracao        !grupoid  mostra o ID do grupo onde voce esta        !setgrupo remover <nome>  desfaz
// MODO SO-COMANDOS: no grupo de mercado, quem nao e admin NAO conversa: a mensagem que nao comeca com ! e apagada (o bot precisa ser ADMIN do grupo).
//   !somentecomandos on|off   liga/desliga (admin)
// Regra: um comando de um tipo so funciona no grupo daquele tipo (se esse grupo estiver configurado). O resto funciona em qualquer grupo liberado.
import fs from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { ehAdmin } from './admin.js'

const arquivo = join(dirname(fileURLToPath(import.meta.url)), '..', 'dados', 'grupos.json')
const NOMES = { principal: '🏰 Principal do RPG', mercado: '💰 Mercado e Economia', chefes: '🐉 Chefes e Dungeons', avisos: '📢 Avisos' }

// quais comandos so funcionam em cada grupo (edite a vontade)
const REGRAS = {
  mercado: ['!mercado', '!comprarmercado', '!veranuncio', '!cancelaranuncio', '!anunciar', '!leilao', '!leiloar', '!lance', '!cancelarleilao', '!comprarleilao', '!gashapon', '!gacha'],
  chefes: ['!void', '!krampus', '!anticristo', '!atacarvoid', '!boss', '!atacar', '!mundial', '!am', '!ataquemundial', '!horda', '!defender', '!raid', '!atacarraid',
    '!dungeon', '!dg', '!dungeonsquad', '!masmorra', '!masmorras', '!masmorraagora', '!masmorrarank', '!mmc', '!torre', '!torretop', '!evento', '!eventos', '!relampago'],
}
const DICA = { mercado: 'Mercado e Economia', chefes: 'Chefes e Dungeons' }
const TIPO_DE = {}
for (const [g, lista] of Object.entries(REGRAS)) for (const c of lista) TIPO_DE[c] = g

// no grupo de chefes so funcionam: os comandos de REGRAS.chefes + os de apoio abaixo (o resto pede o grupo principal). Desligar: !somentechefes off
const APOIO_CHEFES = ['!squad', '!perfil', '!p', '!status', '!inv', '!inventario', '!equipar', '!desequipar', '!usar', '!curar', '!descansar', '!skill', '!skills', '!passiva', '!pet', '!pets', '!menu', '!comandos', '!aceitar', '!recusar', '!convidar', '!chefao', '!worldboss', '!chefedemundo', '!golpear', '!participar', '!setgrupo', '!grupos', '!grupoid', '!somentecomandos', '!somentechefes', '!itensclasse', '!app', '!minitorneio', '!mt', '!resgatar', '!vip', '!animado', '!personalizar', '!visual', '!ajuda', '!bordas', '!borda', '!skins', '!skin', '!trocar', '!troca', '!tempo', '!clima', '!renascimento', '!renascer', '!rinha', '!chocar', '!incubadora', '!ovos', '!ovo', '!tutorial', '!guia', '!conquistasdim', '!conqdim', '!semana', '!mineracao', '!minerar', '!pesca', '!pescar', '!infinito', '!inf', '!infinita', '!passe', '!setdim', '!talentos', '!cartas', '!dimadmin', '!senhores', '!sd', '!senhor', '!dimensoes', '!dimensão', '!dimensao', '!dim', '!natal', '!dia', '!diarias', '!enfeitar', '!árvore', '!arvore', '!advento', '!encontro', '!agir', '!moldura', '!encantar', '!runas', '!runa', '!campeoes', '!torneio', '!hc', '!hardcore', '!meta', '!exp', '!expedicao', '!escolher', '!r', '!decreto']
const PERMITIDOS_CHEFES = new Set([...REGRAS.chefes, ...APOIO_CHEFES])
const restritoChefes = () => ler()._restrito?.chefes !== false
const SO_COMANDOS_PADRAO = ['mercado']          // grupos que ja nascem em modo so-comandos
const EXTRAS_MERCADO = ['!gashapon', '!gacha', '!setgrupo', '!grupos', '!grupoid', '!somentecomandos']   // comandos que passam no grupo de mercado mesmo com o filtro antigo do index.js
let COM = {}
let cfg = null
function ler() {
  if (cfg) return cfg
  try { cfg = JSON.parse(fs.readFileSync(arquivo, 'utf8')) } catch { cfg = {} }
  return cfg
}
function gravar() {
  fs.mkdirSync(dirname(arquivo), { recursive: true })
  fs.writeFileSync(arquivo + '.tmp', JSON.stringify(cfg, null, 2)); fs.renameSync(arquivo + '.tmp', arquivo)
}
const grupos = () => Object.entries(ler()).filter(([k, v]) => typeof v === 'string' && NOMES[k])
const nomeDe = (jid) => grupos().find(([, v]) => v === jid)?.[0] || null

// o bot so responde em grupos liberados: esse gancho libera os grupos cadastrados (e deixa !setgrupo / !grupoid rodarem em qualquer grupo)
export function grupoLiberado(jid, texto) {
  if (!String(jid).endsWith('@g.us')) return false
  if (grupos().some(([, v]) => v === jid)) return true
  return /^!(setgrupo|grupoid)(\s|$)/.test(String(texto || ''))
}
// retorna uma mensagem (recusa) se o comando e de OUTRO grupo; senao null
export async function gateGrupo(cmd, jid) {
  if (String(jid).endsWith('@g.us') && ler().chefes === jid && restritoChefes() && !PERMITIDOS_CHEFES.has(cmd))
    return '⚔️ Este grupo é só de *chefes e dungeons*. Use esse comando no grupo principal.'
  const alvo = TIPO_DE[cmd]
  if (!alvo || !String(jid).endsWith('@g.us')) return null
  const c = ler()
  if (!c[alvo] || c[alvo] === jid) return null
  return `📍 Esse comando é do grupo *${DICA[alvo]}*. Use lá, assim o chat principal não fica bagunçado!`
}


// ===== MODO SO-COMANDOS + comandos extras no grupo de mercado (chamado no inicio de sombras() no index.js) =====
const soComandos = (nome) => (ler()._so ? ler()._so[nome] !== false : SO_COMANDOS_PADRAO.includes(nome))
const metaCache = new Map(), avisoT = new Map()
async function adminsDoGrupo(sock, jid) {
  const c = metaCache.get(jid)
  if (c && Date.now() - c.t < 5 * 60 * 1000) return c.ids
  const meta = await sock.groupMetadata(jid)
  const ids = new Set()
  for (const p of meta.participants || []) if (p.admin) for (const x of [p.id, p.lid, p.phoneNumber]) if (x) ids.add(String(x).split(':')[0].split('@')[0])
  metaCache.set(jid, { t: Date.now(), ids }); return ids
}
export async function hookGrupos(sock, msg, jid, texto, id) {
  try {
    if (!String(jid).endsWith('@g.us')) return false
    const nome = nomeDe(jid)
    if (nome !== 'mercado' && nome !== 'chefes') return false
    const t = String(texto || '').trim()
    // comandos novos que o filtro antigo do mercado nao conhece: roda aqui mesmo
    const partes = t.split(/\s+/), cmd = partes[0]
    if (['!setgrupo', '!grupos', '!grupoid', '!somentecomandos'].concat(nome === 'mercado' ? EXTRAS_MERCADO : []).includes(cmd) && typeof COM[cmd] === 'function' && id) {
      const r = await COM[cmd]({ id, args: partes.slice(1), nomeBruto: t.replace(/^\S+\s*/, ''), jid })
      if (r) await sock.sendMessage(jid, typeof r === 'object' && r.imagem ? { image: r.imagem, caption: r.legenda || '' } : { text: String(r) }, { quoted: msg })
      return true
    }
    // modo so-comandos
    if (!soComandos(nome) || msg.key?.fromMe || t.startsWith('!')) return false
    const quem = [msg.key?.participant, msg.key?.participantAlt, msg.key?.participantPn].filter(Boolean).map((x) => String(x).split(':')[0].split('@')[0])
    if (id && ehAdmin(id)) return false
    const admins = await adminsDoGrupo(sock, jid)
    if (quem.some((q) => admins.has(q))) return false
    await sock.sendMessage(jid, { delete: msg.key })
    if (Date.now() - (avisoT.get(jid) || 0) > 3 * 60 * 1000) {
      avisoT.set(jid, Date.now())
      await sock.sendMessage(jid, { text: nome === 'mercado' ? '🛒 Este grupo é só para *comandos* (mercado, leilão, gashapon). Para conversar, use o grupo principal.' : '🐉 Este grupo é só para *comandos* (chefes, dungeons, torre). Para conversar, use o grupo principal.' })
    }
    return true
  } catch (e) { console.log('[grupos] hook:', e?.message); return false }
}
export async function cmdSoComandos({ id, args, jid }) {
  if (!ehAdmin(id)) return '⛔ Só administradores podem usar isso.'
  const nome = nomeDe(jid); if (!nome) return '⚠️ Cadastre este grupo antes com *!setgrupo nome*.'
  const a = String((args || [])[0] || '').toLowerCase()
  if (a !== 'on' && a !== 'off') return `ℹ️ Modo só-comandos neste grupo (*${NOMES[nome]}*): ${soComandos(nome) ? '✅ ligado' : '❌ desligado'}\nUse *!somentecomandos on* ou *off*.`
  const c = ler(); c._so ??= {}; c._so[nome] = a === 'on'; gravar()
  return a === 'on' ? '🔒 Modo só-comandos *ligado*: mensagens comuns de quem não é admin serão apagadas (o bot precisa ser admin do grupo).' : '🔓 Modo só-comandos *desligado*.'
}

export async function cmdSomenteChefes({ id, args }) {
  if (!ehAdmin(id)) return '⛔ Só administradores podem usar isso.'
  const a = String((args || [])[0] || '').toLowerCase()
  if (a !== 'on' && a !== 'off') return `ℹ️ Restrição do grupo Chefes: ${restritoChefes() ? '✅ ligada (só chefes e dungeons)' : '❌ desligada (todos os comandos)'}\nUse *!somentechefes on* ou *off*.`
  const c = ler(); c._restrito ??= {}; c._restrito.chefes = a === 'on'; gravar()
  return a === 'on' ? '🔒 No grupo Chefes agora só funcionam comandos de chefes, dungeons, masmorra e torre.' : '🔓 Todos os comandos liberados no grupo Chefes.'
}
export async function cmdSetGrupo({ id, args, jid }) {
  if (!ehAdmin(id)) return '⛔ Só administradores podem usar isso.'
  if (!jid || !String(jid).endsWith('@g.us')) return '⚠️ Use este comando dentro do grupo que você quer cadastrar.'
  const a = (args || []).map((x) => String(x).toLowerCase())
  if (a[0] === 'remover') {
    const n = a[1]; if (!NOMES[n]) return `⚠️ Use: *!setgrupo remover principal|mercado|chefes|avisos*`
    delete ler()[n]; gravar(); return `🗑️ Grupo *${NOMES[n]}* removido da configuração.`
  }
  const n = a[0]
  if (!NOMES[n]) return `⚠️ Use dentro do grupo: *!setgrupo principal*, *!setgrupo mercado*, *!setgrupo chefes* ou *!setgrupo avisos*.`
  const c = ler(), ja = nomeDe(jid)
  if (ja && ja !== n) delete c[ja]
  c[n] = jid; gravar()
  return `✅ Este grupo agora é *${NOMES[n]}*.\n🆔 ${jid}\n${n === 'mercado' ? 'Comandos de mercado, leilão e gashapon só funcionam aqui.' : n === 'chefes' ? 'Void, boss, mundial, horda, raid, dungeons, masmorras, Masmorra Corrompida (!mmc) e Torre só funcionam aqui. Para travar o chat só em comandos: *!somentecomandos on*.' : n === 'principal' ? 'Os outros grupos continuam funcionando; os comandos de mercado e chefes passam a pedir o grupo certo.' : 'Grupo de avisos registrado.'}\nVeja tudo com *!grupos*.`
}
export async function cmdGrupos({ id }) {
  if (!ehAdmin(id)) return '⛔ Só administradores podem usar isso.'
  const c = ler()
  const lin = Object.entries(NOMES).map(([k, n]) => `${n}: ${typeof c[k] === 'string' ? '✅ ' + c[k] : '❌ não definido'}${k === 'mercado' && c[k] ? (soComandos('mercado') ? ' 🔒 só-comandos' : '') : ''}`)
  return `🧭 *GRUPOS DO RPG*\n━━━━━━━━━━━━━━\n${lin.join('\n')}\n━━━━━━━━━━━━━━\nPara definir, entre no grupo e use *!setgrupo nome*.`
}
export async function cmdGrupoId({ id, jid }) {
  if (!ehAdmin(id)) return '⛔ Só administradores podem usar isso.'
  return `🆔 ID deste grupo:\n${jid}${nomeDe(jid) ? `\n📌 Cadastrado como: ${NOMES[nomeDe(jid)]}` : ''}`
}
export function instalarGrupos(COMANDOS) {
  COM = COMANDOS
  COMANDOS['!somentecomandos'] = cmdSoComandos
  COMANDOS['!somentechefes'] = cmdSomenteChefes
  COMANDOS['!setgrupo'] = cmdSetGrupo
  COMANDOS['!grupos'] = cmdGrupos
  COMANDOS['!grupoid'] = cmdGrupoId
}
export const _t = { gateGrupo, grupoLiberado, ler, hookGrupos }
