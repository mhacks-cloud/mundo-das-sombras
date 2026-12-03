import fs from 'fs'
import { multXp } from './xpbonus.js'
import { readFile, writeFile, rename, mkdir } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buscarJogador, todosJogadores, salvar } from './banco.js'
import { NOME_JOGO, NIVEL, xpParaProximoNivel } from './config.js'
import { sortearRaridade } from './raridade.js'
import { BERKAS, ehFimDeSemanaBR, hojeBR, fimDoDiaBR, sortearDropBerkas, bonusSetBerkas } from './berkas.js'

const L = '━━━━━━━━━━━━━━━━━━'
const pasta = join(dirname(fileURLToPath(import.meta.url)), '..', 'dados')
const arquivo = join(pasta, 'boss.json')
const ESPERA = 5 * 60 * 1000
const DURACAO = 24 * 60 * 60 * 1000

const BOSSES = [
  { nome: 'Dragão de Cinzas', emoji: '🐉', hp: 3000, atk: 40, def: 15 },
  { nome: 'Hidra Sombria', emoji: '🐍', hp: 5000, atk: 55, def: 20 },
  { nome: 'Titã de Obsidiana', emoji: '🗿', hp: 8000, atk: 70, def: 30 },
  { nome: 'Rei Lich', emoji: '💀', hp: 12000, atk: 90, def: 35 },
]

let estado = null
let fila = Promise.resolve()

async function carregarBoss() {
  if (estado) return
  try { estado = JSON.parse(await readFile(arquivo, 'utf8')) }
  catch { estado = { contador: 0, atual: null } }
}

function salvarBoss() {
  fila = fila.then(async () => {
    await mkdir(pasta, { recursive: true })
    const tmp = arquivo + '.tmp'
    await writeFile(tmp, JSON.stringify(estado, null, 2), 'utf8')
    await rename(tmp, arquivo)
  }).catch((e) => console.log('[sombras] erro boss:', e.message))
  return fila
}

export async function garantir() {
  await carregarBoss()
  const b = estado.atual
  if (ehFimDeSemanaBR() && estado.berkasDia !== hojeBR()) {
    const nj = Math.max(1, todosJogadores().length)
    const hpB = Math.round(BERKAS.hp * (1 + 0.3 * Math.min(nj - 1, 10)))
    estado.berkasDia = hojeBR()
    estado.atual = { ...BERKAS, hp: hpB, hpMax: hpB, expira: fimDoDiaBR(), dano: {}, berkas: true }
    await salvarBoss()
    return estado.atual
  }
  if (b && b.hp > 0 && b.expira > Date.now()) return b
  const n = Math.max(1, todosJogadores().length)
  const base = BOSSES[estado.contador % BOSSES.length]
  const hp = Math.round(base.hp * (1 + 0.3 * Math.min(n - 1, 10)))
  estado.contador += 1
  estado.atual = { ...base, hp, hpMax: hp, expira: Date.now() + DURACAO, dano: {} }
  await salvarBoss()
  return estado.atual
}

const barra = (a, m, t = 10) => {
  const c = Math.max(0, Math.min(t, Math.round((a / m) * t)))
  return '█'.repeat(c) + '░'.repeat(t - c)
}

function tempo(ms) {
  const t = Math.ceil(ms / 1000)
  const h = Math.floor(t / 3600)
  const m = Math.floor((t % 3600) / 60)
  if (h > 0) return `${h}h ${m}min`
  return m > 0 ? `${m}min ${t % 60}s` : `${t}s`
}

function semPersonagem() {
  return `⚠️ Você ainda não tem personagem no *${NOME_JOGO}*.\nCrie o seu com: *!criar SeuNome*`
}

function subirNiveis(j) {
  let s = 0
  while (j.xp >= xpParaProximoNivel(j.nivel)) {
    j.xp -= xpParaProximoNivel(j.nivel)
    j.nivel += 1
    j.pontos += NIVEL.pontosPorNivel
    j.hpMax += NIVEL.hpPorNivel
    j.mpMax += NIVEL.mpPorNivel
    s += 1
  }
  if (s > 0) { j.hp = j.hpMax; j.mp = j.mpMax }
  return s
}

function topDano(b) {
  const top = Object.entries(b.dano).sort((x, y) => y[1] - x[1]).slice(0, 5)
  if (!top.length) return '_Ninguém atacou ainda._'
  return top.map(([pid, d], i) => {
    const p = buscarJogador(pid)
    return `${i + 1}º ${p ? p.nome : '?'} - 💥 ${d}`
  }).join('\n')
}

export async function cmdBoss({ id }) {
  const j = buscarJogador(id)
  if (!j) return semPersonagem()
  const b = await garantir()
  const falta = (j.ultimoBoss || 0) + ESPERA - Date.now()
  return (
    `${b.emoji} *CHEFE GLOBAL: ${b.nome.toUpperCase()}*\n${L}\n` +
    `❤️ ${b.hp}/${b.hpMax}\n[${barra(b.hp, b.hpMax)}]\n` +
    `⚔️ Ataque ${b.atk} | 🛡️ Defesa ${b.def}\n` +
    `⏳ Some em ${tempo(b.expira - Date.now())}\n${L}\n` +
    `🏆 *MAIORES DANOS*\n${topDano(b)}\n${L}\n` +
    `Atacar: *!atacar* (a cada 5 min)\n` +
    (falta > 0 ? `⏳ Seu próximo ataque em ${tempo(falta)}` : '✅ Você pode atacar agora!') +
    `\n🎁 Quem participar ganha XP e ouro quando ele cair.`
  )
}

