import fs from 'fs'
let t = fs.readFileSync('index.js', 'utf8')
if (t.includes('./forja.js')) { console.log('ℹ️ já feito'); process.exit() }
const de = "'!vender': cmdVender,"
if (!t.includes(de)) { console.log('❌ não achei o !vender no index.js'); process.exit() }
fs.copyFileSync('index.js', 'index.js.bak-forja')
t = "import { cmdForja } from './forja.js'\n" + t.replace(de, () => de + "\n  '!forja': cmdForja,")
fs.writeFileSync('index.js', t)
console.log('✅ index.js atualizado')
