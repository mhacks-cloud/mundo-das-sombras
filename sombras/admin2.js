// COMANDOS EXTRAS DE ADMIN (etapa 1): !backup, !jogadores, !ver
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { ehAdmin } from './admin.js'
import { todosJogadores, salvar } from './banco.js'
import { ITENS } from './loja.js'

const RAIZ = fileURLToPath(new URL('../', import.meta.url))
const L = '——————————————'
const negado = () => '⛔ Só administradores podem usar isso.'

const poder = (j) =>
  Math.round((j.ataque || 0) * 2 + (j.defesa || 0) * 1.5 + (j.agilidade || 0) + (j.hpMax || 0) / 5 + (j.mpMax || 0) / 10)

const mais = (j, s) => {
  const n = j.aprimoro && j.aprimoro[s] && Array.isArray(j.aprimoro[s].inc) ? j.aprimoro[s].inc.length : 0
  return n > 0 ? ' +' + n : ''
}

export async function cmdBackup({ id }) {
  if (!ehAdmin(id)) return negado()
  try {
    await salvar()
    const pasta = path.join(RAIZ, 'dados', 'backup')
    fs.mkdirSync(pasta, { recursive: true })
    const data = new Date(Date.now() - 3 * 3600 * 1000).toISOString().slice(0, 19).replace('T', '_').replace(/:/g, '-')
    const nome = `sombras_${data}.json`
    fs.copyFileSync(path.join(RAIZ, 'dados', 'sombras.json'), path.join(pasta, nome))
    const lista = fs.readdirSync(pasta).filter((f) => f.startsWith('sombras_')).sort()
    while (lista.length > 30) fs.unlinkSync(path.join(pasta, lista.shift()))
    return `💾 Backup feito: dados/backup/${nome}\nBackups guardados: ${lista.length}`
  } catch (e) {
    console.log('[backup] erro', e)
    return '⚠️ Não consegui fazer o backup. Veja o erro no Termux.'
  }
}

export async function cmdJogadores({ id }) {
  if (!ehAdmin(id)) return negado()
  const todos = todosJogadores()
  const top = [...todos]
    .sort((a, b) => (b.nivel || 0) - (a.nivel || 0) || (b.xp || 0) - (a.xp || 0))
    .slice(0, 10)
  const linhas = top.map((j, i) => `${i + 1}. *${j.nome}* — Nv ${j.nivel} ${j.classe || ''} — Poder ${poder(j)}`)
  return `👥 *JOGADORES*\n${L}\nTotal: *${todos.length}*\n${L}\n🏆 *Top 10*\n${linhas.join('\n')}`
}

const SLOTS = [
  ['arma', '🗡️ Arma'],
  ['armadura', '🦺 Armadura'],
  ['elmo', '⛑️ Elmo'],
  ['colar', '📿 Colar'],
  ['botas', '👢 Botas'],
  ['anel', '💍 Anel']
]

export async function cmdVer({ id, args }) {
  if (!ehAdmin(id)) return negado()
  const nome = (args || []).join(' ').trim().toLowerCase()
  if (!nome) return 'Use: *!ver Nome*\nO nome é o do personagem (veja em *!ranking*).'
  const j = todosJogadores().find((x) => x.nome.toLowerCase() === nome)
  if (!j) return '⚠️ Jogador não encontrado. Use o nome exato do personagem.'
  const eq = j.equip || {}
  const equips = SLOTS.map(([s, rotulo]) => {
    const it = eq[s] && ITENS[eq[s]] ? `${ITENS[eq[s]].emoji || ''} ${ITENS[eq[s]].nome}${mais(j, s)}` : '_nenhum_'
    return `${rotulo}: ${it}`
  }).join('\n')
  const qtdInv = Object.keys(j.inventario || {}).length
  return (
    `🔎 *FICHA DE ${j.nome}*\n${L}\n` +
    `🆔 ID: ${j.id}\n` +
    `Classe: ${j.classe || '-'}  |  Nv ${j.nivel}  |  Poder ${poder(j)}\n` +
    `XP: ${j.xp}  |  Pontos: ${j.pontos || 0}\n` +
    `❤️ ${j.hp}/${j.hpMax}  |  🔵 ${j.mp}/${j.mpMax}\n` +
    `⚔️ Ataque ${j.ataque}  |  🛡️ Defesa ${j.defesa}  |  💨 Agilidade ${j.agilidade}\n` +
    `💰 Ouro: ${j.ouro}\n${L}\n${equips}\n${L}\n` +
    `🎒 Itens diferentes no inventário: ${qtdInv}`
  )
}

