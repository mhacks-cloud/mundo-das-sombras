// MUNDO DAS SOMBRAS - LOJA, INVENTARIO E EQUIPAMENTOS
import { buscarJogador, salvar } from './banco.js'
import { NOME_JOGO } from './config.js'

const LINHA = '━━━━━━━━━━━━━━━━━━'

// tipo: arma | armadura | consumivel
export const ITENS = {

  varinha_necro_1: {
    nome: 'Varinha do Aprendiz Sombrio',
    emoji: '🪄',
    tipo: 'arma',
    bonus: 5,
    int: 2,
    preco: 100,
    nivel: 1,
    magica: true,
    classe: 'necromante',
    classeNome: 'Necromante'
  },

  manto_necro_1: {
    nome: 'Manto do Aprendiz Sombrio',
    emoji: '🧥',
    tipo: 'armadura',
    bonus: 3,
    int: 1,
    preco: 80,
    nivel: 1,
    classe: 'necromante',
    classeNome: 'Necromante'
  },

  varinha_necro_5: {
    nome: 'Varinha da Cripta',
    emoji: '🦴',
    tipo: 'arma',
    bonus: 12,
    int: 5,
    preco: 400,
    nivel: 5,
    magica: true,
    classe: 'necromante',
    classeNome: 'Necromante'
  },

  manto_necro_5: {
    nome: 'Manto da Cripta',
    emoji: '🧥',
    tipo: 'armadura',
    bonus: 8,
    int: 3,
    preco: 350,
    nivel: 5,
    classe: 'necromante',
    classeNome: 'Necromante'
  },


  dente_goblin:     { nome: 'Dente de Goblin',        emoji: '🦷', tipo: 'material', preco: 40,   nivel: 1 },
  veneno_aranha:    { nome: 'Glândula de Veneno',     emoji: '🕸️', tipo: 'material', preco: 60,   nivel: 1 },
  asa_morcego:      { nome: 'Asa de Morcego',         emoji: '🦇', tipo: 'material', preco: 70,   nivel: 1 },
  carne_podre:      { nome: 'Carne Podre',            emoji: '🥩', tipo: 'material', preco: 50,   nivel: 1 },
  presa_orc:        { nome: 'Presa de Orc',           emoji: '🐗', tipo: 'material', preco: 110,  nivel: 1 },
  pena_harpia:      { nome: 'Pena de Harpia',         emoji: '🪶', tipo: 'material', preco: 130,  nivel: 1 },
  chifre_minotauro: { nome: 'Chifre de Minotauro',    emoji: '🐂', tipo: 'material', preco: 220,  nivel: 1 },
  erva_pantano:     { nome: 'Erva do Pântano',        emoji: '🌿', tipo: 'material', preco: 260,  nivel: 1 },
  lanterna_maldita: { nome: 'Lanterna Amaldiçoada',   emoji: '🏮', tipo: 'material', preco: 420,  nivel: 1 },
  osso_ogro:        { nome: 'Osso de Ogro',           emoji: '🦴', tipo: 'material', preco: 520,  nivel: 1 },
  filacterio:       { nome: 'Filactério Quebrado',    emoji: '📿', tipo: 'material', preco: 800,  nivel: 1 },
  garra_quimera:    { nome: 'Garra de Quimera',       emoji: '🦁', tipo: 'material', preco: 1100, nivel: 1 },
  cristal_gelo:     { nome: 'Cristal de Gelo Eterno', emoji: '🧊', tipo: 'material', preco: 1800, nivel: 1 },
  essencia_elite:   { nome: 'Essência de Elite',      emoji: '☠️', tipo: 'material', preco: 900,  nivel: 1 },
  alma_sombria:     { nome: 'Alma Sombria',           emoji: '👁️', tipo: 'material', preco: 3000, nivel: 1 },

  gosma_sombria: { nome: 'Gosma Sombria', emoji: '🟢', tipo: 'material', preco: 30, nivel: 1 },
  nucleo_slime: { nome: 'Núcleo de Slime', emoji: '🫧', tipo: 'material', preco: 180, nivel: 1 },
  presa_lobo: { nome: 'Presa de Lobo', emoji: '🐺', tipo: 'material', preco: 45, nivel: 1 },
  pelo_trevas: { nome: 'Pelo das Trevas', emoji: '🌑', tipo: 'material', preco: 90, nivel: 1 },
  coracao_lobo: { nome: 'Coração de Lobo Alfa', emoji: '❤️', tipo: 'material', preco: 400, nivel: 1 },
  costela_antiga: { nome: 'Costela Antiga', emoji: '🦴', tipo: 'material', preco: 40, nivel: 1 },
  cranio_runico: { nome: 'Crânio Rúnico', emoji: '💀', tipo: 'material', preco: 220, nivel: 1 },
  essencia_espectral: { nome: 'Essência Espectral', emoji: '👻', tipo: 'material', preco: 80, nivel: 1 },
  lagrima_fantasma: { nome: 'Lágrima de Fantasma', emoji: '💧', tipo: 'material', preco: 350, nivel: 1 },
  fragmento_obsidiana: { nome: 'Fragmento de Obsidiana', emoji: '⬛', tipo: 'material', preco: 100, nivel: 1 },
  nucleo_golem: { nome: 'Núcleo de Golem', emoji: '🔶', tipo: 'material', preco: 700, nivel: 1 },
  chifre_demonio: { nome: 'Chifre de Demônio', emoji: '😈', tipo: 'material', preco: 150, nivel: 1 },
  chama_infernal: { nome: 'Chama Infernal', emoji: '🔥', tipo: 'material', preco: 500, nivel: 1 },
  selo_demoniaco: { nome: 'Selo Demoníaco', emoji: '🔱', tipo: 'material', preco: 1200, nivel: 1 },
  pergaminho_antigo: { nome: 'Pergaminho Antigo', emoji: '📜', tipo: 'material', preco: 120, nivel: 1 },
  runa_torre: { nome: 'Runa da Torre', emoji: '🔷', tipo: 'material', preco: 300, nivel: 1 },
  coroa_quebrada: { nome: 'Coroa Quebrada', emoji: '👑', tipo: 'material', preco: 1500, nivel: 1 },
  coracao_titan: { nome: 'Coração de Titã', emoji: '🫀', tipo: 'material', preco: 3000, nivel: 1 },
  estrela_caida: { nome: 'Estrela Caída', emoji: '🌠', tipo: 'material', preco: 5000, nivel: 1 },
  pedra_bruta:     { nome: 'Pedra Bruta',     emoji: '🪨', tipo: 'material', preco: 20,   nivel: 1 },
  osso_antigo:     { nome: 'Osso Antigo',     emoji: '🦴', tipo: 'material', preco: 35,   nivel: 1 },
  gema_rubi:       { nome: 'Gema Rubi',       emoji: '🟥', tipo: 'material', preco: 150,  nivel: 1 },
  gema_safira:     { nome: 'Gema Safira',     emoji: '🟦', tipo: 'material', preco: 250,  nivel: 1 },
  cristal_sombrio: { nome: 'Cristal Sombrio', emoji: '🔮', tipo: 'material', preco: 600,  nivel: 1 },
  diamante_negro:  { nome: 'Diamante Negro',  emoji: '💎', tipo: 'material', preco: 1500, nivel: 1 },
  espada_ferro:       { nome: 'Espada de Ferro',      emoji: '🗡️', tipo: 'arma',      bonus: 5,  preco: 100,  nivel: 1 },
  espada_aco:         { nome: 'Espada de Aço',        emoji: '⚔️', tipo: 'arma',      bonus: 12, preco: 400,  nivel: 5 },
  lamina_sombria:     { nome: 'Lâmina Sombria',       emoji: '🌑', tipo: 'arma',      bonus: 22, preco: 1200, nivel: 10 },
  couro:              { nome: 'Armadura de Couro',    emoji: '🦺', tipo: 'armadura',  bonus: 3,  preco: 80,   nivel: 1 },
  cota_malha:         { nome: 'Cota de Malha',        emoji: '⛓️', tipo: 'armadura',  bonus: 8,  preco: 350,  nivel: 5 },
  armadura_obsidiana: { nome: 'Armadura de Obsidiana', emoji: '🛡️', tipo: 'armadura',  bonus: 15, preco: 1100, nivel: 10 },
  pocao_vida:         { nome: 'Poção de Vida',        emoji: '🧪', tipo: 'consumivel', efeito: 'hp', valor: 50, preco: 60, nivel: 1 },
  pocao_mana:         { nome: 'Poção de Mana',        emoji: '💧', tipo: 'consumivel', efeito: 'mp', valor: 40, preco: 50, nivel: 1 },
}

