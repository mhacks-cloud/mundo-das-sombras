// Equipamentos extras da forja (não vendem na loja). Mexa só nos números.
export function registrarForjaExtra(ITENS, RECEITAS) {
  const D = [
    // chave, nome, emoji, tipo, bonus, nivel, ouro, materiais
    ['elmo_osso', 'Elmo de Osso', '💀', 'elmo', 6, 5, 1500, { costela_antiga: 8, cranio_runico: 3 }],
    ['elmo_runico', 'Elmo Rúnico', '🔷', 'elmo', 12, 10, 5000, { cranio_runico: 6, runa_torre: 4, fragmento_obsidiana: 6 }],
    ['elmo_infernal', 'Elmo Infernal', '😈', 'elmo', 22, 20, 20000, { chifre_demonio: 12, selo_demoniaco: 2, chama_infernal: 6 }],
    ['coroa_titan', 'Coroa do Tirano', '👑', 'elmo', 38, 30, 60000, { coroa_quebrada: 2, coracao_titan: 1, diamante_negro: 1 }],

    ['botas_trevas_leves', 'Botas de Pelo das Trevas', '🥾', 'botas', 40, 5, 1500, { pelo_trevas: 6, presa_lobo: 8 }],
    ['botas_espectrais', 'Botas Espectrais', '👻', 'botas', 90, 10, 5000, { pelo_trevas: 8, coracao_lobo: 2, essencia_espectral: 8 }],
    ['botas_vento', 'Botas do Vento Gélido', '🌬️', 'botas', 180, 20, 20000, { pena_harpia: 15, garra_quimera: 6, cristal_gelo: 4 }],
    ['botas_titan', 'Botas do Titã', '🦶', 'botas', 320, 30, 60000, { nucleo_golem: 4, estrela_caida: 1, diamante_negro: 1 }],

    ['colar_presa', 'Colar de Presas', '📿', 'colar', 6, 8, 4000, { presa_lobo: 10, coracao_lobo: 2, gema_rubi: 2 }],
    ['colar_espectral', 'Colar Espectral', '🔮', 'colar', 12, 15, 12000, { lagrima_fantasma: 10, essencia_espectral: 12, gema_safira: 3 }],
    ['colar_demoniaco', 'Colar Demoníaco', '🔱', 'colar', 22, 25, 35000, { selo_demoniaco: 3, chama_infernal: 10, gema_rubi: 5 }],

    ['anel_prata', 'Anel de Prata', '💍', 'anel', 3, 5, 2000, { pedra_bruta: 10, gema_rubi: 1 }],
    ['anel_safira', 'Anel de Safira', '💠', 'anel', 6, 12, 8000, { gema_safira: 4, cristal_sombrio: 3 }],
    ['anel_obsidiana', 'Anel de Obsidiana', '⬛', 'anel', 10, 22, 25000, { fragmento_obsidiana: 25, diamante_negro: 2 }],
  ]
  for (const [k, nome, emoji, tipo, bonus, nivel, ouro, mats] of D) {
    if (!ITENS[k]) ITENS[k] = { nome, emoji, tipo, bonus, preco: ouro, nivel, forja: true }
    if (!RECEITAS[k]) RECEITAS[k] = { ouro, mats }
  }
}