// ETAPA 2: !setnivel, !tirar, !darcartao
import { NIVEL } from './config.js'

const achar2 = (nome) => {
  const n = String(nome || '').trim().toLowerCase()
  return todosJogadores().find((x) => x.nome.toLowerCase() === n) || null
}
const NAO_ACHEI = '⚠️ Jogador não encontrado. Use o nome exato do personagem.'

export async function cmdSetNivel({ id, args }) {
  if (!ehAdmin(id)) return negado()
  const a = args || []
  const ultimo = a[a.length - 1]
  if (a.length < 2 || !/^\d{1,3}$/.test(ultimo)) return 'Use: *!setnivel Nome N*\nEx: !setnivel Kael 20'
  const novo = Number(ultimo)
  if (novo < 1 || novo > 200) return '⚠️ O nível precisa ficar entre 1 e 200.'
  const j = achar2(a.slice(0, -1).join(' '))
  if (!j) return NAO_ACHEI
  const antes = j.nivel
  const d = novo - antes
  j.nivel = novo
  j.xp = 0
  j.pontos = Math.max(0, (j.pontos || 0) + d * NIVEL.pontosPorNivel)
  j.hpMax = Math.max(10, j.hpMax + d * NIVEL.hpPorNivel)
  j.mpMax = Math.max(5, j.mpMax + d * NIVEL.mpPorNivel)
  j.hp = j.hpMax
  j.mp = j.mpMax
  await salvar()
  return `🔧 *${j.nome}* foi do nível ${antes} para o nível *${novo}*.\nPontos livres: ${j.pontos} | HP ${j.hpMax} | MP ${j.mpMax}`
}

export async function cmdTirar({ id, args }) {
  if (!ehAdmin(id)) return negado()
  const a = args || []
  const i = a.findIndex((x, k) => k > 0 && x.toLowerCase() === 'item')
  if (i < 1 || !a[i + 1]) return 'Use: *!tirar Nome item chave [qtd]*\nEx: !tirar Kael item pocao_vida 3'
  const j = achar2(a.slice(0, i).join(' '))
  if (!j) return NAO_ACHEI
  const chave = a[i + 1].toLowerCase()
  const q = a[i + 2] === undefined ? 1 : /^\d{1,4}$/.test(a[i + 2]) ? Number(a[i + 2]) : 0
  if (q < 1) return '⚠️ Quantidade inválida.'
  j.inventario ??= {}
  const tem = j.inventario[chave] || 0
  if (tem < 1) {
    const equipado = Object.values(j.equip || {}).includes(chave)
    return equipado
      ? `⚠️ *${j.nome}* está com esse item equipado. Peça para ele desequipar antes.`
      : `⚠️ *${j.nome}* não tem o item *${chave}* no inventário.`
  }
  const tirar = Math.min(q, tem)
  if (tem - tirar <= 0) delete j.inventario[chave]
  else j.inventario[chave] = tem - tirar
  await salvar()
  const it = ITENS[chave]
  return `🗑️ Tirei ${tirar}x ${it ? it.emoji + ' ' + it.nome : chave} de *${j.nome}*.`
}

