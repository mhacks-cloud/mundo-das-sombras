import { buscarJogador, salvar } from './banco.js'
import { PETS, cmdPet, valorPet } from './pets.js'
import { chocarOvo, PRECO_SO_OVO } from './pets_ovos.js'

const L = '---------------'

Object.assign(PETS, {
  fenrir:    { nome: 'Fenrir',    emoji: '🌑', campo: 'atk',   rotulo: '⚔️ Ataque',     por: 3, preco: 800,  nivel: 5 },
  grifo:     { nome: 'Grifo',     emoji: '🪽', campo: 'agi',   rotulo: '💨 Agilidade',  por: 3, preco: 1200, nivel: 8 },
  minotauro: { nome: 'Minotauro', emoji: '🐂', campo: 'atk',   rotulo: '⚔️ Ataque',     por: 3, preco: 1200, nivel: 8 },
  unicornio: { nome: 'Unicórnio', emoji: '🦄', campo: 'todos', rotulo: '✨ Tudo',        por: 1, preco: 1000, nivel: 8 },
  kraken:    { nome: 'Kraken',    emoji: '🦑', campo: 'def',   rotulo: '🛡️ Defesa',     por: 3, preco: 1500, nivel: 10 },
  medusa:    { nome: 'Medusa',    emoji: '🗿', campo: 'agi',   rotulo: '💨 Agilidade',  por: 4, preco: 2000, nivel: 12 },
  cerbero:   { nome: 'Cérbero',   emoji: '🐕', campo: 'atk',   rotulo: '⚔️ Ataque',     por: 4, preco: 2500, nivel: 15 },
  hidra:     { nome: 'Hidra',     emoji: '🐍', campo: 'def',   rotulo: '🛡️ Defesa',     por: 4, preco: 2500, nivel: 15 },
  dragao:    { nome: 'Dragão',    emoji: '🐉', campo: 'todos', rotulo: '✨ Tudo',        por: 2, preco: 5000, nivel: 20 }
})

function listaTroca(j) {
  const guardados = j.petsGuardados || {}
  return Object.entries(PETS).filter(([k, p]) => p.preco < PRECO_SO_OVO || (j.pet && j.pet.tipo === k) || guardados[k]).map(([k, p]) => {
    const ativo = j.pet && j.pet.tipo === k
    const nv = ativo ? j.pet.nivel : guardados[k]
    let info
    if (nv) info = (ativo ? '✅ ativo' : '📦 guardado') + ' | Nv ' + nv + ' = ' + p.rotulo + ' +' + valorPet(p.por, nv)
    else info = p.rotulo + ' +' + p.por + '/nível | 💰 ' + p.preco + ' | 🔒 Nv ' + p.nivel
    return p.emoji + ' *' + p.nome + '* (id: ' + k + ')\n   ' + info
  }).join('\n\n')
}

export async function cmdPet2(ctx) {
  const sub = ((ctx.args || [])[0] || '').toLowerCase()
  if (sub === 'chocar') return await chocarOvo(buscarJogador(ctx.id), ctx.args, PETS, salvar)
  if (sub === 'adotar' || sub === 'trocar') {
    const alvo = (ctx.args[1] || '').toLowerCase()
    if (PETS[alvo] && PETS[alvo].preco >= PRECO_SO_OVO) {
      const jj = buscarJogador(ctx.id)
      if (jj && !(jj.pet && jj.pet.tipo === alvo) && !(jj.petsGuardados && jj.petsGuardados[alvo])) return '🥚 Esse pet não pode ser comprado. Ele só vem de ovos (*!pet chocar*).'
    }
  }
  if (sub !== 'trocar' && sub !== 'meus') return cmdPet(ctx)

  const j = buscarJogador(ctx.id)
  if (!j) return '⚠️ Você precisa ter personagem. Crie com *!criar SeuNome*'
  j.petsGuardados ??= {}

  if (sub === 'meus') {
    const linhas = []
    if (j.pet && PETS[j.pet.tipo]) linhas.push(`${PETS[j.pet.tipo].emoji} *${PETS[j.pet.tipo].nome}* Nv ${j.pet.nivel} ✅ (ativo)`)
    for (const [k, n] of Object.entries(j.petsGuardados)) {
      if (PETS[k]) linhas.push(`${PETS[k].emoji} ${PETS[k].nome} Nv ${n} (id: ${k})`)
    }
    if (!linhas.length) return '⚠️ Você não tem pets. Veja a lista com *!pet*'
    return `🐾 *SEUS PETS*\n${L}\n${linhas.join('\n')}\n\nTrocar: *!pet trocar id*`
  }

  const k = (ctx.args[1] || '').toLowerCase()
  if (!Object.hasOwn(PETS, k)) return `⚠️ Use: *!pet trocar id*\n${listaTroca(j)}`
  if (j.pet && j.pet.tipo === k) return '✅ Esse já é o seu pet ativo.'
  const p = PETS[k]
  const guardado = j.petsGuardados[k]
  let msg
  if (guardado) {
    msg = `${p.emoji} *${p.nome}* voltou a te acompanhar! (Nv ${guardado})`
  } else {
    if (j.nivel < p.nivel) return `🔒 Esse pet exige o nível *${p.nivel}*.`
    if ((j.ouro || 0) < p.preco) return `⚠️ Custa *${p.preco}* ouro. Você tem *${j.ouro || 0}*.`
    j.ouro -= p.preco
    msg = `${p.emoji} *${p.nome}* agora te acompanha! (Nv 1)\n💰 -${p.preco} ouro`
  }
  if (j.pet) j.petsGuardados[j.pet.tipo] = j.pet.nivel
  delete j.petsGuardados[k]
  j.pet = { tipo: k, nivel: guardado || 1 }
  await salvar()
  return `🐾 *PET TROCADO!*\n${L}\n${msg}`
}