const SLOT = { anel: { campo: 'agilidade', rotulo: '💍 Agilidade' }, colar: { campo: 'ataque', rotulo: '📿 Ataque' }, elmo: { campo: 'defesa', rotulo: '🪖 Defesa' }, botas: { campo: 'hpMax', rotulo: '🥾 Vida máx' }, arma: { campo: 'ataque', rotulo: '⚔️ Ataque' }, armadura: { campo: 'defesa', rotulo: '🛡️ Defesa' } }

const semAcento = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

function semPersonagem() {
  return `⚠️ Você ainda não tem personagem no *${NOME_JOGO}*.\nCrie o seu com: *!criar SeuNome*`
}

function preparar(j) {
  j.inventario ??= {}
  j.equip ??= { arma: null, armadura: null }
}

function acharItem(entrada) {
  if (!entrada) return null
  const e = semAcento(entrada).replace(/-/g, '_')
  return Object.hasOwn(ITENS, e) ? e : null
}

function qtdArg(valor, padrao = 1) {
  if (valor === undefined) return padrao
  if (/^\d{1,4}$/.test(valor)) return Number(valor)
  return null
}

function dar(j, chave, qtd) {
  j.inventario[chave] = (j.inventario[chave] || 0) + qtd
}

function tirar(j, chave, qtd) {
  j.inventario[chave] -= qtd
  if (j.inventario[chave] <= 0) delete j.inventario[chave]
}

