// ARMAZEM: guarda itens fora da mochila
import { buscarJogador, salvar } from './banco.js'
import { ITENS } from './loja.js'

const LIMITE = 100 // tipos diferentes de item guardados
const L = '━━━━━━━━━━━━━━'
const EQUIP = ['arma', 'armadura', 'elmo', 'botas', 'colar', 'anel']

const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()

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

const cheio = (j) => Object.keys(j.armazem).length >= LIMITE

function mover(de, para, k, q) {
  de[k] -= q
  if (de[k] <= 0) delete de[k]
  para[k] = (para[k] || 0) + q
}

export async function cmdArmazem({ id, args }) {
  const j = buscarJogador(id)
  if (!j) return '⚠️ Você ainda não tem personagem.'
  j.inventario ??= {}
  j.armazem ??= {}
  const a = args || []
  const sub = norm(a[0])
  const resto = a.slice(1)

  if (sub === 'guardar' || sub === 'depositar') {
    if (!resto.length) return '⚠️ Use: *!armazem guardar nome qtd* ou *!armazem guardar sobras*'
    if (resto.length === 1 && norm(resto[0]) === 'sobras') {
      let n = 0
      for (const [k, q] of Object.entries(j.inventario)) {
        const it = ITENS[k]
        if (!it || !(q > 0) || !EQUIP.includes(it.tipo)) continue
        if (!j.armazem[k] && cheio(j)) break
        mover(j.inventario, j.armazem, k, q)
        n++
      }
      if (!n) return '🎒 Você não tem equipamentos soltos na mochila para guardar.'
      await salvar()
      return '📦 ' + n + ' tipos de equipamento guardados no armazém.'
    }
    const { qtd, nome } = lerQtd(resto)
    const achados = achar(j.inventario, nome)
    if (!achados.length) return '⚠️ Não achei esse item na mochila. Veja *!inv*.'
    if (achados.length > 1) {
      return '⚠️ Qual deles?\n' + achados.slice(0, 8).map((k) => '- ' + ITENS[k].nome + ' → *!armazem guardar ' + norm(k) + '*').join('\n')
    }
    const k = achados[0]
    const tem = j.inventario[k]
    const q = qtd === 'tudo' ? tem : qtd
    if (!(q >= 1)) return '⚠️ Quantidade inválida.'
    if (q > tem) return '⚠️ Você só tem *' + tem + '* desse item.'
    if (!j.armazem[k] && cheio(j)) return '⚠️ Armazém cheio (' + LIMITE + ' tipos de item).'
    mover(j.inventario, j.armazem, k, q)
    await salvar()
    return '📦 ' + ITENS[k].emoji + ' ' + ITENS[k].nome + ' x' + q + ' guardado no armazém.'
  }

  if (sub === 'retirar' || sub === 'pegar') {
    if (!resto.length) return '⚠️ Use: *!armazem retirar nome qtd* ou *!armazem retirar tudo*'
    if (resto.length === 1 && norm(resto[0]) === 'tudo') {
      const ks = Object.keys(j.armazem).filter((k) => j.armazem[k] > 0)
      if (!ks.length) return '📦 O armazém está vazio.'
      for (const k of ks) mover(j.armazem, j.inventario, k, j.armazem[k])
      await salvar()
      return '🎒 ' + ks.length + ' tipos de item voltaram para a mochila.'
    }
    const { qtd, nome } = lerQtd(resto)
    const achados = achar(j.armazem, nome)
    if (!achados.length) return '⚠️ Não achei esse item no armazém. Veja *!armazem*.'
    if (achados.length > 1) {
      return '⚠️ Qual deles?\n' + achados.slice(0, 8).map((k) => '- ' + ITENS[k].nome + ' → *!armazem retirar ' + norm(k) + '*').join('\n')
    }
    const k = achados[0]
    const tem = j.armazem[k]
    const q = qtd === 'tudo' ? tem : qtd
    if (!(q >= 1)) return '⚠️ Quantidade inválida.'
    if (q > tem) return '⚠️ Você só tem *' + tem + '* desse item no armazém.'
    mover(j.armazem, j.inventario, k, q)
    await salvar()
    return '🎒 ' + ITENS[k].emoji + ' ' + ITENS[k].nome + ' x' + q + ' voltou para a mochila.'
  }

  const entradas = Object.entries(j.armazem).filter(([k, q]) => q > 0 && ITENS[k])
  if (!entradas.length) {
    return '📦 *ARMAZÉM*\n' + L + '\nVazio.\n' + L + '\nGuardar: *!armazem guardar nome qtd*\nGuardar equipamentos soltos: *!armazem guardar sobras*'
  }
  entradas.sort((x, y) => ITENS[x[0]].nome.localeCompare(ITENS[y[0]].nome))
  const linhas = entradas.slice(0, 40).map(([k, q]) => ITENS[k].emoji + ' ' + ITENS[k].nome + ' x' + q)
  if (entradas.length > 40) linhas.push('... e mais ' + (entradas.length - 40) + ' tipos')
  return '📦 *ARMAZÉM* (' + entradas.length + '/' + LIMITE + ')\n' + L + '\n' + linhas.join('\n') + '\n' + L +
    '\nGuardar: *!armazem guardar nome qtd*\nRetirar: *!armazem retirar nome qtd*'
}
