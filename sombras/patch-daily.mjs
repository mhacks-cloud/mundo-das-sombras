import fs from 'fs'
let t = fs.readFileSync('diario.js', 'utf8')
fs.copyFileSync('diario.js', 'diario.js.bak-daily')
const trocas = [
  [/const ouro = 50 \+ Math\.min\(seq, 7\) \* 25/, 'const ouro = 150 + Math.min(seq, 7) * 75'],
  [/const xp = 20 \+ j\.nivel \* 5/, 'const xp = 40 + j.nivel * 10'],
  [/j\.ouro \+= 100/, 'j.ouro += 500'],
  [/\(j\.inventario\.pocao_vida \|\| 0\) \+ 2/, '(j.inventario.pocao_vida || 0) + 3'],
  [/\+100 ouro e (\S+) 2 Poções/, '+500 ouro e $1 3 Poções'],
]
for (const [de, para] of trocas) {
  if (!de.test(t)) { console.log('❌ não achei:', de); continue }
  t = t.replace(de, para)
}
fs.writeFileSync('diario.js', t)
console.log('✅ daily melhorado')
