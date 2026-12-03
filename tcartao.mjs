import { gerarCartaoPerfil } from './sombras/cartao_perfil.js'
import fs from 'node:fs'
const buf = await gerarCartaoPerfil({ nome: 'Dio', classeKey: 'assassino', classeNome: 'Assassino', nivel: 12, titulo: 'Veterano', guilda: 'Sem guilda', xp: 1840, need: 2600, hp: 320, hpMax: 320, mp: 140, mpMax: 180, ataque: 42, defesa: 31, agilidade: 18, poder: 260, arma: 'Espada de Aço', armadura: 'Cota de Malha [Raro]', extras: 'Elmo de Ferro · Botas Velhas', ouro: 4554, pontos: 3, vit: 5, der: 2, seq: 4 })
fs.writeFileSync('teste.jpg', buf)
console.log('OK teste.jpg')
