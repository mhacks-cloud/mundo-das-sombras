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
    for (const [mon, chance] of Object.entries(DROPS_OVOS[o.item])) {
      TABELA[mon] ??= []
      if (!TABELA[mon].some((d) => d[0] === o.item)) TABELA[mon].push([o.item, 1, chance])
    }
  }
}

export async function chocarOvo(j, args, PETS, salvar) {
  if (!j) return '⚠️ Você ainda não tem personagem.'
  j.inventario ??= {}
  j.petsGuardados ??= {}
  const tipo = String((args || [])[1] || '').toLowerCase().replace('é', 'e')
  const o = OVOS[tipo]
  if (!o) {
    return '🥚 *OVOS DE PET*\n━━━━━━━━━━━━━━\n' +
      'Ovo Raro: ' + (j.inventario.ovo_pet_raro || 0) + '\n' +
      'Ovo Épico: ' + (j.inventario.ovo_pet_epico || 0) + '\n━━━━━━━━━━━━━━\n' +
      'Chocar: *!pet chocar raro* ou *!pet chocar epico*'
  }
  if ((j.inventario[o.item] || 0) < 1) return '⚠️ Você não tem ' + o.nome + '.'
  const possiveis = Object.entries(PETS)
    .filter(([k, p]) => p.preco >= o.min && p.preco <= o.max && !(j.pet && j.pet.tipo === k) && !j.petsGuardados[k])
    .map(([k]) => k)
  if (!possiveis.length) return '⚠️ Você já tem todos os pets desse ovo. O ovo não foi gasto.'
  const k = possiveis[Math.floor(Math.random() * possiveis.length)]
  const p = PETS[k]
  j.inventario[o.item] -= 1
  if (j.inventario[o.item] <= 0) delete j.inventario[o.item]
  let msg
  if (j.pet) {
    j.petsGuardados[k] = 1
    msg = 'foi guardado. Use *!pet trocar ' + k + '* para ativar.'
  } else {
    j.pet = { tipo: k, nivel: 1 }
    msg = 'agora te acompanha!'
  }
  await salvar()
  return '🥚 *O OVO CHOCOU!*\n━━━━━━━━━━━━━━\n' + p.emoji + ' *' + p.nome + '* ' + msg + '\n' + p.rotulo + ': +' + p.por + ' por nível'
}
