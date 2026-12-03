import fs from 'fs'

function troca(arq, de, para) {
  let t = fs.readFileSync(arq, 'utf8')
  if (t.includes(para)) { console.log('ℹ️ já feito em ' + arq); return }
  if (!t.includes(de)) { console.log('❌ não achei em ' + arq + ': ' + de.slice(0, 40)); return }
  fs.copyFileSync(arq, arq + '.bak-mat')
  fs.writeFileSync(arq, t.replace(de, () => para))
  console.log('✅ ' + arq + ' atualizado')
}

// 1) novos itens de venda (loja.js)
troca('loja.js', 'export const ITENS = {',
`export const ITENS = {
  pedra_bruta:     { nome: 'Pedra Bruta',     emoji: '🪨', tipo: 'material', preco: 20,   nivel: 1 },
  osso_antigo:     { nome: 'Osso Antigo',     emoji: '🦴', tipo: 'material', preco: 35,   nivel: 1 },
  gema_rubi:       { nome: 'Gema Rubi',       emoji: '🟥', tipo: 'material', preco: 150,  nivel: 1 },
  gema_safira:     { nome: 'Gema Safira',     emoji: '🟦', tipo: 'material', preco: 250,  nivel: 1 },
  cristal_sombrio: { nome: 'Cristal Sombrio', emoji: '🔮', tipo: 'material', preco: 600,  nivel: 1 },
  diamante_negro:  { nome: 'Diamante Negro',  emoji: '💎', tipo: 'material', preco: 1500, nivel: 1 },`)

// 2) texto do item no inventário
troca('loja.js', "else det = it.efeito === 'hp'",
"else if (it.tipo === 'material') det = 'vale ' + Math.floor(it.preco * 0.5) + ' ouro'\n  else det = it.efeito === 'hp'")

// 3) material acumula (não some depois do 1º)
troca('dropes.js', "const cons = it.tipo === 'consumivel'",
"const cons = it.tipo === 'consumivel' || it.tipo === 'material'")

// 4) todos os monstros passam a dropar materiais
troca('dropes.js', 'Object.assign(TABELA, DROPS_EXTRA)',
`Object.assign(TABELA, DROPS_EXTRA)
for (const k of Object.keys(TABELA)) {
  const x = k.startsWith('__chefe') ? 4 : 1
  TABELA[k].push(['pedra_bruta', 1, 0.35], ['osso_antigo', 1, 0.25], ['gema_rubi', 1, 0.06 * x], ['gema_safira', 1, 0.04 * x], ['cristal_sombrio', 1, 0.015 * x], ['diamante_negro', 1, 0.003 * x])
}`)
