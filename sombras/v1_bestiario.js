// MDS V1 - BESTIÁRIO
// Registra cada monstro derrotado em !cacar. Marcos de abates dão ouro e Glória.
// Monstros fracos demais para o seu nível (o !cacar nunca mais sorteia) aparecem
// como "superados", então dá para completar o livro subindo de nível.
import {
  buscarJogador, salvar, estado, semPersonagem, fmt, semAcento, LINHA, barra,
} from './v1_util.js'
import { ganharGloria } from './v1_gloria.js'
import * as batalha from './batalha.js'
import * as extra from './monstrosextra.js'
import { MONSTROS_ALTO } from './monstros_alto.js'
import { MONSTROS_ALTO2 } from './monstros_alto2.js'
import { MONSTROS_V2 } from './v2_conteudo.js'

const POR_PAGINA = 10
// abates -> título e recompensa (multiplicada pelo nível mínimo do monstro)
const MARCOS = [
  { abates: 10,   titulo: 'Caçador',  ouro: [200, 10],   gloria: 0 },
  { abates: 50,   titulo: 'Veterano', ouro: [600, 30],   gloria: 1 },
  { abates: 250,  titulo: 'Mestre',   ouro: [2000, 100], gloria: 2 },
  { abates: 1000, titulo: 'Lenda',    ouro: [8000, 300], gloria: 5 },
]
const MARCO_ESPECIES = { cada: 10, ouro: 1500, gloria: 2 } // a cada 10 espécies abatidas

let catalogoCache = null

const listasNormais = () => [
  batalha.MONSTROS, batalha.MONSTROS_NOVOS, extra.MONSTROS_EXTRA, MONSTROS_ALTO, MONSTROS_ALTO2, MONSTROS_V2,
]

