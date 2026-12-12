// MDS DIMENSOES - dados: 6 dimensoes, 54 monstros, 6 senhores, 13 tiers de armas x 12 classes (156 armas), drops.
// Nada aqui mexe em arquivo do bot: o instalador liga o MONSTROS_DIM no catalogo de caca e chama registrarDim() nos drops.

export const DIMS = [
  { id: 1, nome: 'Dimensão das Cinzas',      emoji: '🌋', nivel: 62,  mult: 0.85, ess: 'essencia_dim_1', essNome: 'Essência das Cinzas',      tiers: [1, 2] },
  { id: 2, nome: 'Dimensão do Espelho',      emoji: '🪞', nivel: 86,  mult: 0.95, ess: 'essencia_dim_2', essNome: 'Essência do Espelho',      tiers: [3, 4] },
  { id: 3, nome: 'Dimensão Abissal',         emoji: '🌊', nivel: 106, mult: 1.05, ess: 'essencia_dim_3', essNome: 'Essência Abissal',         tiers: [5, 6] },
  { id: 4, nome: 'Dimensão Celestial Caída', emoji: '👼', nivel: 128, mult: 1.15, ess: 'essencia_dim_4', essNome: 'Essência Celestial',       tiers: [7, 8] },
  { id: 5, nome: 'Dimensão do Tempo',        emoji: '⏳', nivel: 150, mult: 1.25, ess: 'essencia_dim_5', essNome: 'Essência Temporal',        tiers: [9, 10, 11] },
  { id: 6, nome: 'Dimensão do Nada',         emoji: '🕳️', nivel: 175, mult: 1.35, ess: 'essencia_dim_6', essNome: 'Essência do Nada',         tiers: [12, 13] },
]

