import fs from 'node:fs'
const f = 'sombras/skills.js'
let t = fs.readFileSync(f, 'utf8')
fs.writeFileSync(f + '.bak20', t)

const novasSkills = `  gladiador:     [S('Postura de Arena', '🛡', 20, 1, 6, 8, 0, 0), S('Fúria da Arena', '🏆', 50, 10, 18, 12, 4, 0)],
  sanguinario:   [S('Sede de Sangue', '🩸', 20, 1, 10, 0, 5, 0), S('Banho Carmesim', '🧛', 55, 10, 26, 0, 10, 15)],
  necromante:    [S('Pacto Sombrio', '🦴', 25, 1, 12, 0, 0, 10), S('Legião dos Mortos', '👻', 60, 10, 34, 5, 0, 20)],
  estigio:       [S('Véu do Estige', '🌊', 20, 1, 8, 6, 0, 5), S('Fúria do Rio Negro', '🌑', 55, 10, 22, 12, 5, 10)],
  laminasgemeas: [S('Dança das Lâminas', '🗡', 20, 1, 8, 0, 8, 0), S('Tempestade Gêmea', '🌪', 50, 10, 20, 0, 18, 0)],
  bardo:         [S('Canção de Coragem', '🎵', 20, 1, 5, 5, 5, 5), S('Hino Épico', '🎶', 55, 10, 12, 12, 12, 30)],
`
const novosNomes = `  gladiador:     ['Campeão da Arena', 'Lenda do Coliseu'],
  sanguinario:   ['Caçador Carmesim', 'Senhor do Sangue'],
  necromante:    ['Invocador de Almas', 'Lorde dos Mortos'],
  estigio:       ['Guardião do Estige', 'Senhor do Rio Negro'],
  laminasgemeas: ['Dançarino de Lâminas', 'Mestre Gêmeo'],
  bardo:         ['Menestrel', 'Maestro Lendário'],
`

function inserir(marca, texto) {
  const i = t.indexOf(marca)
  if (i < 0) throw new Error('não achei: ' + marca)
  const fecha = t.lastIndexOf('}', i)
  t = t.slice(0, fecha) + texto + t.slice(fecha)
}

try {
  inserir('const EVO_NIVEL', novosNomes)
  inserir('const NOMES_EVO', novasSkills)
  fs.writeFileSync(f, t)
  console.log('OK skills.js atualizado')
} catch (e) {
  console.log('ERRO, nada foi alterado:', e.message)
}
