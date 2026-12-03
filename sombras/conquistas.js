import { buscarJogador, salvar } from './banco.js'
import { NOME_JOGO } from './config.js'

const L = '━━━━━━━━━━━━━━━━━━'
const raro = (j) =>
  [...Object.keys(j.inventario || {}), ...Object.values(j.equip || {}).filter(Boolean)]
    .some((k) => /^(raro|epico|lendario)_/.test(k))

const C = [
  { k: 'nv5',  nome: 'Nível 5',  tit: '🗡️ Aventureiro', ouro: 100,  ok: (j) => j.nivel >= 5 },
  { k: 'nv10', nome: 'Nível 10', tit: '⚔️ Veterano',    ouro: 300,  ok: (j) => j.nivel >= 10 },
  { k: 'nv20', nome: 'Nível 20', tit: '👑 Lenda',       ouro: 1000, ok: (j) => j.nivel >= 20 },
  { k: 't10',  nome: 'Torre: andar 10', tit: '🗼 Escalador',    ouro: 200,  ok: (j) => (j.torre?.andar || 0) >= 10 },
  { k: 't30',  nome: 'Torre: andar 30', tit: '🏔️ Conquistador', ouro: 600,  ok: (j) => (j.torre?.andar || 0) >= 30 },
  { k: 't50',  nome: 'Torre: andar 50', tit: '🌟 Rei da Torre', ouro: 1500, ok: (j) => (j.torre?.andar || 0) >= 50 },
  { k: 'pvp1', nome: '1 vitória no PvP',   tit: '🤺 Duelista',   ouro: 150, ok: (j) => (j.pvp?.vitorias || 0) >= 1 },
  { k: 'pvp10', nome: '10 vitórias no PvP', tit: '🏟️ Gladiador', ouro: 800, ok: (j) => (j.pvp?.vitorias || 0) >= 10 },
  { k: 'seq7', nome: 'Sequência diária de 7', tit: '🔥 Fiel', ouro: 300, ok: (j) => (j.daily?.seq || 0) >= 7 },
  { k: 'gld',  nome: 'Entrar numa guilda', tit: '🏯 Companheiro', ouro: 150, ok: (j) => !!j.guilda },
  { k: 'pet',  nome: 'Adotar um pet',      tit: '🐾 Domador',     ouro: 150, ok: (j) => !!j.pet },
  { k: 'evo',  nome: 'Evoluir a classe',   tit: '✨ Transcendido', ouro: 500, ok: (j) => (j.evolucao || 0) >= 1 },
  { k: 'rico', nome: 'Ter 5000 de ouro',   tit: '💎 Magnata',     ouro: 500, ok: (j) => j.ouro >= 5000 },
  { k: 'raro', nome: 'Ter um item raro',   tit: '🔷 Caçador de Relíquias', ouro: 400, ok: raro },
]

const semPersonagem = () => `⚠️ Você ainda não tem personagem no *${NOME_JOGO}*.\nCrie o seu com: *!criar SeuNome*`

export async function cmdConquistas({ id }) {
  const j = buscarJogador(id)
  if (!j) return semPersonagem()
  j.conquistas ??= {}
  const novas = []
  for (const c of C) {
    if (!j.conquistas[c.k] && c.ok(j)) {
      j.conquistas[c.k] = Date.now()
      j.ouro += c.ouro
      novas.push(c)
    }
  }
  if (novas.length) await salvar()
  const feitas = C.filter((c) => j.conquistas[c.k]).length
  const lista = C.map((c) => `${j.conquistas[c.k] ? '✅' : '⬜'} ${c.nome}${j.conquistas[c.k] ? '' : ` (💰 ${c.ouro})`}`).join('\n')
  const aviso = novas.length
    ? `🎉 *NOVAS CONQUISTAS!*\n${novas.map((c) => `${c.tit} (+${c.ouro} ouro)`).join('\n')}\n${L}\n`
    : ''
  return `🏅 *CONQUISTAS* (${feitas}/${C.length})\n${L}\n${aviso}${lista}\n${L}\nCada conquista libera um título: *!titulo*`
}

export async function cmdTitulo({ id, args }) {
  const j = buscarJogador(id)
  if (!j) return semPersonagem()
  j.conquistas ??= {}
  const meus = C.filter((c) => j.conquistas[c.k])
  if (args[0] === 'limpar') {
    delete j.tituloAtivo
    await salvar()
    return '✅ Título removido. Volta o título automático por nível.'
  }
  if (!args[0]) {
    if (!meus.length) return '🏷️ Você ainda não tem títulos. Use *!conquistas* para liberar.'
    return `🏷️ *SEUS TÍTULOS*\n${L}\n${meus.map((c, i) => `*${i + 1}.* ${c.tit}`).join('\n')}\n${L}\nUsar: *!titulo 1*\nRemover: *!titulo limpar*\nAtual: ${j.tituloAtivo || '_automático_'}`
  }
  const c = meus[Number(args[0]) - 1]
  if (!c) return '⚠️ Título inválido. Veja a lista com *!titulo*'
  j.tituloAtivo = c.tit
  await salvar()
  return `✅ Título ativo: *${c.tit}*\nEle aparece no seu *!perfil*.`
}
