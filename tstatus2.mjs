import { gerarCartaoStatus2 } from './sombras/cartao_status2.js'
import fs from 'node:fs'
const buf = await gerarCartaoStatus2({
  nome: 'Dio', classeKey: 'sanguinario', classeNome: 'Sanguinário',
  nivel: 12, xp: 1840, need: 2600,
  hp: 240, hpMax: 320, mp: 140, mpMax: 180,
  ataque: 42, defesa: 31, agilidade: 18,
  bonus: { ataque: 6, defesa: 3, agilidade: 0 },
  ouro: 4554, pontos: 3,
  tempos: [['Treino', true, 'Pronto'], ['Caçada', false, '1min 20s'], ['Dungeon', true, 'Pronto'], ['Descanso', false, '8min 5s']]
})
fs.writeFileSync('teste_status2.jpg', buf)
console.log('OK teste_status2.jpg')
