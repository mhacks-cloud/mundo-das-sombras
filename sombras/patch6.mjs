import fs from 'fs'
let t = fs.readFileSync('index.js', 'utf8')
if (t.includes('./leilao.js')) { console.log('ℹ️ já feito'); process.exit() }
const de = "'!forja': cmdForja,"
if (!t.includes(de)) { console.log('❌ não achei o !forja no index.js'); process.exit() }
const novos = { '!leilao': 'cmdLeilao', '!leiloar': 'cmdLeiloar', '!lance': 'cmdLance', '!cancelarleilao': 'cmdCancelarLeilao' }
let add = ''
for (const [k, f] of Object.entries(novos)) {
  if (t.includes(`'${k}'`)) console.log('⚠️ ' + k + ' já existe, pulei')
  else add += `\n  '${k}': ${f},`
}
fs.copyFileSync('index.js', 'index.js.bak-leilao')
t = "import { cmdLeilao, cmdLeiloar, cmdLance, cmdCancelarLeilao } from './leilao.js'\n" + t.replace(de, () => de + add)
fs.writeFileSync('index.js', t)
console.log('✅ index.js atualizado')