function textoItem(chave) {
  const base = textoItemBase(chave)
  const it = ITENS[chave]
  return it && it.int ? (base || '') + ' +' + it.int + ' INT' : base
}

const ROT_STAT = { arma: 'Ataque', colar: 'Ataque', armadura: 'Defesa', elmo: 'Defesa', botas: 'Vida máx', anel: 'Agilidade' }
const ABREV = { arma: 'Atq', colar: 'Atq', armadura: 'Def', elmo: 'Def', botas: 'Vida', anel: 'Agi' }

function textoItemBase(chave) {
  const it = ITENS[chave]
  let det
  if (ROT_STAT[it.tipo]) det = `+${it.bonus} ${ROT_STAT[it.tipo]}`
  else if (it.tipo === 'material') det = 'vale ' + Math.floor(it.preco * 0.5) + ' ouro'
  else if (chave === 'cartao_troca_classe') det = 'uso único, use !trocarclasse'
  else if (it.efeito === 'hp') det = `cura ${it.valor} de vida`
  else if (it.efeito === 'mp' || it.efeito === 'mana') det = `restaura ${it.valor} de mana`
  else det = 'item especial'
  return `${it.emoji} *${it.nome}* (${det})`
}

const fmtN = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.')
const POR_PAG_LOJA = 8
const CATS_LOJA = {
  armas: { titulo: '⚔️ ARMAS', tipo: 'arma' },
  armaduras: { titulo: '🛡️ ARMADURAS', tipo: 'armadura' },
  consumiveis: { titulo: '🧪 CONSUMÍVEIS', tipo: 'consumivel' },
}

// itens que o jogador pode ver/comprar na loja, do mais fraco ao mais forte
function itensDaLoja(j, tipo) {
  return Object.entries(ITENS)
    .filter(([, it]) => it.tipo === tipo && !it.raridade && !it.forja && !it.exclusivo && Number.isFinite(it.preco) &&
      (!it.classe || it.classe === j.classe || (j.classe === 'necromante' && it.classe === 'mago')))
    .sort((x, y) => (x[1].nivel - y[1].nivel) || (x[1].preco - y[1].preco))
}

const bonusEquipado = (j, tipo) => (j.equip && j.equip[tipo] && ITENS[j.equip[tipo]] ? ITENS[j.equip[tipo]].bonus || 0 : 0)

function deltaTxt(j, it) {
  if (!ABREV[it.tipo] || it.tipo !== 'arma' && it.tipo !== 'armadura') return ''
  const d = it.bonus - bonusEquipado(j, it.tipo)
  return d > 0 ? ` ▲+${d}` : d < 0 ? ` ▼${d}` : ' ＝'
}

