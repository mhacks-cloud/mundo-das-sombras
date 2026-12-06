// CORREIO: envia itens/ouro para outros jogadores, de graca ou cobrando
import fs from 'fs'
import { fileURLToPath } from 'url'
import path from 'path'
import { buscarJogador, todosJogadores, salvar } from './banco.js'
import { ITENS } from './loja.js'

const ARQ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dados', 'correio.json')
const L = '━━━━━━━━━━━━━━'
const DIAS = 7
const MAX_PENDENTES = 20
const PRECO_MAX = 1000000000

const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()

function lerCorreio() {
  if (!fs.existsSync(ARQ)) return { prox: 1, cartas: {} }
  const c = JSON.parse(fs.readFileSync(ARQ, 'utf8'))
  c.cartas ??= {}
  c.prox ??= 1
  return c
}

function gravarCorreio(c) {
  const tmp = ARQ + '.tmp'
  fs.writeFileSync(tmp, JSON.stringify(c))
  fs.renameSync(tmp, ARQ)
}

function achaJogador(nome) {
  const alvo = norm(nome)
  if (!alvo) return null
  const lista = todosJogadores()
    .map((f) => ({ id: f.id, nome: f && f.nome ? String(f.nome) : '' }))
    .filter((x) => x.id && x.nome)
  const exato = lista.filter((x) => norm(x.nome) === alvo)
  if (exato.length === 1) return exato[0]
  if (exato.length > 1) return null
  const parcial = lista.filter((x) => norm(x.nome).startsWith(alvo))
  return parcial.length === 1 ? parcial[0] : null
}

function lerQtd(partes) {
  const ult = partes[partes.length - 1]
  if (partes.length > 1 && norm(ult) === 'tudo') return { qtd: 'tudo', nome: partes.slice(0, -1) }
  if (partes.length > 1 && /^[0-9]+$/.test(ult)) return { qtd: parseInt(ult, 10), nome: partes.slice(0, -1) }
  return { qtd: 1, nome: partes }
}

function achar(fonte, nomeArgs) {
  const busca = norm(nomeArgs.join(' '))
  if (!busca) return []
  const chaves = Object.keys(fonte).filter((k) => fonte[k] > 0 && ITENS[k])
  const exato = chaves.filter((k) => norm(k) === busca || norm(ITENS[k].nome) === busca)
  if (exato.length) return exato
  return chaves.filter((k) => norm(k).includes(busca) || norm(ITENS[k].nome).includes(busca))
}

function darCarta(j, c) {
  j.inventario ??= {}
  if (c.item) j.inventario[c.item] = (j.inventario[c.item] || 0) + c.qtd
  if (c.ouro) j.ouro = (j.ouro || 0) + c.ouro
}

function descricao(c) {
  const partes = []
  if (c.item) partes.push((ITENS[c.item] ? ITENS[c.item].emoji + ' ' + ITENS[c.item].nome : c.item) + ' x' + c.qtd)
  if (c.ouro) partes.push('💰 ' + c.ouro + ' ouro')
  return partes.join(' + ')
}

function diasRestantes(c) {
  return Math.max(1, Math.ceil((c.expira - Date.now()) / 86400000))
}

async function limparVencidas(corr) {
  const agora = Date.now()
  let mudou = false
  for (const [id, c] of Object.entries(corr.cartas)) {
    if (c.expira <= agora) {
      const de = buscarJogador(c.de)
      if (de) darCarta(de, c)
      delete corr.cartas[id]
      mudou = true
    }
  }
  if (mudou) {
    gravarCorreio(corr)
    await salvar()
  }
}

