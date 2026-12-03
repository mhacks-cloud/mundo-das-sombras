import fs from 'fs'
let t = fs.readFileSync('index.js', 'utf8')
if (t.includes('./horda.js')) { console.log('ℹ️ já feito'); process.exit() }
const de = "'!forja': cmdForja,"
if (!t.includes(de)) { console.log('❌ não achei o !forja no index.js'); process.exit() }
const novos = { '!horda': 'cmdHorda', '!defender': 'cmdDefender', '!raid': 'cmdRaid', '!atacarraid': 'cmdAtacarRaid' }
let add = ''
for (const [k, f] of Object.entries(novos)) {
  if (t.includes(`'${k}'`)) console.log('⚠️ ' + k + ' já existe, pulei')
  else add += `\n  '${k}': ${f},`
}
fs.copyFileSync('index.js', 'index.js.bak-horda')
t = "import { cmdHorda, cmdDefender, cmdRaid, cmdAtacarRaid } from './horda.js'\n" + t.replace(de, () => de + add)
fs.writeFileSync('index.js', t)
console.log('✅ index.js atualizado')
