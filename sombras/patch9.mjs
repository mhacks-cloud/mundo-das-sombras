import fs from 'fs'
function troca(arq, de, para) {
  let t = fs.readFileSync(arq, 'utf8')
  if (t.includes(para)) { console.log('ℹ️ já feito em ' + arq); return }
  if (!t.includes(de)) { console.log('❌ não achei em ' + arq + ': ' + de.slice(0, 40)); return }
  fs.copyFileSync(arq, arq + '.bak-anuncio')
  fs.writeFileSync(arq, t.replace(de, () => para))
  console.log('✅ ' + arq + ' atualizado')
}

// 1) leilao.js guarda os avisos numa fila pro bot anunciar
troca('leilao.js',
  'function log(txt) {\n  E.hist.unshift(txt)',
  'const fila = []\nexport async function verificarLeilao() {\n  await encerrar()\n  return fila.splice(0)\n}\n\nfunction log(txt) {\n  fila.push(txt)\n  if (fila.length > 10) fila.shift()\n  E.hist.unshift(txt)')

// 2) index.js principal liga os avisos
troca('../index.js',
  'import { sombras } from "./sombras/index.js"',
  'import { sombras } from "./sombras/index.js"\nimport { anuncios } from "./sombras/anuncios.js"')
troca('../index.js',
  'if (await sombras(sock, msg, m, texto, jid)) return',
  'if (anuncios(sock, jid, texto) || await sombras(sock, msg, m, texto, jid)) return')