// lista todos os monstros que existem no jogo (sem repetir)
export function catalogo() {
  if (catalogoCache) return catalogoCache
  const fontes = [...listasNormais().map((l) => [l, false]), [extra.LENDARIOS, true]]
  const vistos = new Map()
  for (const [lista, lendario] of fontes) {
    if (!Array.isArray(lista)) continue
    for (const m of lista) {
      if (!m || typeof m.nome !== 'string' || vistos.has(m.nome)) continue
      vistos.set(m.nome, {
        nome: m.nome, emoji: m.emoji || '👾', minNivel: Number(m.minNivel) || 1,
        lendario: lendario || /\[LEND/i.test(m.nome),
      })
    }
  }
  catalogoCache = [...vistos.values()].sort((a, b) => a.minNivel - b.minNivel || a.nome.localeCompare(b.nome))
  return catalogoCache
}

// O combate adaptativo pode escolher monstros antigos. Não marcar como superados.
function superados() { return new Set() }

// O bestiário original já registra cada vitória. Copia somente o histórico anterior
// para os marcos V1, sem recontar a vitória atual nem pagar recompensas retroativas.
export function importarHistorico(j, atual = null) {
  const e = estado(j)
  if (e.historicoBestiarioImportado) return false
  for (const [nome, r] of Object.entries(j.bestiario || {})) {
    if (!r || typeof r !== 'object') continue
    const kills = Math.max(0, Math.floor(Number(r.kills) || 0) - (nome === atual ? 1 : 0))
    if (!kills) continue
    const prev = e.bestiario[nome]
    if (!prev || (prev.kills || 0) < kills) e.bestiario[nome] = { kills, emoji: r.emoji || '', primeira: r.primeira || Date.now() }
  }
  e.marcos = Math.max(e.marcos || 0, Math.floor(especiesAbatidas(e) / MARCO_ESPECIES.cada))
  e.historicoBestiarioImportado = true
  return true
}

const ehElite = (nome) => /\[ELITE\]/i.test(nome)

function tituloDe(abates) {
  let t = 'Avistado'
  for (const m of MARCOS) if (abates >= m.abates) t = m.titulo
  return t
}

const especiesAbatidas = (e) => Object.keys(e.bestiario).filter((n) => !ehElite(n)).length

// registra um abate. Retorna as mensagens para mostrar ao jogador.
export function registrarAbate(j, nome, emoji = '') {
  const e = estado(j)
  const msgs = []
  const novo = !Object.hasOwn(e.bestiario, nome)
  if (novo) e.bestiario[nome] = { kills: 0, primeira: Date.now(), emoji }
  const reg = e.bestiario[nome]
  if (emoji && !reg.emoji) reg.emoji = emoji
  reg.kills += 1
  if (novo) msgs.push(`📖 *Novo no Bestiário:* ${emoji} ${nome}`)

  const info = catalogo().find((m) => m.nome === nome)
  const nv = info ? info.minNivel : 10
  for (const m of MARCOS) {
    if (reg.kills === m.abates) {
      const ouro = m.ouro[0] + m.ouro[1] * nv
      j.ouro += ouro
      ganharGloria(j, m.gloria)
      msgs.push(
        `🏅 *${m.titulo} de ${nome}* (${m.abates} abates)! +${fmt(ouro)} ouro` +
        (m.gloria ? ` e +${m.gloria} 💠` : ''),
      )
    }
  }
  const marcos = Math.floor(especiesAbatidas(e) / MARCO_ESPECIES.cada)
  while (e.marcos < marcos) {
    e.marcos += 1
    j.ouro += MARCO_ESPECIES.ouro
    ganharGloria(j, MARCO_ESPECIES.gloria)
    msgs.push(
      `🌟 *${e.marcos * MARCO_ESPECIES.cada} espécies abatidas!* ` +
      `+${fmt(MARCO_ESPECIES.ouro)} ouro e +${MARCO_ESPECIES.gloria} 💠`,
    )
  }
  return msgs
}

function resumo(j) {
  const e = estado(j)
  const cat = catalogo()
  const sup = superados(j)
  const abatidas = cat.filter((m) => Object.hasOwn(e.bestiario, m.nome))
  const antigas = cat.filter((m) => sup.has(m.nome) && !Object.hasOwn(e.bestiario, m.nome))
  const registradas = abatidas.length + antigas.length
  const abatesTotal = Object.values(e.bestiario).reduce((s, r) => s + (r.kills || 0), 0)
  const elites = Object.entries(e.bestiario).filter(([n]) => ehElite(n)).reduce((s, [, r]) => s + r.kills, 0)
  const recentes = Object.entries(e.bestiario)
    .sort((a, b) => (b[1].primeira || 0) - (a[1].primeira || 0))
    .slice(0, 3)
    .map(([n, r]) => `${r.emoji || '👾'} ${n}`)
  const proximo = (Math.floor(especiesAbatidas(e) / MARCO_ESPECIES.cada) + 1) * MARCO_ESPECIES.cada
  const totalPag = Math.max(1, Math.ceil(cat.length / POR_PAGINA))
  return (
    `📖 *BESTIÁRIO*\n${LINHA}\n` +
    `🔎 Registradas: *${registradas}/${cat.length}*\n` +
    `[${barra(registradas, cat.length, 12)}]\n` +
    `⚔️ Abatidas por você: ${abatidas.length}` +
    (antigas.length ? ` • 📜 Superadas: ${antigas.length}` : '') + '\n' +
    `🗡️ Abates totais: ${fmt(abatesTotal)}\n` +
    `☠️ Elites derrotados: ${fmt(elites)}\n` +
    `🌟 Próximo marco: ${proximo} espécies abatidas (+${fmt(MARCO_ESPECIES.ouro)} ouro e ${MARCO_ESPECIES.gloria} 💠)\n` +
    (recentes.length ? `🆕 Recentes: ${recentes.join(' • ')}\n` : '') +
    `${LINHA}\n` +
    `• *!marcos 1* … *!marcos ${totalPag}* — lista por nível\n` +
    '• *!marcos nome* — detalhes de um monstro\n' +
    '🏅 Marcos por monstro: 10 • 50 • 250 • 1000 abates'
  )
}

function pagina(j, n) {
  const e = estado(j)
  const cat = catalogo()
  const sup = superados(j)
  const total = Math.max(1, Math.ceil(cat.length / POR_PAGINA))
  if (!Number.isInteger(n) || n < 1 || n > total) return `⚠️ Página inválida. Use de 1 a ${total}.`
  const itens = cat.slice((n - 1) * POR_PAGINA, n * POR_PAGINA).map((m) => {
    const r = e.bestiario[m.nome]
    if (r) return `${m.emoji} *${m.nome}*${m.lendario ? ' 🌟' : ''}\n     ⚔️ ${fmt(r.kills)} abates • ${tituloDe(r.kills)}`
    if (sup.has(m.nome)) return `📜 ${m.emoji} ${m.nome} — superado (fraco demais para você)`
    return `❔ ??? — aparece a partir do nível ${m.minNivel}`
  })
  return `📖 *BESTIÁRIO* — página ${n}/${total}\n${LINHA}\n${itens.join('\n')}\n${LINHA}\n➡️ *!marcos ${(n % total) + 1}*`
}

function detalhe(j, busca) {
  const e = estado(j)
  const q = semAcento(busca)
  const nomes = Object.keys(e.bestiario).filter((n) => semAcento(n).includes(q))
  if (nomes.length === 0) return `⚠️ Você ainda não registrou nenhum monstro chamado *${busca}*.`
  if (nomes.length > 1) return 'Vários resultados:\n' + nomes.slice(0, 8).map((n) => `• ${n}`).join('\n')
  const nome = nomes[0]
  const r = e.bestiario[nome]
  const prox = MARCOS.find((m) => r.kills < m.abates)
  const info = catalogo().find((m) => m.nome === nome)
  return (
    `${r.emoji || '👾'} *${nome}*\n${LINHA}\n` +
    `🏷️ Título: *${tituloDe(r.kills)}*\n` +
    `⚔️ Abates: ${fmt(r.kills)}\n` +
    (info ? `📈 Aparece a partir do nível ${info.minNivel}\n` : '') +
    `🗓️ Primeiro abate: ${new Date(r.primeira || Date.now()).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' })}\n` +
    (prox
      ? `🎯 Próximo marco: ${prox.titulo} em ${prox.abates} abates (faltam ${fmt(prox.abates - r.kills)})`
      : '👑 Você alcançou todos os marcos deste monstro!')
  )
}

export async function cmdBestiario({ id, args }) {
  const j = buscarJogador(id)
  if (!j) return semPersonagem()
  if (importarHistorico(j)) await salvar()
  if (!args.length) return resumo(j)
  if (/^\d+$/.test(args[0])) return pagina(j, Number(args[0]))
  return detalhe(j, args.join(' '))
}