function linhaLoja(j, k, it) {
  const marca = j.nivel < it.nivel ? '🔒' : j.ouro < it.preco ? '💸' : '•'
  return `${marca} ${textoItem(k)}${deltaTxt(j, it)}\n    💰 ${fmtN(it.preco)} · Nv ${it.nivel}`
}

export async function cmdLoja({ id, args }) {
  const j = buscarJogador(id)
  if (!j) return semPersonagem()
  preparar(j)
  const a = (args || []).map(String)
  const cat = a.map((x) => { const n = semAcento(x); return n.length >= 3 ? Object.keys(CATS_LOJA).find((c) => c.startsWith(n)) : null }).find(Boolean)
  const cab = `🏪 *LOJA - ${NOME_JOGO}*\n${LINHA}\n💰 Ouro: *${fmtN(j.ouro)}* · ⭐ Nível *${j.nivel}*\n${LINHA}\n`

  if (!cat) {
    const resumo = Object.entries(CATS_LOJA).map(([c, d]) => `${d.titulo} (${itensDaLoja(j, d.tipo).length}) → *!loja ${c}*`).join('\n')
    const rec = []
    for (const tipo of ['arma', 'armadura']) {
      const atual = bonusEquipado(j, tipo)
      const melhor = itensDaLoja(j, tipo).filter(([, it]) => it.nivel <= j.nivel && it.bonus > atual).sort((x, y) => y[1].bonus - x[1].bonus)[0]
      if (melhor) {
        const [k, it] = melhor
        const falta = it.preco > j.ouro ? ` _(faltam ${fmtN(it.preco - j.ouro)})_` : ''
        rec.push(`• ${textoItem(k)}${deltaTxt(j, it)} — 💰 ${fmtN(it.preco)}${falta}`)
      }
    }
    return cab + resumo + '\n\n🎯 *Upgrade recomendado*\n' + (rec.length ? rec.join('\n') : '_Você já tem o melhor equipamento disponível pro seu nível._') +
      `\n${LINHA}\nComprar: *!comprar nome [qtd]*`
  }

  const lista = itensDaLoja(j, CATS_LOJA[cat].tipo)
  const paginas = Math.max(1, Math.ceil(lista.length / POR_PAG_LOJA))
  const pg = Math.min(paginas, Math.max(1, Number(a.find((x) => /^\d{1,3}$/.test(x))) || 1))
  const fatia = lista.slice((pg - 1) * POR_PAG_LOJA, pg * POR_PAG_LOJA)
  return cab + `${CATS_LOJA[cat].titulo}  _(pág ${pg}/${paginas})_\n\n` +
    (fatia.length ? fatia.map(([k, it]) => linhaLoja(j, k, it)).join('\n') : '_Nada à venda._') +
    `\n${LINHA}\n🔒 nível baixo · 💸 ouro insuficiente · ▲▼ vs equipado\n` +
    (pg < paginas ? `Próxima: *!loja ${cat} ${pg + 1}*\n` : '') + 'Comprar: *!comprar nome [qtd]*'
}

// acha item na mochila por id OU nome (sem acento, parcial)
function resolverInv(j, nomeArgs) {
  const busca = _norm((nomeArgs || []).join(' '))
  if (!busca) return { chave: null, erro: null }
  const meus = Object.keys(j.inventario || {}).filter((k) => j.inventario[k] > 0 && ITENS[k])
  let r = meus.filter((k) => _norm(k) === busca || _norm(ITENS[k].nome) === busca)
  if (!r.length) r = meus.filter((k) => _norm(k).includes(busca) || _norm(ITENS[k].nome).includes(busca))
  if (r.length === 1) return { chave: r[0], erro: null }
  if (r.length > 1) return { chave: null, erro: '⚠️ Qual deles?\n' + r.slice(0, 8).map((k) => '• ' + ITENS[k].nome + ' → *' + k + '*').join('\n') }
  return { chave: null, erro: '⚠️ Não achei esse item na mochila. Veja *!inv*.' }
}

