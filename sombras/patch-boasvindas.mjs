import fs from 'fs'
let t = fs.readFileSync('index.js', 'utf8')
const de = /'Use \*!perfil\* para ver seu personagem\\n'\s*\+\s*'e \*!treinar\* para ganhar experiência\.'/
if (!de.test(t)) { console.log('❌ não achei o texto do final do !classe'); process.exit() }
fs.copyFileSync('index.js', 'index.js.bak-boasvindas')
const novo = String.raw`'*Primeiros passos:*\n' +
      '1️⃣ *!treinar* → ganha XP\n' +
      '2️⃣ *!cacar* → XP e ouro\n' +
      '3️⃣ *!daily* → prêmio todo dia\n' +
      '4️⃣ *!convite CÓDIGO* → se um amigo te chamou, vocês dois ganham\n' +
      '5️⃣ *!perfil* e *!ajuda* → seu personagem e todos os comandos'`
t = t.replace(de, () => novo)
fs.writeFileSync('index.js', t)
console.log('✅ boas-vindas instalada')