// [nome, emoji, nivel, papel, material, emojiMaterial]
const LISTA = [
  // 1 - Cinzas
  [1, 'Cão de Carvão', '🐕', 62, 'dano', 'Brasa de Carvão', '🔥'],
  [1, 'Espectro Incinerado', '👻', 65, 'agil', 'Cinza Espectral', '🌫️'],
  [1, 'Corvo de Brasa', '🐦', 68, 'agil', 'Pena Incandescente', '🪶'],
  [1, 'Golem de Escória', '🪨', 71, 'tank', 'Escória Fundida', '🪨'],
  [1, 'Bruxa das Chamas Mortas', '🧙', 74, 'dano', 'Grimório Chamuscado', '📕'],
  [1, 'Titã de Cinzas', '🌋', 77, 'tank', 'Coração de Cinzas', '🖤'],
  [1, 'Serpente de Magma Negro', '🐍', 79, 'dano', 'Escama de Magma', '🔶'],
  [1, 'Cavaleiro Calcinado', '🛡️', 82, 'tank', 'Elmo Calcinado', '🪖'],
  [1, 'Fênix Cinzenta', '🦅', 84, 'equil', 'Pluma da Fênix Cinzenta', '🪶'],
  // 2 - Espelho
  [2, 'Reflexo Corrompido', '🪞', 86, 'equil', 'Caco de Reflexo', '🔹'],
  [2, 'Duplo Sombrio', '👥', 88, 'dano', 'Sombra Duplicada', '🌑'],
  [2, 'Aranha de Vidro', '🕷️', 90, 'agil', 'Teia de Vidro', '🕸️'],
  [2, 'Golem Espelhado', '🗿', 92, 'tank', 'Lasca Espelhada', '🔷'],
  [2, 'Dama dos Estilhaços', '👸', 94, 'dano', 'Coroa Estilhaçada', '👑'],
  [2, 'Cavaleiro Invertido', '🤺', 97, 'equil', 'Lâmina Invertida', '🗡️'],
  [2, 'Quimera Cristalina', '🦁', 100, 'tank', 'Garra Cristalina', '💎'],
  [2, 'Ilusionista Partido', '🎭', 102, 'agil', 'Máscara Partida', '🎭'],
  [2, 'Arconte do Reflexo', '💠', 104, 'dano', 'Núcleo Refletor', '💠'],
  // 3 - Abissal
  [3, 'Peixe-Lanterna Gigante', '🐟', 106, 'equil', 'Lanterna Abissal', '🏮'],
  [3, 'Polvo das Profundezas', '🐙', 109, 'agil', 'Tentáculo Profundo', '🦑'],
  [3, 'Sereia Afogada', '🧜', 112, 'dano', 'Lágrima de Sereia', '💧'],
  [3, 'Caranguejo Abissal', '🦀', 115, 'tank', 'Carapaça Abissal', '🐚'],
  [3, 'Água-Viva Venenosa', '🪼', 117, 'agil', 'Veneno Translúcido', '🧪'],
  [3, 'Tubarão Espectral', '🦈', 120, 'dano', 'Dente Espectral', '🦷'],
  [3, 'Cultista do Fundo', '🦑', 122, 'equil', 'Tomo Encharcado', '📘'],
  [3, 'Kraken Menor', '🐙', 124, 'tank', 'Ventosa de Kraken', '⚫'],
  [3, 'Leviatã Jovem', '🐋', 126, 'dano', 'Escama de Leviatã', '🐉'],
  // 4 - Celestial Caida
  [4, 'Querubim Corrompido', '👼', 128, 'agil', 'Halo Rachado', '⭕'],
  [4, 'Sentinela Alada', '🪽', 131, 'equil', 'Asa de Sentinela', '🪽'],
  [4, 'Arcanjo Vigia', '✨', 134, 'dano', 'Fragmento Angelical', '✨'],
  [4, 'Serafim Cego', '🔱', 136, 'tank', 'Olho Selado', '👁️'],
  [4, 'Trombeteiro Sombrio', '🎺', 139, 'dano', 'Trombeta Rouca', '🎺'],
  [4, 'Grifo Dourado', '🦅', 142, 'agil', 'Garra Dourada', '🥇'],
  [4, 'Paladino Decaído', '⚜️', 144, 'tank', 'Brasão Decaído', '⚜️'],
  [4, 'Virtude Rompida', '🕊️', 146, 'equil', 'Pena Rompida', '🕊️'],
  [4, 'Trono Vivo', '👑', 148, 'dano', 'Lasca de Trono', '🪑'],
  // 5 - Tempo
  [5, 'Autômato de Relógio', '⚙️', 150, 'tank', 'Engrenagem Eterna', '⚙️'],
  [5, 'Ampulheta Viva', '⏳', 153, 'equil', 'Areia Congelada', '⏳'],
  [5, 'Guardião de Areia', '🏜️', 156, 'tank', 'Duna Comprimida', '🟨'],
  [5, 'Ceifa-Horas', '🕰️', 159, 'dano', 'Ponteiro Cortante', '🕰️'],
  [5, 'Paradoxo Errante', '🌀', 162, 'agil', 'Fio de Paradoxo', '🌀'],
  [5, 'Cavaleiro do Ontem', '🏇', 165, 'dano', 'Espora do Ontem', '📜'],
  [5, 'Sábio do Amanhã', '🧙', 167, 'equil', 'Profecia Selada', '🔮'],
  [5, 'Besta Cronofágica', '🦖', 170, 'tank', 'Presa Cronofágica', '🦴'],
  [5, 'Tecelão do Destino', '🕸️', 172, 'dano', 'Fio do Destino', '🧵'],
  // 6 - Nada
  [6, 'Sussurro do Vácuo', '🌫️', 175, 'agil', 'Eco do Vácuo', '🔇'],
  [6, 'Olho Sem Rosto', '👁️', 178, 'equil', 'Olho Vazio', '⚪'],
  [6, 'Fragmento do Nada', '⚫', 181, 'tank', 'Estilhaço do Nada', '⚫'],
  [6, 'Horror Informe', '🐙', 184, 'dano', 'Massa Informe', '🟣'],
  [6, 'Anomalia Estelar', '☄️', 187, 'agil', 'Poeira de Anomalia', '☄️'],
  [6, 'Arauto do Fim', '📯', 190, 'dano', 'Chifre do Fim', '📯'],
  [6, 'Colosso Vazio', '🗿', 193, 'tank', 'Rocha do Vazio', '🪨'],
  [6, 'Devorador de Estrelas', '🌌', 196, 'equil', 'Estrela Devorada', '⭐'],
  [6, 'Avatar do Nada', '🕳️', 200, 'dano', 'Semente do Nada', '🌑'],
]

