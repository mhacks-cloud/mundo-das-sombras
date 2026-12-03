import fs from 'fs'
const feitos = new Set()
function troca(arq, de, para) {
  let t = fs.readFileSync(arq, 'utf8')
  if (t.includes(para)) { console.log('ℹ️ já feito: ' + de.slice(0, 35)); return }
  if (!t.includes(de)) { console.log('❌ não achei em ' + arq + ': ' + de.slice(0, 35)); return }
  if (!feitos.has(arq)) { fs.copyFileSync(arq, arq + '.bak-compra'); feitos.add(arq) }
  fs.writeFileSync(arq, t.replace(de, () => para))
  console.log('✅ ' + arq + ' atualizado')
}

// 1) !leiloar aceita o 5º número (compra direta)
troca('leilao.js',
  "  if (!chave || !preco || !qtd || !horas) return uso",
  "  if (!chave || !preco || !qtd || !horas) return uso\n  const compra = args[4] === undefined ? null : num(args[4])\n  if (args[4] !== undefined && (!compra || compra <= preco)) return '⚠️ O preço de compra direta tem que ser maior que o preço inicial.'")
troca('leilao.js', "lance: preco, lancador: null,", "lance: preco, compra, lancador: null,")
troca('leilao.js', "⏳ Dura ${horas}h\\n", "⏳ Dura ${horas}h\\n${compra ? `🛒 Compra direta: ${compra}\\n` : ''}")

// 2) lista mostra a compra direta
troca('leilao.js',
  "\\n   ⏳ ${fmtTempo(l.fim - t)}",
  "${l.compra ? `\\n   🛒 Compra direta: ${l.compra}` : ''}\\n   ⏳ ${fmtTempo(l.fim - t)}")
troca('leilao.js', "Dar lance: *!lance N valor*", "Dar lance: *!lance N valor* | Comprar já: *!comprarleilao N*")

// 3) lance que já cobre a compra direta é recusado
troca('leilao.js',
  "  const ehMesmo = l.lancador === id",
  "  if (l.compra && valor >= l.compra) return `⚠️ Esse valor já cobre a compra direta. Use *!comprarleilao ${l.n}* pra levar agora.`\n  const ehMesmo = l.lancador === id")

// 4) função nova
let t = fs.readFileSync('leilao.js', 'utf8')
if (!t.includes('cmdComprarLeilao')) {
  fs.appendFileSync('leilao.js', fs.readFileSync('bloco.txt', 'utf8'))
  console.log('✅ função de compra direta adicionada')
}

// 5) liga o comando no index.js
troca('index.js', "cmdCancelarLeilao } from './leilao.js'", "cmdCancelarLeilao, cmdComprarLeilao } from './leilao.js'")
troca('index.js', "'!cancelarleilao': cmdCancelarLeilao,", "'!cancelarleilao': cmdCancelarLeilao,\n  '!comprarleilao': cmdComprarLeilao,")
