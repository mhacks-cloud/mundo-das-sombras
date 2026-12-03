import fs from 'fs'

function troca(arq, de, para) {
  let t = fs.readFileSync(arq, 'utf8')
  if (t.includes(para)) { console.log('ℹ️ já feito em ' + arq); return }
  if (!t.includes(de)) { console.log('❌ não achei em ' + arq); return }
  fs.copyFileSync(arq, arq + '.bak-mat2')
  fs.writeFileSync(arq, t.replace(de, () => para))
  console.log('✅ ' + arq + ' atualizado')
}

const M = [
  ['gosma_sombria','Gosma Sombria','🟢',30],
  ['nucleo_slime','Núcleo de Slime','🫧',180],
  ['presa_lobo','Presa de Lobo','🐺',45],
  ['pelo_trevas','Pelo das Trevas','🌑',90],
  ['coracao_lobo','Coração de Lobo Alfa','❤️',400],
  ['costela_antiga','Costela Antiga','🦴',40],
  ['cranio_runico','Crânio Rúnico','💀',220],
  ['essencia_espectral','Essência Espectral','👻',80],
  ['lagrima_fantasma','Lágrima de Fantasma','💧',350],
  ['fragmento_obsidiana','Fragmento de Obsidiana','⬛',100],
  ['nucleo_golem','Núcleo de Golem','🔶',700],
  ['chifre_demonio','Chifre de Demônio','😈',150],
  ['chama_infernal','Chama Infernal','🔥',500],
  ['selo_demoniaco','Selo Demoníaco','🔱',1200],
  ['pergaminho_antigo','Pergaminho Antigo','📜',120],
  ['runa_torre','Runa da Torre','🔷',300],
  ['coroa_quebrada','Coroa Quebrada','👑',1500],
  ['coracao_titan','Coração de Titã','🫀',3000],
  ['estrela_caida','Estrela Caída','🌠',5000],
]
const linhas = M.map(([k, n, e, p]) =>
  `  ${k}: { nome: '${n}', emoji: '${e}', tipo: 'material', preco: ${p}, nivel: 1 },`).join('\n')

troca('loja.js', 'export const ITENS = {', 'export const ITENS = {\n' + linhas)

troca('dropes.js', 'Object.assign(TABELA, DROPS_EXTRA)',
`Object.assign(TABELA, DROPS_EXTRA)
const DROPS_MAT = {
  'Slime Sombrio': [['gosma_sombria', 1, 0.45], ['nucleo_slime', 1, 0.05]],
  'Lobo das Trevas': [['presa_lobo', 1, 0.35], ['pelo_trevas', 1, 0.15], ['coracao_lobo', 1, 0.03]],
  'Esqueleto Guerreiro': [['costela_antiga', 1, 0.35], ['cranio_runico', 1, 0.06]],
  'Espectro': [['essencia_espectral', 1, 0.30], ['lagrima_fantasma', 1, 0.05]],
  'Golem de Obsidiana': [['fragmento_obsidiana', 1, 0.35], ['nucleo_golem', 1, 0.04]],
  'Demônio Menor': [['chifre_demonio', 1, 0.25], ['chama_infernal', 1, 0.07], ['selo_demoniaco', 1, 0.012]],
  '__torre': [['pergaminho_antigo', 1, 0.20], ['runa_torre', 1, 0.06]],
  '__chefe_torre': [['coroa_quebrada', 1, 0.20], ['coracao_titan', 1, 0.05]],
}
for (const [k, l] of Object.entries(DROPS_MAT)) if (TABELA[k]) TABELA[k].push(...l)
for (const k of Object.keys(TABELA)) TABELA[k].push(['estrela_caida', 1, 0.002])`)