export async function cmdAtacar({ id }) {
  const j = buscarJogador(id)
  if (!j) return semPersonagem()
  const b = await garantir()
  const falta = (j.ultimoBoss || 0) + ESPERA - Date.now()
  if (falta > 0) return `⏳ Você está cansado! Espere *${tempo(falta)}* para atacar de novo.`
  if (j.hp < j.hpMax * 0.2) return `🩸 Vida muito baixa (${j.hp}/${j.hpMax}). Use *!descansar* ou *!usar pocao_vida*.`

  let atk = j.ataque, def = j.defesa
  const sb = bonusSetBerkas(j)
  atk += sb.atk
  def += sb.def
  const bf = j.buff
  if (bf && bf.ate > Date.now()) { atk += bf.atk; def += bf.def }

  let dano = Math.max(5, Math.round((atk * 5 + j.nivel * 2 - b.def * 0.5) * (0.85 + Math.random() * 0.3)))
  const crit = Math.random() < 0.1
  if (crit) dano *= 2
  dano = Math.min(dano, b.hp)
  b.hp -= dano
  b.dano[id] = (b.dano[id] || 0) + dano
  const rec = Math.max(3, Math.round((b.atk - def * 0.5) * (0.85 + Math.random() * 0.3)))
  j.hp = Math.max(1, j.hp - rec)
  j.ultimoBoss = Date.now()

  let r =
    `${b.emoji} *ATAQUE AO ${b.nome.toUpperCase()}!*\n${L}\n` +
    `💥 Você causou *${dano}* de dano${crit ? ' 🎯 CRÍTICO!' : ''}\n` +
    `🩸 O chefe te acertou: -${rec} vida (${j.hp}/${j.hpMax})\n` +
    `❤️ Chefe: ${b.hp}/${b.hpMax}\n[${barra(b.hp, b.hpMax)}]\n`

  if (b.hp <= 0) {
    const linhas = []
    for (const [pid, d] of Object.entries(b.dano)) {
      const p = buscarJogador(pid)
      if (!p) continue
      p.inventario ??= {}
      const share = d / b.hpMax
      const raro = sortearRaridade(p, ['espada_aco', 'cota_malha', 'lamina_sombria', 'armadura_obsidiana'], 0.05)
      if (b.berkas) {
      const got = sortearDropBerkas(p, share)
      if (got) {
        (b.dropsBerkas ??= []).push('🌟 ' + p.nome + ' dropou ' + got + '!')
        console.log('[berkas] drop:', p.nome, got)
      }
    }
    let xp = 150 + p.nivel * 15 + Math.round(share * 1500)
      let ouro = 200 + Math.round(share * 2000)
      if (pid === id) {
        ouro += 300
        p.inventario.pocao_vida = (p.inventario.pocao_vida || 0) + 2
      }
      p.xp += Math.round(xp * multXp(p))
      p.ouro += ouro
      const s = subirNiveis(p)
      linhas.push(`• ${p.nome}${raro ? ' 🎁 ' + raro : ''}: +${xp} XP, +${ouro} ouro${pid === id ? ' (+golpe final)' : ''}${s > 0 ? ` 🌟 Nv ${p.nivel}` : ''}`)
    }
    r += `\n💀 *O CHEFE CAIU!*\n${L}\n🎁 *RECOMPENSAS*\n${linhas.join('\n')}\n${L}\n🏆 Golpe final: ${j.nome} (+300 ouro e 2 poções)\nUm novo chefe surge com *!boss*`
  }
  if (b.dropsBerkas && b.dropsBerkas.length) r += '\n🌟 *DROPS DO BERKAS*\n' + b.dropsBerkas.join('\n') + '\n'
  await salvar()
  await salvarBoss()
  const img = (b.hp <= 0 && imagemBoss(b, '_derrotado')) || imagemBoss(b)
  return img ? { imagem: img, legenda: r } : r
}

async function criarBerkas() {
  const nj = Math.max(1, todosJogadores().length)
  const hpB = Math.round(BERKAS.hp * (1 + 0.3 * Math.min(nj - 1, 10)))
  estado.berkasDia = hojeBR()
  estado.atual = { ...BERKAS, hp: hpB, hpMax: hpB, expira: fimDoDiaBR(), dano: {}, berkas: true }
  await salvarBoss()
  return estado.atual
}
export async function spawnBerkas() {
  await carregarBoss()
  const b = estado.atual
  if (b && b.berkas && b.hp > 0 && b.expira > Date.now()) return null
  return criarBerkas()
}
export async function berkasAuto() {
  await carregarBoss()
  if (!(ehFimDeSemanaBR() && estado.berkasDia !== hojeBR())) return null
  return criarBerkas()
}

const PASTA_BOSSES = join(dirname(fileURLToPath(import.meta.url)), '..', 'imagens', 'bosses')
function imagemBoss(b, sufixo = '') {
  const nome = String(b.nome || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '')
  for (const ext of ['jpg', 'jpeg', 'png', 'webp']) {
    const f = join(PASTA_BOSSES, nome + sufixo + '.' + ext)
    if (fs.existsSync(f)) { try { return fs.readFileSync(f) } catch {} }
  }
  return null
}
