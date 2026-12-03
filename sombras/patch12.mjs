import fs from 'fs'
let t = fs.readFileSync('index.js', 'utf8')
if (t.includes('cmdMissoes as cmdDesafios')) { console.log('ℹ️ já corrigido'); process.exit() }
const de = "cmdMissoes, cmdMundo } from './mundo.js'"
if (!t.includes(de)) { console.log('❌ não achei o import do mundo.js'); process.exit() }
fs.copyFileSync('index.js', 'index.js.bak-desafios')
t = t.replace(de, () => "cmdMissoes as cmdDesafios, cmdMundo } from './mundo.js'")
const ponto = "'!mundo': cmdMundo,"
if (t.includes(ponto) && !t.includes("'!desafios'")) t = t.replace(ponto, () => ponto + "\n  '!desafios': cmdDesafios,")
fs.writeFileSync('index.js', t)
console.log('✅ index.js corrigido')