// pontos [nivel, hp, atk, def, agi, xp] tirados dos monstros que ja existem no bot; acima de 100 cresce em curva
const PONTOS = [[62, 3981, 202, 155, 32, 7511], [72, 5454, 240, 184, 37, 9399], [82, 5849, 345, 157, 46, 11424], [92, 8014, 392, 179, 51, 13576], [100, 14894, 442, 253, 57, 23077]]
function curva(n) {
  if (n >= 100) { const d = n - 100; return { hp: 14894 * 1.022 ** d, atk: 442 * 1.012 ** d, def: 253 * 1.012 ** d, agi: 57 + d * 0.5, xp: 23077 * 1.025 ** d } }
  for (let i = 0; i < PONTOS.length - 1; i++) {
    const a = PONTOS[i], b = PONTOS[i + 1]
    if (n >= a[0] && n <= b[0]) { const t = (n - a[0]) / (b[0] - a[0]), L = (k) => a[k] + (b[k] - a[k]) * t; return { hp: L(1), atk: L(2), def: L(3), agi: L(4), xp: L(5) } }
  }
  return { hp: 3981, atk: 202, def: 155, agi: 32, xp: 7511 }
}
const PAPEL = { tank: [1.18, 0.9, 1.2, -3], dano: [0.9, 1.15, 0.85, 3], agil: [0.92, 1.0, 0.9, 12], equil: [1, 1, 1, 0] }

export const slug = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')
export const matKey = (nome) => 'dim_' + slug(nome)

export const MONSTROS_DIM = LISTA.map(([dim, nome, emoji, nivel, papel, mat, emojiMat]) => {
  const c = curva(nivel), p = PAPEL[papel]
  return {
    nome, emoji, minNivel: nivel, dim,
    hp: Math.round(c.hp * p[0]), atk: Math.round(c.atk * p[1]), def: Math.round(c.def * p[2]), agi: Math.max(1, Math.round(c.agi + p[3])),
    xp: Math.round(c.xp), ouro: Math.round(c.xp * 0.48), mat, emojiMat,
  }
})

// os 6 senhores dimensionais (chefes mundiais com vida proporcional aos jogadores)
export const SENHORES = [
  { dim: 1, nome: 'Ignarok, Senhor das Cinzas',        emoji: '🌋', nivelMin: 50, tier: 2,  falas: ['🌋 Ignarok sopra uma onda de cinzas!', '🔥 Ignarok golpeia com punhos de magma!', '☄️ Ignarok chove brasas do céu!'] },
  { dim: 2, nome: 'Narcisis, o Mil Faces',             emoji: '🪞', nivelMin: 70, tier: 4,  falas: ['🪞 Narcisis multiplica suas faces!', '🎭 Narcisis reflete o seu golpe!', '💠 Narcisis estilhaça o chão!'] },
  { dim: 3, nome: 'Thalassor, o Afogador',             emoji: '🌊', nivelMin: 90, tier: 6,  falas: ['🌊 Thalassor invoca uma maré gigante!', '🐙 Thalassor agarra com tentáculos!', '🫧 Thalassor afoga o ar ao redor!'] },
  { dim: 4, nome: 'Azrakel, o Serafim Caído',          emoji: '👼', nivelMin: 110, tier: 8, falas: ['👼 Azrakel lança uma lança de luz negra!', '🪽 Azrakel bate as asas em fúria!', '✨ Azrakel profere um julgamento!'] },
  { dim: 5, nome: 'Chronarius, Devorador de Eras',     emoji: '⏳', nivelMin: 130, tier: 11, falas: ['⏳ Chronarius congela o tempo!', '🕰️ Chronarius acelera os ponteiros!', '🌀 Chronarius abre um paradoxo!'] },
  { dim: 6, nome: 'Vazzaroth, o Nada Primordial',      emoji: '🕳️', nivelMin: 150, tier: 13, falas: ['🕳️ Vazzaroth apaga tudo ao redor!', '🌌 Vazzaroth devora uma estrela!', '⚫ Vazzaroth sussurra o fim!'] },
]

