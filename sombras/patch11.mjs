import fs from 'fs'
const feitos = new Set()
function troca(arq, de, para) {
  const t = fs.readFileSync(arq, 'utf8')
  if (t.includes(para)) { console.log('ℹ️ já feito: ' + de.slice(0, 35)); return }
  if (!t.includes(de)) { console.log('❌ não achei em ' + arq + ': ' + de.slice(0, 35)); return }
  if (!feitos.has(arq)) { fs.copyFileSync(arq, arq + '.bak-mundo'); feitos.add(arq) }
  fs.writeFileSync(arq, t.replace(de, () => para))
  console.log('✅ ' + arq + ' atualizado')
}

// 1) caçada avisa o mundo.js a cada vitória
troca('batalha.js', "import { rolarDrops } from './dropes.js'", "import { rolarDrops } from './dropes.js'\nimport { vitoriaHook } from './mundo.js'")
troca('batalha.js', 'dropsTxt = rolarDrops(j, mon.nome)', 'dropsTxt = rolarDrops(j, mon.nome) + vitoriaHook(j, mon)')

// 2) avisos automáticos no grupo
troca('anuncios.js', "import { verificarLeilao } from './leilao.js'", "import { verificarLeilao } from './leilao.js'\nimport { verificarMundo } from './mundo.js'")
troca('anuncios.js', '...(await verificarLeilao())]', '...(await verificarLeilao()), ...verificarMundo()]')
troca('anuncios.js', "'!lance']", "'!lance', '!minerar', '!pescar', '!colher', '!missoes', '!mundo']")

// 3) comandos
let t = fs.readFileSync('index.js', 'utf8')
if (t.includes('./mundo.js')) { console.log('ℹ️ comandos já ligados'); process.exit() }
const de = "'!forja': cmdForja,"
if (!t.includes(de)) { console.log('❌ não achei o !forja no index.js'); process.exit() }
const novos = { '!minerar': 'cmdMinerar', '!pescar': 'cmdPescar', '!colher': 'cmdColher', '!missoes': 'cmdMissoes', '!mundo': 'cmdMundo' }
let add = ''
for (const [k, f] of Object.entries(novos)) {
  if (t.includes(`'${k}'`)) console.log('⚠️ ' + k + ' já existe, pulei')
  else add += `\n  '${k}': ${f},`
}
fs.copyFileSync('index.js', 'index.js.bak-mundo')
t = "import { cmdMinerar, cmdPescar, cmdColher, cmdMissoes, cmdMundo } from './mundo.js'\n" + t.replace(de, () => de + add)
fs.writeFileSync('index.js', t)
console.log('✅ index.js atualizado')