export async function cmdComprar({ id, args }) {
  const j = buscarJogador(id)
  if (!j) return semPersonagem()
  preparar(j)
  const a = (args || []).map(String)
  if (!a.length) return 'Use: *!comprar nome [qtd]*\nEx: *!comprar espada de ferro* | *!comprar pocao de vida 3*'
  let qtd = 1
  let nomeArgs = a
  if (a.length > 1 && /^\d{1,4}$/.test(a[a.length - 1])) {
    qtd = Number(a[a.length - 1])
    nomeArgs = a.slice(0, -1)
  }
  if (!(qtd >= 1)) return '⚠️ Quantidade inválida.'
  const busca = _norm(nomeArgs.join(' '))
  const casa = (lista) => {
    let r = lista.filter((k) => _norm(k) === busca || _norm(ITENS[k].nome) === busca)
    if (!r.length) r = lista.filter((k) => _norm(k).includes(busca) || _norm(ITENS[k].nome).includes(busca))
    return r
  }
  const todos = Object.keys(ITENS)
  const naLoja = todos.filter((k) => {
    const x = ITENS[k]
    if (x.classe === "necromante" && j.classe !== "necromante") return false
    return !x.forja && !x.exclusivo && !x.raridade && Number.isFinite(x.preco) && ['arma', 'armadura', 'consumivel'].includes(x.tipo)
  })
  const achados = casa(naLoja)
  if (!achados.length) {
    if (casa(todos).length) return '⚠️ Esse item não é vendido na loja. Só dá pra conseguir na forja, em eventos, dungeons, chefes ou no leilão.'
    return '⚠️ Item não encontrado. Veja a lista em *!loja*'
  }
  if (achados.length > 1) {
    return '⚠️ Qual deles?\n' + achados.map((k) => '• ' + ITENS[k].nome + ' → *!comprar ' + _norm(ITENS[k].nome) + '*').join('\n')
  }
  const chave = achados[0]
  const it = ITENS[chave]
  if (it.tipo !== 'consumivel' && qtd > 1) return '⚠️ Equipamentos são comprados um por vez.'
  if (j.nivel < it.nivel) return `⚠️ Você precisa do nível *${it.nivel}* para comprar *${it.nome}*.`
  if (it.tipo !== 'consumivel' && (j.inventario[chave] || 0) > 0) {
    return `⚠️ Você já tem *${it.nome}* no inventário. Use *!equipar ${_norm(it.nome)}*`
  }
  if (it.tipo !== 'consumivel' && Object.values(j.equip).includes(chave)) {
    return `⚠️ Você já está usando *${it.nome}*.`
  }
  const total = it.preco * qtd
  if (j.ouro < total) return `⚠️ Ouro insuficiente. Custa *${total}* e você tem *${j.ouro}*.`
  j.ouro -= total
  dar(j, chave, qtd)
  await salvar()
  return (
    `🛒 *COMPRA REALIZADA!*\n${LINHA}\n` +
    `${it.emoji} ${it.nome} x${qtd}\n💰 -${total} ouro (restam ${j.ouro})\n${LINHA}\n` +
    (it.tipo === 'consumivel' ? `Use com: *!usar ${chave}*` : `Equipe com: *!equipar ${chave}*`)
  )
}

export async function cmdInventario({ id }) {
  const j = buscarJogador(id)
  if (!j) return semPersonagem()
  preparar(j)
  const eq = (slot) => (j.equip[slot] ? textoItem(j.equip[slot]) : '_vazio_')
  const itens = Object.entries(j.inventario || {}).filter(([k, q]) => typeof q === 'number' && q > 0)
  const _nome = (k) => { try { return textoItem(k) } catch { return k } }
  const _linha = ([k, q]) => '• ' + _nome(k) + ' x' + q + ' — id: *' + k + '*'
  const _cons = [], _equ = [], _out = []
  for (const e of itens) {
    const it = ITENS[e[0]]
    if (!it) _out.push(e)
    else if (it.tipo === 'consumivel') _cons.push(e)
    else if (SLOT[it.tipo]) _equ.push(e)
    else _out.push(e)
  }
  const _sec = (t, arr) => arr.length ? '*' + t + '* (' + arr.length + ')\n' + arr.map(_linha).join('\n') + '\n\n' : ''
  const lista = itens.length
    ? (_sec('🧪 CONSUMÍVEIS', _cons) + _sec('⚔️ EQUIPAMENTOS', _equ) + _sec('🎫 ESPECIAIS E MATERIAIS', _out)).trim()
    : '_Nenhum item._'
  return (
    `🎒 *INVENTÁRIO DE ${j.nome.toUpperCase()}*\n${LINHA}\n` +
    `💰 Ouro: *${j.ouro}*\n${LINHA}\n` +
    `*EQUIPADO*\n⚔️ Arma: ${eq('arma')}\n🛡️ Armadura: ${eq('armadura')}\n📿 Colar: ${eq('colar')}\n🪖 Elmo: ${eq('elmo')}\n🥾 Botas: ${eq('botas')}\n${LINHA}\n` +
    `*MOCHILA*\n${lista}\n${LINHA}\n` +
    'Comandos: *!equipar id* | *!desequipar arma/armadura* | *!usar id* | *!vender nome [qtd]* | *!vender materiais*'
  )
}