// ---------- armas: 13 tiers x 12 classes = 156 ----------
export const CLASSES_ARMA = {
  guerreiro: ['Espada', '⚔️', 'Guerreiro'], mago: ['Cajado', '🔮', 'Mago'], assassino: ['Adaga', '🗡️', 'Assassino'], arqueiro: ['Arco', '🏹', 'Arqueiro'],
  paladino: ['Martelo', '🔨', 'Paladino'], ceifador: ['Foice', '🪓', 'Ceifador'], gladiador: ['Tridente', '🔱', 'Gladiador'], estigio: ['Lâmina', '🌑', 'Estígio'],
  laminasgemeas: ['Katana', '⚔️', 'Lâminas Gêmeas'], sanguinario: ['Lâmina', '🩸', 'Sanguinário'], necromante: ['Varinha', '🦴', 'Necromante'], bardo: ['Lira', '🎻', 'Bardo'],
}
const ARTIGO = { Espada: 'da', Cajado: 'do', Adaga: 'da', Arco: 'do', Martelo: 'do', Foice: 'da', Tridente: 'do', Lâmina: 'da', Katana: 'da', Varinha: 'da', Lira: 'da' }
// bonus e nivel sobem a cada tier; o ultimo passa o Void (1800)
export const TIERS_ARMA = [
  { n: 1,  nome: 'das Cinzas Ardentes',        nivel: 60,  bonus: 450,  tag: '[Épico]' },
  { n: 2,  nome: 'do Réquiem de Brasa',        nivel: 66,  bonus: 560,  tag: '[Épico]' },
  { n: 3,  nome: 'do Reflexo Partido',         nivel: 72,  bonus: 700,  tag: '[Épico]' },
  { n: 4,  nome: 'do Estilhaço Infinito',      nivel: 80,  bonus: 860,  tag: '[Épico]' },
  { n: 5,  nome: 'da Maré Abissal',            nivel: 88,  bonus: 1050, tag: '[Lendário]' },
  { n: 6,  nome: 'do Leviatã Silente',         nivel: 96,  bonus: 1260, tag: '[Lendário]' },
  { n: 7,  nome: 'da Queda do Serafim',        nivel: 105, bonus: 1500, tag: '[Lendário]' },
  { n: 8,  nome: 'do Trono Caído',             nivel: 115, bonus: 1750, tag: '[Lendário]' },
  { n: 9,  nome: 'da Ampulheta Quebrada',      nivel: 125, bonus: 2000, tag: '[Mítico]' },
  { n: 10, nome: 'do Eco do Tempo',            nivel: 140, bonus: 2300, tag: '[Mítico]' },
  { n: 11, nome: 'da Eternidade',              nivel: 155, bonus: 2650, tag: '[Mítico]' },
  { n: 12, nome: 'do Vácuo Primordial',        nivel: 170, bonus: 3000, tag: '[Espacial]' },
  { n: 13, nome: 'do Fim de Todas as Dimensões', nivel: 190, bonus: 3500, tag: '[Espacial]' },
]
export const armaChave = (classe, n) => `dim_arma_${classe}_${n}`
// custo de forja: essencias da dimensao do tier + ouro
export const custoForja = (t) => ({ ess: [12, 25, 30, 45, 50, 70, 70, 100, 100, 140, 200, 200, 350][t.n - 1], ouro: t.bonus * 150, mats: t.n >= 5 ? 3 + t.n : 2 + t.n })
export const dimDoTier = (n) => DIMS.find((d) => d.tiers.includes(n))

