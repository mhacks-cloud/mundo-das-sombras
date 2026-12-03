import fs from 'fs'
const feitos = new Set()
function troca(arq, de, para) {
  let t = fs.readFileSync(arq, 'utf8')
  if (t.includes(para)) { console.log('ℹ️ já feito: ' + de.slice(0, 35)); return }
  if (!t.includes(de)) { console.log('❌ não achei em ' + arq + ': ' + de.slice(0, 35)); return }
  if (!feitos.has(arq)) { fs.copyFileSync(arq, arq + '.bak-npc'); feitos.add(arq) }
  fs.writeFileSync(arq, t.replace(de, () => para))
  console.log('✅ ' + arq + ' atualizado')
}

// 1) Mercador + itens raros
troca('leilao.js', 'export async function cmdLeilao({ id }) {',
  fs.readFileSync('bloco2.txt', 'utf8') + 'export async function cmdLeilao({ id }) {')
// 2) liga o Mercador: toda vez que alguém usa um comando do leilão, ele confere se está na hora
troca('leilao.js', '  let mudou = false\n', '  let mudou = npcSpawn()\n')
// 3) relíquias não vendem na loja
troca('loja.js',
  "if (it.forja) return '⚠️ Essa arma não é vendida na loja. Ela só pode ser feita na *!forja*.'",
  "if (it.forja || it.exclusivo) return '⚠️ Esse item não é vendido na loja. Só dá pra conseguir na forja, em eventos ou no leilão.'")
// 4) arma da forja e relíquia não vendem pro mercador (só no leilão)
troca('loja.js', 'const ganho = Math.floor(it.preco * 0.5) * qtd',
  "if (it.forja || it.exclusivo) return '⚠️ Armas da forja e relíquias raras não podem ser vendidas pro mercador. Venda no *!leiloar*.'\n  const ganho = Math.floor(it.preco * 0.5) * qtd")
