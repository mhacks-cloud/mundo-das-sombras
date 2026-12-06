// Liga o Altar das Bênçãos. Faz backup e pode rodar mais de uma vez.
import fs from 'fs'
let t = fs.readFileSync('index.js', 'utf8')
let x = fs.readFileSync('xpbonus.js', 'utf8')
if (t.includes("from './altar.js'")) { console.log('ℹ️ altar já ligado'); process.exit() }
if (!t.includes("'!forja': cmdForja,") || !x.includes('return m\n')) { console.log('❌ não achei os pontos de ligação'); process.exit(1) }
fs.copyFileSync('index.js', 'index.js.bak-altar')
fs.copyFileSync('xpbonus.js', 'xpbonus.js.bak-altar')
t = "import { cmdAltar, cmdAbencoar } from './altar.js'\n" + t
t = t.replace("'!forja': cmdForja,", "'!forja': cmdForja,\n  '!altar': cmdAltar,\n  '!abencoar': cmdAbencoar,\n  '!bencao': cmdAbencoar,")
fs.writeFileSync('index.js', t)
x = "import { bonusAltar } from './altar.js'\n" + x.replace('return m\n', 'm += bonusAltar(j)\n  return m\n')
fs.writeFileSync('xpbonus.js', x)
let c = fs.readFileSync('comandos.js', 'utf8')
if (!c.includes("'altar'")) {
  fs.copyFileSync('comandos.js', 'comandos.js.bak-altar')
  const p = `  {
    chaves: ['altar', 'bencao', 'bênção', 'bencaos'],
    titulo: '🛐 ALTAR',
    linhas: [
      '┣ *!altar*\\n┃   Mostra bênçãos, preços e a sua ativa',
      '┗ *!abencoar N*\\n    Gasta ouro por bônus de XP em todo combate',
    ],
  },
`
  c = c.replace('const PAGINAS = [\n', 'const PAGINAS = [\n' + p)
  fs.writeFileSync('comandos.js', c)
}
console.log('✅ Altar ligado! Reinicie o bot.')