export function registrarDim(ITENS, TABELA) {
  // essencias
  for (const d of DIMS) ITENS[d.ess] ??= { nome: d.essNome, emoji: d.emoji, tipo: 'material', preco: 800 + d.id * 600, nivel: 1 }
  // materiais dos monstros
  for (const m of MONSTROS_DIM) ITENS[matKey(m.mat)] ??= { nome: m.mat, emoji: m.emojiMat, tipo: 'material', preco: Math.round(150 + m.minNivel * 14), nivel: 1 }
  ITENS.fragmento_dimensional ??= { nome: 'Fragmento Dimensional', emoji: '🔮', tipo: 'material', preco: 5000, nivel: 1 }
  // armas
  for (const [classe, [palavra, emoji, classeNome]] of Object.entries(CLASSES_ARMA)) {
    const magico = classe === 'mago' || classe === 'necromante'
    for (const t of TIERS_ARMA) {
      const k = armaChave(classe, t.n)
      ITENS[k] ??= {
        nome: `${palavra} ${t.nome} ${t.tag}`, emoji, tipo: 'arma', bonus: magico ? Math.round(t.bonus * 0.6) : t.bonus,
        preco: Math.round(t.bonus * 60), nivel: t.nivel, exclusivo: true, classe, classeNome, dimensional: t.n,
        ...(magico ? { int: Math.round(t.bonus * 0.4) } : {}),
      }
    }
  }
  // drops de cada monstro
  const add = (T, item, qtd, chance) => { if (ITENS[item] && !T.some((d) => d[0] === item)) T.push([item, qtd, chance]) }
  for (const m of MONSTROS_DIM) {
    const T = (TABELA[m.nome] ??= [])
    const d = DIMS[m.dim - 1], alto = m.minNivel >= 140
    add(T, matKey(m.mat), alto ? 2 : 1, 0.4)
    add(T, d.ess, 1, 0.14)
    add(T, 'fragmento_dimensional', 1, 0.03)
    add(T, 'pocao_vida_suprema', 1, 0.18); add(T, 'pocao_mana_suprema', 1, 0.14)
    add(T, 'gema_rubi', 1, 0.1); add(T, 'gema_safira', 1, 0.08); add(T, 'cristal_sombrio', 1, 0.03); add(T, 'diamante_negro', 1, 0.008); add(T, 'estrela_caida', 1, 0.004)
    // (as armas dimensionais caem pelo dropArmaDim(): so da SUA classe, direto na rolagem de drops)
  }
  // PEDRA BRUTA: dropa mais em tudo (chance e quantidade)
  for (const [k, T] of Object.entries(TABELA)) {
    const e = T.find((x) => x[0] === 'pedra_bruta')
    const boss = k.startsWith('__chefe')
    if (e) { e[1] = Math.max(e[1], boss ? 4 : 2); e[2] = Math.max(e[2], boss ? 0.9 : 0.6) } else T.push(['pedra_bruta', boss ? 4 : 2, boss ? 0.9 : 0.6])
  }
  for (const m of MONSTROS_DIM) { const e = TABELA[m.nome].find((x) => x[0] === 'pedra_bruta'); if (e) e[1] = m.minNivel >= 100 ? 4 : 3 }
}

// arma dimensional da classe de quem matou o monstro (bem rara). Chamada pelo rolarDrops (dropes.js).
export function dropArmaDim(j, chave, ITENS) {
  const m = MONSTROS_DIM.find((x) => x.nome === chave); if (!m || !j?.classe) return null
  const d = DIMS[m.dim - 1], mult = globalThis.__eventoDrop || 1
  for (let i = 0; i < d.tiers.length; i++) {
    const n = d.tiers[i], k = armaChave(j.classe, n), it = ITENS[k]; if (!it) continue
    if (Math.random() >= Math.min(1, 0.0028 / (1 + i * 0.7) * mult)) continue
    j.inventario ??= {}; if ((j.inventario[k] || 0) > 0 || Object.values(j.equip || {}).includes(k)) continue
    j.inventario[k] = 1; return `${it.emoji} ${it.nome}`
  }
  return null
}