async function enviar(j, id, corr, cobrando, resto) {
  const uso = cobrando
    ? '⚠️ Use: *!correio cobrar Nome preço item qtd*'
    : '⚠️ Use: *!correio enviar Nome item qtd* ou *!correio enviar Nome ouro 500*'
  if (resto.length < 2) return uso
  const dest = achaJogador(resto[0])
  if (!dest) return '⚠️ Não achei nenhum jogador com o nome *' + resto[0] + '*. Use o nome exato do personagem.'
  if (dest.id === id) return '⚠️ Você não pode enviar para você mesmo.'
  if (!buscarJogador(dest.id)) return '⚠️ Não consegui abrir a ficha de ' + dest.nome + '.'
  let args2 = resto.slice(1)
  let preco = 0
  if (cobrando) {
    if (!/^[0-9]+$/.test(args2[0])) return uso
    preco = parseInt(args2[0], 10)
    if (preco < 1 || preco > PRECO_MAX) return '⚠️ Preço inválido (de 1 até ' + PRECO_MAX + ').'
    args2 = args2.slice(1)
    if (!args2.length) return uso
  }
  const pendentes = Object.values(corr.cartas).filter((c) => c.para === dest.id).length
  if (pendentes >= MAX_PENDENTES) return '⚠️ A caixa de ' + dest.nome + ' está cheia. Tente mais tarde.'
  const carta = {
    de: id, deNome: j.nome, para: dest.id, paraNome: dest.nome,
    item: null, qtd: 0, ouro: 0, preco,
    criado: Date.now(), expira: Date.now() + DIAS * 86400000
  }
  if (norm(args2[0]) === 'ouro') {
    if (cobrando) return '⚠️ Não dá para cobrar por ouro. Use *!correio enviar Nome ouro valor*.'
    if (!/^[0-9]+$/.test(String(args2[1] || ''))) return '⚠️ Use: *!correio enviar Nome ouro 500*'
    const v = parseInt(args2[1], 10)
    if (v < 1) return '⚠️ Valor inválido.'
    if ((j.ouro || 0) < v) return '⚠️ Você só tem *' + (j.ouro || 0) + '* ouro.'
    j.ouro -= v
    carta.ouro = v
  } else {
    const { qtd, nome } = lerQtd(args2)
    const achados = achar(j.inventario, nome)
    if (!achados.length) return '⚠️ Não achei esse item na mochila. Veja *!inv*.'
    if (achados.length > 1) {
      return '⚠️ Qual deles?\n' + achados.slice(0, 8).map((k) => '- ' + ITENS[k].nome + ' → use o nome *' + norm(k) + '*').join('\n')
    }
    const k = achados[0]
    const tem = j.inventario[k]
    const q = qtd === 'tudo' ? tem : qtd
    if (!(q >= 1)) return '⚠️ Quantidade inválida.'
    if (q > tem) return '⚠️ Você só tem *' + tem + '* desse item.'
    j.inventario[k] -= q
    if (j.inventario[k] <= 0) delete j.inventario[k]
    carta.item = k
    carta.qtd = q
  }
  const numero = corr.prox
  corr.prox += 1
  carta.id = numero
  corr.cartas[numero] = carta
  gravarCorreio(corr)
  await salvar()
  return '📤 *CARTA #' + numero + ' ENVIADA!*\n' + L + '\nPara: *' + dest.nome + '*\n' + descricao(carta) +
    (preco ? '\n💸 Cobrança: ' + preco + ' ouro' : '\n🎁 Grátis') +
    '\n' + L + '\nAvise ' + dest.nome + ' para usar *!correio*. Vence em ' + DIAS + ' dias.\nCancelar: *!correio cancelar ' + numero + '*'
}

async function coletar(j, id, corr, resto) {
  const alvo = norm(resto[0])
  if (alvo === 'tudo') {
    const gratis = Object.values(corr.cartas).filter((c) => c.para === id && !c.preco)
    if (!gratis.length) return '📭 Você não tem cartas grátis para coletar.'
    for (const c of gratis) {
      darCarta(j, c)
      delete corr.cartas[c.id]
    }
    gravarCorreio(corr)
    await salvar()
    return '📥 *' + gratis.length + ' CARTAS COLETADAS!*\n' + L + '\n' + gratis.map((c) => '• ' + descricao(c) + ' (de ' + c.deNome + ')').join('\n')
  }
  if (!/^[0-9]+$/.test(alvo)) return '⚠️ Use: *!correio coletar número* (veja o número em *!correio*)'
  const c = corr.cartas[alvo]
  if (!c || c.para !== id) return '⚠️ Você não tem essa carta.'
  if (c.preco) {
    if ((j.ouro || 0) < c.preco) return '⚠️ Essa carta custa *' + c.preco + '* ouro. Você tem *' + (j.ouro || 0) + '*.'
    const de = buscarJogador(c.de)
    j.ouro -= c.preco
    if (de) de.ouro = (de.ouro || 0) + c.preco
  }
  darCarta(j, c)
  delete corr.cartas[c.id]
  gravarCorreio(corr)
  await salvar()
  return '📥 *CARTA COLETADA!*\n' + L + '\n' + descricao(c) + (c.preco ? '\n💸 Você pagou ' + c.preco + ' ouro a ' + c.deNome : '')
}