export async function cmdEquipar({ id, args }) {
  const j = buscarJogador(id)
  if (!j) return semPersonagem()
  preparar(j)
  const r = resolverInv(j, args)
  const chave = r.chave
  if (!chave) return r.erro || 'Use: *!equipar nome*\nVeja seus itens em *!inventario*'
  const it = ITENS[chave]
  if (it.tipo === 'consumivel') return '⚠️ Isso é consumível. Use *!usar ' + chave + '*'
  if (!(j.inventario[chave] > 0)) return '⚠️ Você não tem esse item no inventário.'
  if (j.nivel < it.nivel) return `⚠️ Você precisa do nível *${it.nivel}* para equipar *${it.nome}*.`
  const slot = SLOT[it.tipo]
    if (!slot) return '⚠️ Esse item não pode ser equipado.'
    if (it.classe && j.classe !== it.classe && !(j.classe === 'necromante' && it.classe === 'mago')) return '⚠️ Esse item é exclusivo da classe *' + it.classeNome + '*.'
  let troca = ''
  const antigo = j.equip[it.tipo]
  if (antigo) {
    j[slot.campo] = (j[slot.campo] || 0) - ITENS[antigo].bonus
    dar(j, antigo, 1)
    troca = `\n↩️ ${ITENS[antigo].nome} voltou para a mochila.`
  }
  tirar(j, chave, 1)
  j.equip[it.tipo] = chave
  j[slot.campo] = (j[slot.campo] || 0) + it.bonus
  await salvar()
  return (
    `✅ *EQUIPADO!*\n${LINHA}\n${it.emoji} ${it.nome}\n` +
    `${slot.rotulo}: *${j[slot.campo]}* (+${it.bonus})${troca}`
  )
}

export async function cmdDesequipar({ id, args }) {
  const j = buscarJogador(id)
  if (!j) return semPersonagem()
  preparar(j)
  const alvo = semAcento(args[0] || '')
  const slotNome = alvo === 'arma' ? 'arma' : alvo === 'armadura' ? 'armadura' : ['colar', 'elmo', 'botas', 'anel'].includes(alvo) ? alvo : null
  if (!slotNome) return 'Use: *!desequipar arma* ou *!desequipar armadura*'
  const atual = j.equip[slotNome]
  if (!atual) return `⚠️ Você não tem ${slotNome} equipada.`
  const slot = SLOT[slotNome]
  j[slot.campo] -= ITENS[atual].bonus
  j.equip[slotNome] = null
  dar(j, atual, 1)
  await salvar()
  return `✅ *${ITENS[atual].nome}* guardado na mochila.\n${slot.rotulo}: *${j[slot.campo]}*`
}

export async function cmdUsar({ id, args }) {
  const j = buscarJogador(id)
  if (!j) return semPersonagem()
  preparar(j)
  const a = (args || []).map(String)
  let qtd = 1
  if (a.length > 1 && /^\d{1,3}$/.test(a[a.length - 1])) qtd = Math.max(1, Number(a.pop()))
  const r = resolverInv(j, a)
  const chave = r.chave
  if (!chave) return r.erro || 'Use: *!usar nome [qtd]*\nExemplo: *!usar pocao de vida 3*'
  const it = ITENS[chave]
  if (it.tipo !== 'consumivel') return '⚠️ Esse item não é consumível. Use *!equipar ' + chave + '*'
  const campo = it.efeito === 'mana' ? 'mp' : it.efeito
  if (campo !== 'hp' && campo !== 'mp') return '⚠️ Esse item não pode ser usado por aqui.'
  const max = campo === 'hp' ? j.hpMax : j.mpMax
  if (j[campo] >= max) return `✅ Sua ${campo === 'hp' ? 'vida' : 'mana'} já está cheia.`
  const precisa = Math.ceil((max - j[campo]) / it.valor)
  const n = Math.min(qtd, j.inventario[chave], precisa)
  const antes = j[campo]
  j[campo] = Math.min(max, j[campo] + it.valor * n)
  tirar(j, chave, n)
  await salvar()
  return (
    `${it.emoji} *${it.nome}* x${n} usada${n > 1 ? 's' : ''}!\n${LINHA}\n` +
    `${campo === 'hp' ? '❤️ Vida' : '🔵 Mana'}: ${antes} ➜ *${j[campo]}/${max}*`
  )
}

