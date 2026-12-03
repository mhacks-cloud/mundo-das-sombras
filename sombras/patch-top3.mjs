import fs from 'fs'
let t = fs.readFileSync('horda.js', 'utf8')
if (!t.includes('const mvp = i === 0') || !t.includes('(mvp ? 1.5 : 1)')) { console.log('❌ não achei o trecho do premiar'); process.exit() }
fs.copyFileSync('horda.js', 'horda.js.bak-top3')
t = t.replace('const mvp = i === 0', 'const mvp = i === 0\n    const mult = i === 0 ? 1.5 : i === 1 ? 1.3 : i === 2 ? 1.15 : 1')
t = t.split('(mvp ? 1.5 : 1)').join('mult')
fs.writeFileSync('horda.js', t)
console.log('✅ top 3 instalado')
