import fs from 'fs'
const feitos = new Set()
function troca(arq, de, para) {
  const t = fs.readFileSync(arq, 'utf8')
  if (t.includes(para)) { console.log('ℹ️ já feito: ' + de.slice(0, 35)); return }
  if (!t.includes(de)) { console.log('❌ não achei em ' + arq + ': ' + de.slice(0, 35)); return }
  if (!feitos.has(arq)) { fs.copyFileSync(arq, arq + '.bak-afk'); feitos.add(arq) }
  fs.writeFileSync(arq, t.replace(de, () => para))
  console.log('✅ ' + arq + ' atualizado')
}

// avisos e ciclo do AFK no anuncios.js
troca('anuncios.js', "import { verificarMundo } from './mundo.js'", "import { verificarMundo } from './mundo.js'\nimport { verificarAfk } from './afk.js'")
troca('anuncios.js', '...verificarMundo()]', '...verificarMundo(), ...(await verificarAfk())]')
troca('anuncios.js', "'!mundo']", "'!mundo', '!afk']")

// comando no index.js
let t = fs.readFileSync('index.js', 'utf8')
if (t.includes('./afk.js')) { console.log('ℹ️ comando já ligado'); process.exit() }
if (t.includes("'!afk'")) { console.log("⚠️ já existe um '!afk' no index.js, me avisa"); process.exit() }
const de = "'!forja': cmdForja,"
if (!t.includes(de)) { console.log('❌ não achei o !forja no index.js'); process.exit() }
fs.copyFileSync('index.js', 'index.js.bak-afk')
t = "import { cmdAfk } from './afk.js'\n" + t.replace(de, () => de + "\n  '!afk': cmdAfk,")
fs.writeFileSync('index.js', t)
console.log('✅ index.js atualizado')