async function recusar(j, id, corr, resto) {
  const alvo = norm(resto[0])
  if (!/^[0-9]+$/.test(alvo)) return '⚠️ Use: *!correio recusar número*'
  const c = corr.cartas[alvo]
  if (!c || c.para !== id) return '⚠️ Você não tem essa carta.'
  const de = buscarJogador(c.de)
  if (de) darCarta(de, c)
  delete corr.cartas[c.id]
  gravarCorreio(corr)
  await salvar()
  return '↩️ Carta #' + c.id + ' recusada e devolvida a ' + c.deNome + '.'
}

async function cancelar(j, id, corr, resto) {
  const alvo = norm(resto[0])
  if (!/^[0-9]+$/.test(alvo)) return '⚠️ Use: *!correio cancelar número*'
  const c = corr.cartas[alvo]
  if (!c || c.de !== id) return '⚠️ Você não enviou essa carta (ou ela já foi coletada).'
  darCarta(j, c)
  delete corr.cartas[c.id]
  gravarCorreio(corr)
  await salvar()
  return '↩️ Carta #' + c.id + ' cancelada. ' + descricao(c) + ' voltou para você.'
}

function caixa(id, corr) {
  const todas = Object.values(corr.cartas)
  const recebidas = todas.filter((c) => c.para === id).sort((x, y) => x.id - y.id)
  const enviadas = todas.filter((c) => c.de === id).sort((x, y) => x.id - y.id)
  let txt = '📬 *CORREIO*\n' + L + '\n📥 *Recebidas* (' + recebidas.length + ')\n'
  if (!recebidas.length) txt += 'Nenhuma carta.\n'
  for (const c of recebidas) {
    txt += '#' + c.id + ' de *' + c.deNome + '*: ' + descricao(c) + (c.preco ? ' | 💸 cobra ' + c.preco + ' ouro' : ' | 🎁 grátis') + ' (vence em ' + diasRestantes(c) + 'd)\n'
  }
  txt += L + '\n📤 *Enviadas, aguardando* (' + enviadas.length + ')\n'
  if (!enviadas.length) txt += 'Nenhuma carta.\n'
  for (const c of enviadas) {
    txt += '#' + c.id + ' para *' + c.paraNome + '*: ' + descricao(c) + (c.preco ? ' | 💸 ' + c.preco + ' ouro' : ' | 🎁 grátis') + '\n'
  }
  txt += L + '\nColetar: *!correio coletar número* (ou *coletar tudo* para as grátis)\nRecusar: *!correio recusar número*\nCancelar envio: *!correio cancelar número*\nEnviar: *!correio enviar Nome item qtd*\nCobrar: *!correio cobrar Nome preço item qtd*'
  return txt
}

async function correio(id, a) {
  const j = buscarJogador(id)
  if (!j) return '⚠️ Você ainda não tem personagem.'
  j.inventario ??= {}
  const corr = lerCorreio()
  await limparVencidas(corr)
  const sub = norm(a[0])
  const resto = a.slice(1)
  if (sub === 'enviar' || sub === 'cobrar') return await enviar(j, id, corr, sub === 'cobrar', resto)
  if (sub === 'coletar' || sub === 'abrir' || sub === 'aceitar' || sub === 'pegar') return await coletar(j, id, corr, resto)
  if (sub === 'recusar') return await recusar(j, id, corr, resto)
  if (sub === 'cancelar') return await cancelar(j, id, corr, resto)
  return caixa(id, corr)
}

export async function cmdCorreio({ id, args }) {
  try {
    return await correio(id, args || [])
  } catch (e) {
    console.log('[correio] erro:', e.message)
    return '⚠️ O correio deu um problema. Tente de novo.'
  }
}
