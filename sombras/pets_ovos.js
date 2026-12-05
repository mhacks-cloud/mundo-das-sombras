// OVOS DE PET (sem imports de proposito, para nao criar ciclo)
export const PRECO_SO_OVO = 120000

const OVOS = {
  raro: { item: 'ovo_pet_raro', nome: 'Ovo Raro de Pet', min: 25000, max: PRECO_SO_OVO - 1 },
  epico: { item: 'ovo_pet_epico', nome: 'Ovo Épico de Pet', min: PRECO_SO_OVO, max: Infinity }
}

// de quais monstros cada ovo cai (chance por vitoria)
export const DROPS_OVOS = {
  ovo_pet_raro: {
    'Lich Menor': 0.02,
    'Quimera': 0.02,
    'Titã de Gelo': 0.03,
    'Sombra Faminta [ELITE]': 0.05,
    'Cavaleiro da Morte [ELITE]': 0.05
  },
  ovo_pet_epico: {
    'Verme Colossal [ELITE]': 0.015,
    '__chefe_torre': 0.03,
    'Nyx, Rainha das Sombras [LENDÁRIO]': 0.06,
    'Bahamut, Dragão Primordial [LENDÁRIO]': 0.06
  }
}

export function registrarOvos(ITENS, TABELA) {
  for (const o of Object.values(OVOS)) {
    if (!ITENS[o.item]) {
      ITENS[o.item] = { nome: o.nome, emoji: '🥚', tipo: 'material', bonus: 0, preco: 0, nivel: 1, exclusivo: true }
    }
    // Preserve os itens legados, mas retire seus drops.
    for (const lista of Object.values(TABELA)) {
      if (!Array.isArray(lista)) continue
      for (let i = lista.length - 1; i >= 0; i--) {
        if (Array.isArray(lista[i]) && lista[i][0] === o.item) lista.splice(i, 1)
      }
    }
  }
}

export async function chocarOvo(j, args, PETS, salvar) {
  return 'Sistema de ovos desativado. Veja os pets com !pet trocar.'
}