const LIMITE_VENDA_LOTE = 50
const _norm = (t) => semAcento(String(t || '')).toLowerCase().replace(/[_-]/g, ' ').trim()

export async function cmdVender({ id, args }) {
  const j = buscarJogador(id)
  if (!j) return semPersonagem()
  preparar(j)
  const a = (args || []).map(String)
  if (!a.length) return 'Use: *!vender nome [qtd]*\nEx: *!vender peixe 10* | *!vender tudo peixe* | *!vender materiais*'

  if (['materiais', 'material'].includes(_norm(a[0])) && a.length === 1) {
    let total = 0
    const linhas = []
    for (const [k, q] of Object.entries(j.inventario || {})) {
      const it = ITENS[k]
      if (!it || it.tipo !== 'material' || it.forja || it.exclusivo) continue
      if (!(q > 0) || !Number.isFinite(it.preco)) continue
      const unit = Math.floor(it.preco * 0.5)
      if (unit > LIMITE_VENDA_LOTE) continue
      const g = unit * q
      tirar(j, k, q)
      j.ouro += g
      total += g
      linhas.push('• ' + it.emoji + ' ' + it.nome + ' x' + q + ' → ' + g)
    }
    if (!linhas.length) return '⚠️ Nenhum material comum para vender.'
    await salvar()
    return '💰 *VENDA EM LOTE!*\n' + LINHA + '\n' + linhas.join('\n') + '\n' + LINHA + '\nTotal: *+' + total + '* ouro (você tem ' + j.ouro + ')\n_Materiais que valem mais de ' + LIMITE_VENDA_LOTE + ' ouro cada ficam de fora. Venda com *!vender nome*._'
  }

  let qtd = 1
  let nomeArgs = a
  const ult = _norm(a[a.length - 1])
  if (a.length > 1 && (ult === 'tudo' || /^\d{1,4}$/.test(ult))) {
    qtd = ult === 'tudo' ? 'tudo' : Number(ult)
    nomeArgs = a.slice(0, -1)
  } else if (a.length > 1 && _norm(a[0]) === 'tudo') {
    qtd = 'tudo'
    nomeArgs = a.slice(1)
  }

  const busca = _norm(nomeArgs.join(' '))
  const meus = Object.keys(j.inventario || {}).filter((k) => j.inventario[k] > 0 && ITENS[k])
  let achados = meus.filter((k) => _norm(k) === busca || _norm(ITENS[k].nome) === busca)
  if (!achados.length) achados = meus.filter((k) => _norm(k).includes(busca) || _norm(ITENS[k].nome).includes(busca))
  if (!achados.length) return '⚠️ Não achei esse item na mochila. Veja *!inv*.'
  if (achados.length > 1) {
    return '⚠️ Qual deles?\n' + achados.map((k) => '• ' + ITENS[k].nome + ' → *!vender ' + _norm(k) + '*').join('\n')
  }

  const chave = achados[0]
  const it = ITENS[chave]
  const tem = j.inventario[chave] || 0
  if (it.forja || it.exclusivo) return '⚠️ Armas da forja e relíquias raras não podem ser vendidas pro mercador. Venda no *!leiloar*.'
  if (!Number.isFinite(it.preco)) return '⚠️ Esse item não pode ser vendido.'
  const q = qtd === 'tudo' ? tem : qtd
  if (!(q >= 1)) return '⚠️ Quantidade inválida.'
  if (q > tem) return '⚠️ Você só tem *' + tem + '* desse item.'
  const ganho = Math.floor(it.preco * 0.5) * q
  tirar(j, chave, q)
  j.ouro += ganho
  await salvar()
  return '💰 *VENDA REALIZADA!*\n' + LINHA + '\n' + it.emoji + ' ' + it.nome + ' x' + q + '\n+' + ganho + ' ouro (total ' + j.ouro + ')'
}
