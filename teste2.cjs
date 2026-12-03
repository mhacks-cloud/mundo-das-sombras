const { createCanvas, loadImage, GlobalFonts } = require('@napi-rs/canvas')
const fs = require('fs')
GlobalFonts.registerFromPath('fontes/Rajdhani-Bold.ttf', 'Raj');
GlobalFonts.registerFromPath('fontes/Rajdhani-Medium.ttf', 'RajM');
(async () => {
  const W = 1000, H = 560
  const c = createCanvas(W, H), x = c.getContext('2d')
  x.fillStyle = '#0b0714'; x.fillRect(0, 0, W, H)
  const img = await loadImage('imagens/classes/assassino.jpg')
  x.drawImage(img, 0, 0, 1254, 1254, 0, 0, 560, 560)
  const g = x.createLinearGradient(380, 0, 560, 0)
  g.addColorStop(0, 'rgba(11,7,20,0)'); g.addColorStop(1, 'rgba(11,7,20,1)')
  x.fillStyle = g; x.fillRect(380, 0, 180, 560)
  const bar = (px, py, w, pct, col) => {
    x.fillStyle = '#2a2145'; x.beginPath(); x.roundRect(px, py, w, 16, 8); x.fill()
    x.fillStyle = col; x.beginPath(); x.roundRect(px, py, w * pct, 16, 8); x.fill()
  }
  x.fillStyle = '#ffffff'; x.font = '64px Raj'; x.fillText('DIO', 580, 90)
  x.fillStyle = '#b9a6ff'; x.font = '32px RajM'; x.fillText('Assassino · Nível 12', 580, 135)
  x.font = '24px RajM'
  x.fillText('XP 1840/2600', 580, 180); bar(580, 190, 380, 0.7, '#8a5cff')
  x.fillText('Vida 320/320', 580, 240); bar(580, 250, 380, 1, '#ff4d6d')
  x.fillText('Mana 140/180', 580, 300); bar(580, 310, 380, 0.7, '#4d8aff')
  x.fillStyle = '#ffffff'
  x.fillText('Ataque 42   Defesa 31   Agilidade 18', 580, 380)
  x.fillStyle = '#ffd36b'; x.fillText('Ouro 4554 · ÁÉÍÓÚ ãõç', 580, 420)
  x.strokeStyle = '#8a5cff'; x.lineWidth = 3; x.beginPath(); x.roundRect(6, 6, W - 12, H - 12, 20); x.stroke()
  fs.writeFileSync('teste.png', c.toBuffer('image/png'))
  console.log('OK teste.png criado')
})().catch((e) => console.log('erro', e.message))
