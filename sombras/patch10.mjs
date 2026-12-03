import fs from 'fs'
const feitos = new Set()
const ler = (f) => fs.readFileSync(f, 'utf8')
function troca(arq, de, para) {
  const t = ler(arq)
  if (t.includes(para)) { console.log('ℹ️ já feito: ' + de.slice(0, 35)); return }
  if (!t.includes(de)) { console.log('❌ não achei em ' + arq + ': ' + de.slice(0, 35)); return }
  if (!feitos.has(arq)) { fs.copyFileSync(arq, arq + '.bak-monstros'); feitos.add(arq) }
  fs.writeFileSync(arq, t.replace(de, () => para))
  console.log('✅ ' + arq + ' atualizado')
}

// batalha.js
troca('batalha.js', 'const rnd = (a, b) =>', ler('bloco_batalha.txt') + 'const rnd = (a, b) =>')
troca('batalha.js', '[...MONSTROS, ...MONSTROS_EXTRA]', '[...MONSTROS, ...MONSTROS_NOVOS, ...MONSTROS_EXTRA]')
troca('batalha.js', '.slice(-3)', '.sort((a, b) => a.minNivel - b.minNivel).slice(-9)')
troca('batalha.js', 'function sortearMonstro(nivel) {', 'function sortearMonstro(nivel, j) {')
troca('batalha.js', 'const leg = sortearLendario(nivel)', 'const el = sortearElite(nivel, j)\n  if (el) return el\n  const leg = sortearLendario(nivel)')
troca('batalha.js', 'sortearMonstro(j.nivel)', 'sortearMonstro(j.nivel, j)')
troca('batalha.js', 'const perda = Math.floor(j.ouro * 0.1)', 'const perda = Math.floor(j.ouro * (mon.elite ? 0.2 : 0.1))')
troca('batalha.js', 'Você enfrentou *${mon.nome}*', 'Você enfrentou *${mon.nome}*${mon.elite ? " ☠️ *ELITE!*" : ""}')

// drops e itens
troca('dropes.js', 'Object.assign(TABELA, DROPS_EXTRA)', 'Object.assign(TABELA, DROPS_EXTRA)\n' + ler('bloco_drops.txt'))
troca('loja.js', 'export const ITENS = {', 'export const ITENS = {\n' + ler('bloco_itens.txt'))
