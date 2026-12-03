import fs from 'fs'
let t = fs.readFileSync('loja.js', 'utf8')
const de = "if (it.raridade) return"
const para = "if (it.forja) return '⚠️ Essa arma não é vendida na loja. Ela só pode ser feita na *!forja*.'\n  if (it.raridade) return"
if (t.includes("if (it.forja) return")) { console.log('ℹ️ já feito'); process.exit() }
if (!t.includes(de)) { console.log('❌ não achei o bloqueio no loja.js'); process.exit() }
fs.copyFileSync('loja.js', 'loja.js.bak-forja')
fs.writeFileSync('loja.js', t.replace(de, () => para))
console.log('✅ loja.js atualizado')