export async function cmdDarCartao({ id, args }) {
  if (!ehAdmin(id)) return negado()
  const a = args || []
  if (!a.length) return 'Use: *!darcartao Nome [qtd]*\nEx: !darcartao Kael'
  let j = achar2(a.join(' '))
  let q = 1
  if (!j && a.length > 1 && /^\d{1,2}$/.test(a[a.length - 1])) {
    q = Number(a[a.length - 1])
    j = achar2(a.slice(0, -1).join(' '))
  }
  if (!j) return NAO_ACHEI
  if (q < 1) return '⚠️ Quantidade inválida.'
  j.inventario ??= {}
  j.inventario.cartao_troca_classe = (j.inventario.cartao_troca_classe || 0) + q
  await salvar()
  return `🎴 *${j.nome}* recebeu ${q}x Cartão de Troca de Classe.\nAgora ele pode usar *!trocarclasse N*.`
}

// ETAPA 3: !banir, !desbanir, !manutencao + guarda de acesso
import { buscarJogador } from './banco.js'

const ARQ_MANUT = path.join(RAIZ, 'dados', 'manutencao.json')
let manutencao = false
try {
  manutencao = JSON.parse(fs.readFileSync(ARQ_MANUT, 'utf8')).ligada === true
} catch {}

// Chamada pelo index.js antes de cada comando. Devolve um aviso (texto) se bloquear, ou '' se liberar.
export async function guardaAcesso(cmd, id) {
  try {
    if (ehAdmin(id)) return ''
    if (manutencao) return '🛠️ O RPG está em manutenção agora. Volte daqui a pouco!'
    const j = buscarJogador(id)
    if (j && j.banido) return '🚫 Você está banido do RPG.'
  } catch (e) {
    console.log('[guarda] erro', e)
  }
  return ''
}

const achar3 = (nome) => {
  const n = String(nome || '').trim().toLowerCase()
  return todosJogadores().find((x) => x.nome.toLowerCase() === n) || null
}

export async function cmdBanir({ id, args }) {
  if (!ehAdmin(id)) return negado()
  const nome = (args || []).join(' ').trim()
  if (!nome) return 'Use: *!banir Nome*\nEx: !banir Kael'
  const j = achar3(nome)
  if (!j) return '⚠️ Jogador não encontrado. Use o nome exato do personagem.'
  if (ehAdmin(j.id)) return '⚠️ Não dá para banir um administrador.'
  if (j.banido) return `⚠️ *${j.nome}* já está banido.`
  j.banido = true
  await salvar()
  return `🚫 *${j.nome}* foi banido do RPG.\nPara liberar: *!desbanir ${j.nome}*`
}

export async function cmdDesbanir({ id, args }) {
  if (!ehAdmin(id)) return negado()
  const nome = (args || []).join(' ').trim()
  if (!nome) return 'Use: *!desbanir Nome*\nEx: !desbanir Kael'
  const j = achar3(nome)
  if (!j) return '⚠️ Jogador não encontrado. Use o nome exato do personagem.'
  if (!j.banido) return `⚠️ *${j.nome}* não está banido.`
  delete j.banido
  await salvar()
  return `✅ *${j.nome}* foi desbanido.`
}

export async function cmdManutencao({ id, args }) {
  if (!ehAdmin(id)) return negado()
  const a = String((args || [])[0] || '').toLowerCase()
  if (a !== 'on' && a !== 'off') {
    return `🛠️ Manutenção está *${manutencao ? 'LIGADA' : 'desligada'}*.\nUse: *!manutencao on* ou *!manutencao off*`
  }
  manutencao = a === 'on'
  try {
    fs.writeFileSync(ARQ_MANUT, JSON.stringify({ ligada: manutencao }))
  } catch (e) {
    console.log('[manutencao] erro ao salvar', e)
  }
  return manutencao
    ? '🛠️ Manutenção *LIGADA*. Só administradores usam o RPG agora.'
    : '✅ Manutenção *desligada*. O RPG voltou ao normal.'
}
