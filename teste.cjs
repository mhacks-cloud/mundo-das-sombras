const sharp = require('sharp')
const svg = `<svg width="900" height="500" xmlns="http://www.w3.org/2000/svg">
<rect width="900" height="500" rx="28" fill="#1b0f2e"/>
<rect x="12" y="12" width="876" height="476" rx="20" fill="none" stroke="#8a5cff" stroke-width="3"/>
<circle cx="140" cy="150" r="80" fill="#2a2145" stroke="#8a5cff" stroke-width="5"/>
<text x="260" y="130" font-family="sans-serif" font-size="54" font-weight="bold" fill="#ffffff">MUNDO DAS SOMBRAS</text>
<text x="260" y="180" font-family="sans-serif" font-size="32" fill="#b9a6ff">Nível 12 · Necromante</text>
<rect x="60" y="300" width="780" height="34" rx="17" fill="#2a2145"/>
<rect x="60" y="300" width="520" height="34" rx="17" fill="#ff4d6d"/>
<text x="60" y="380" font-family="sans-serif" font-size="30" fill="#ffffff">Ataque 42  Defesa 31  ÁÉÍÓÚ ãõç</text>
</svg>`
sharp(Buffer.from(svg)).png().toFile('teste.png').then(() => console.log('OK teste.png criado')).catch(e => console.log('erro', e.message))
