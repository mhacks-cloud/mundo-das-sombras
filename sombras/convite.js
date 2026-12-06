import { gravarJSON } from './gravar_seguro.js'
import fs from 'fs'
import { fileURLToPath } from 'url'
import { buscarJogador, salvar } from './banco.js'

const ARQ = fileURLToPath(new URL('./convites.json', import.meta.url))
let d = { codigos: {}, usou: {}, total: {} }
try { d = { ...d, ...JSON.parse(fs.readFileSync(ARQ, 'utf8')) } } catch {}
const gravar = () => gravarJSON(ARQ, d)

const LINHA = '------------------'
const PREMIO_NOVO = { ouro: 500, pocao: 2 }
const PREMIO_DONO = { ouro: 300, pocao: 1 }
const META = 5, BONUS_META = 2000, DIAS_MAX = 3

function codigoDe(id) {
  for (const [c, i] of Object.entries(d.codigos)) if (i === id) return c
  let c
  do { c = Math.random().toString(36).slice(2, 8).toUpperCase() } while (c.length < 6 || d.codigos[c])
  d.codigos[c] = id
  gravar()
  return c
}

function dar(j, p) {
  j.ouro = (j.ouro || 0) + p.ouro
  j.inventario ??= {}
  j.inventario.pocao_vida = (j.inventario.pocao_vida || 0) + p.pocao
}

export async function cmdConvidar({ id }) {
  const j = buscarJogador(id)
  if (!j) return '⚠️ Crie seu personagem primeiro: *!criar SeuNome*'
  const cod = codigoDe(id)
  const n = d.total[id] || 0
  return (
    `🤝 *CONVIDE AMIGOS*\n${LINHA}\n` +
    `Seu código: *${cod}*\n\n` +
    `O amigo cria o personagem e digita:\n*!convite ${cod}*\n\n` +
    `🎁 Ele ganha ${PREMIO_NOVO.ouro} ouro e ${PREMIO_NOVO.pocao} poções.\n` +
    `💰 Você ganha ${PREMIO_DONO.ouro} ouro e ${PREMIO_DONO.pocao} poção por amigo.\n` +
    `🏆 Com ${META} amigos: bônus de ${BONUS_META} ouro!\n${LINHA}\n` +
    `Amigos convidados: *${n}*`
  )
}

export async function cmdConvite({ id, args }) {
  const j = buscarJogador(id)
  if (!j) return '⚠️ Crie seu personagem primeiro: *!criar SeuNome*'
  const cod = String(args?.[0] || '').toUpperCase().trim()
  if (!cod) return 'Use assim: *!convite CÓDIGO*\nPeça o código ao amigo que te chamou (ele usa *!convidar*).'
  if (d.usou[id]) return '⚠️ Você já usou um código de convite.'
  if (j.criadoEm && Date.now() - j.criadoEm > DIAS_MAX * 864e5)
    return `⚠️ O convite só vale nos primeiros ${DIAS_MAX} dias do personagem.`
  const donoId = d.codigos[cod]
  if (!donoId) return '⚠️ Código não encontrado. Confira com seu amigo.'
  if (donoId === id) return '⚠️ Você não pode usar o seu próprio código.'
  const dono = buscarJogador(donoId)
  if (!dono) return '⚠️ Esse código não é mais válido.'

  dar(j, PREMIO_NOVO)
  dar(dono, PREMIO_DONO)
  d.usou[id] = cod
  d.total[donoId] = (d.total[donoId] || 0) + 1
  let extra = ''
  if (d.total[donoId] === META) { dono.ouro += BONUS_META; extra = `\n🏆 *${dono.nome}* bateu ${META} convites e ganhou ${BONUS_META} ouro!` }
  gravar()
  await salvar()
  return (
    `🎉 *CONVITE ACEITO!*\n${LINHA}\n` +
    `Você ganhou 💰 ${PREMIO_NOVO.ouro} ouro e 🧪 ${PREMIO_NOVO.pocao} Poções de Vida.\n` +
    `*${dono.nome}* também ganhou um prêmio por te chamar.${extra}`
  )
}
