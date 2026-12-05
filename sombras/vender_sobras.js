// !vendersobras: vende de uma vez os equipamentos que sobraram na mochila
import { buscarJogador, salvar } from './banco.js'
import { ITENS } from './loja.js'

const TIPOS = ['arma', 'armadura', 'elmo', 'botas', 'colar', 'anel']
const L = '━━━━━━━━━━━━━━'

export async function cmdVenderSobras({ id, args }) {
  const j = buscarJogador(id)
  if (!j) return '⚠️ Você ainda não tem personagem.'
  j.inventario ??= {}
  const lista = []
  let total = 0
  for (const [k, qtd] of Object.entries(j.inventario)) {
    const it = ITENS[k]
    if (!it || !(qtd > 0)) continue
    if (!TIPOS.includes(it.tipo)) continue
    if (it.forja || it.exclusivo || it.raridade) continue
    if (!Number.isFinite(it.preco)) continue
    const ganho = Math.floor(it.preco * 0.5) * qtd
    total += ganho
    lista.push({ k, it, qtd, ganho })
  }
  if (!lista.length) {
    return '🎒 Você não tem equipamentos sobrando para vender.\n(Itens equipados, raros e de classe não entram aqui.)'
  }
  const confirmar = String((args || [])[0] || '').toLowerCase() === 'confirmar'
  if (!confirmar) {
    const linhas = lista.slice(0, 25).map((x) => x.it.emoji + ' ' + x.it.nome + ' x' + x.qtd + ' → +' + x.ganho)
    if (lista.length > 25) linhas.push('... e mais ' + (lista.length - 25) + ' tipos')
    return '🎒 *EQUIPAMENTOS SOBRANDO*\n' + L + '\n' + linhas.join('\n') + '\n' + L +
      '\n💰 Total: *' + total + '* ouro\nPara vender tudo: *!vendersobras confirmar*'
  }
  for (const x of lista) {
    delete j.inventario[x.k]
  }
  j.ouro = (j.ouro || 0) + total
  await salvar()
  return '💰 *VENDA REALIZADA!*\n' + L + '\n' + lista.length + ' tipos de equipamento vendidos\n+' + total + ' ouro (total ' + j.ouro + ')'
}
