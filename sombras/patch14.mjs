import fs from 'fs'
let t = fs.readFileSync('anuncios.js', 'utf8')
if (t.includes('await verificarAfk()')) { console.log('ℹ️ já ligado'); process.exit() }
const re = /const msgs = \[[^\n]*\]/
if (!re.test(t)) { console.log('❌ não achei a linha const msgs'); process.exit() }
fs.copyFileSync('anuncios.js', 'anuncios.js.bak-afk2')
t = t.replace(re, 'const msgs = [...verificar(), ...(await verificarLeilao()), ...verificarMundo(), ...(await verificarAfk())]')
fs.writeFileSync('anuncios.js', t)
console.log('✅ anuncios.js corrigido')
