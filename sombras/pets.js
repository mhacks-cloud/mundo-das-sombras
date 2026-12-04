import { buscarJogador, salvar } from './banco.js'
import { NOME_JOGO } from './config.js'

const L = '━━━━━━━━━━━━━━━━━━'
export const MAX = 25

export function custoTreino(nivel) {
  return 100 * nivel + (nivel > 10 ? 60 * nivel * (nivel - 10) : 0)
}

export function valorPet(por, nivel) {
  return por * nivel + (nivel > 10 ? por * (nivel - 10) : 0)
}

export const PETS = {
  lobo:      { nome: 'Lobo Sombrio',    emoji: '🐺', campo: 'atk',   rotulo: '⚔️ Ataque',    por: 2, preco: 300,  nivel: 1 },
  tartaruga: { nome: 'Tartaruga Rúnica', emoji: '🐢', campo: 'def',   rotulo: '🛡️ Defesa',    por: 2, preco: 300,  nivel: 1 },
  falcao:    { nome: 'Falcão Veloz',    emoji: '🦅', campo: 'agi',   rotulo: '💨 Agilidade', por: 2, preco: 300,  nivel: 1 },
  fenix:     { nome: 'Fênix',           emoji: '🔥', campo: 'todos', rotulo: '✨ Tudo',      por: 1, preco: 1500, nivel: 10 },
}

export function bonusPet(j) {
  const p = j.pet
  const zero = { atk: 0, def: 0, agi: 0 }
  if (!p || !PETS[p.tipo]) return zero
  const d = PETS[p.tipo]
  const v = valorPet(d.por, p.nivel)
  if (d.campo === 'todos') return { atk: v, def: v, agi: v }
  return { ...zero, [d.campo]: v }
}

function semPersonagem() {
  return `⚠️ Você ainda não tem personagem no *${NOME_JOGO}*.\nCrie o seu com: *!criar SeuNome*`
}

function lista() {
  return Object.entries(PETS).filter(([k, p]) => p.preco < 120000).map(([k, p]) =>
    `${p.emoji} *${p.nome}* (id: ${k})\n   ${p.rotulo} +${p.por} por nível | 💰 ${p.preco} | ⭐ Nv ${p.nivel}+`
  ).join('\n\n')
}

export async function cmdPet({ id, args }) {
  const j = buscarJogador(id)
  if (!j) return semPersonagem()
  const sub = (args[0] || '').toLowerCase()

  if (sub === 'adotar') {
    if (j.pet) return `⚠️ Você já tem o pet *${PETS[j.pet.tipo].nome}*.`
    const k = (args[1] || '').toLowerCase()
    if (!Object.hasOwn(PETS, k)) return `Use: *!pet adotar id*\n\n${lista()}`
    const p = PETS[k]
    if (j.nivel < p.nivel) return `🔒 Esse pet exige o nível *${p.nivel}*.`
    if (j.ouro < p.preco) return `⚠️ Custa *${p.preco}* ouro. Você tem *${j.ouro}*.`
    j.ouro -= p.preco
    j.pet = { tipo: k, nivel: 1 }
    await salvar()
    return `${p.emoji} *PET ADOTADO!*\n${L}\n${p.nome} agora te acompanha.\n${p.rotulo}: +${p.por}\n💰 -${p.preco} ouro\nEvolua com *!pet treinar*`
  }

  if (sub === 'treinar') {
    if (!j.pet) return '⚠️ Você não tem pet. Veja a lista com *!pet*'
    const p = PETS[j.pet.tipo]
    if (j.pet.nivel >= MAX) return `👑 Seu ${p.nome} já está no nível máximo (${MAX}).`
    const custo = custoTreino(j.pet.nivel)
    if (j.ouro < custo) return `⚠️ Treinar custa *${custo}* ouro. Você tem *${j.ouro}*.`
    j.ouro -= custo
    j.pet.nivel += 1
    await salvar()
    return `${p.emoji} *${p.nome} subiu para o nível ${j.pet.nivel}!*\n${L}\n${p.rotulo}: +${valorPet(p.por, j.pet.nivel)}\n💰 -${custo} ouro`
  }

  if (j.pet) {
    const p = PETS[j.pet.tipo]
    const custo = custoTreino(j.pet.nivel)
    return (
      `${p.emoji} *SEU PET*\n${L}\n${p.nome} | ⭐ Nível ${j.pet.nivel}/${MAX}\n` +
      `${p.rotulo}: +${valorPet(p.por, j.pet.nivel)}\n${L}\n` +
      (j.pet.nivel < MAX ? `Treinar: *!pet treinar* (💰 ${custo})` : '👑 Nível máximo!')
    )
  }
  return `🐾 *PETS*\n${L}\n${lista()}\n${L}\nAdotar: *!pet adotar lobo*`
}
