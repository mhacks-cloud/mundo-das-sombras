// PETS NOVOS: 6 raros e 6 épicos. Entram no mesmo catálogo PETS (adotar, trocar e treinar funcionam igual).
// Números (palpites): por = bônus por nível do pet (máximo nível 10).
import { PETS } from './pets.js'

const NOVOS = {
  // RAROS
  pantera: { nome: 'Pantera da Noite [Raro]', emoji: '🐆', campo: 'atk', rotulo: '⚔️ Ataque', por: 5, preco: 25000, nivel: 25 },
  rinoceronte: { nome: 'Rinoceronte Blindado [Raro]', emoji: '🦏', campo: 'def', rotulo: '🛡️ Defesa', por: 5, preco: 25000, nivel: 25 },
  aguia: { nome: 'Águia Trovão [Raro]', emoji: '🦅', campo: 'agi', rotulo: '💨 Agilidade', por: 5, preco: 25000, nivel: 25 },
  escorpiao: { nome: 'Escorpião Real [Raro]', emoji: '🦂', campo: 'atk', rotulo: '⚔️ Ataque', por: 6, preco: 40000, nivel: 30 },
  crocodilo: { nome: 'Crocodilo Couraçado [Raro]', emoji: '🐊', campo: 'def', rotulo: '🛡️ Defesa', por: 6, preco: 40000, nivel: 30 },
  raposa: { nome: 'Raposa Espectral [Raro]', emoji: '🦊', campo: 'agi', rotulo: '💨 Agilidade', por: 6, preco: 40000, nivel: 30 },
  // ÉPICOS
  tigre: { nome: 'Tigre Dente-de-Sabre [Épico]', emoji: '🐯', campo: 'atk', rotulo: '⚔️ Ataque', por: 7, preco: 120000, nivel: 40 },
  golempet: { nome: 'Golem de Cristal [Épico]', emoji: '💎', campo: 'def', rotulo: '🛡️ Defesa', por: 7, preco: 120000, nivel: 40 },
  quimera: { nome: 'Quimera Alada [Épico]', emoji: '🦁', campo: 'agi', rotulo: '💨 Agilidade', por: 7, preco: 120000, nivel: 40 },
  fenixnegra: { nome: 'Fênix Negra [Épico]', emoji: '🖤', campo: 'todos', rotulo: '✨ Tudo', por: 3, preco: 250000, nivel: 45 },
  behemoth: { nome: 'Behemoth [Épico]', emoji: '🦣', campo: 'atk', rotulo: '⚔️ Ataque', por: 8, preco: 200000, nivel: 50 },
  leviata: { nome: 'Leviatã [Épico]', emoji: '🐋', campo: 'def', rotulo: '🛡️ Defesa', por: 8, preco: 200000, nivel: 50 },
}

for (const [k, v] of Object.entries(NOVOS)) {
  if (!PETS[k]) PETS[k] = v
}
