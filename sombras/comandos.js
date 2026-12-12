import { NOME_JOGO } from './config.js'

const L = '━━━━━━━━━━━━━━━━━━━━'
const TOPO = `╔══════════════════╗\n   ⚔️ *${NOME_JOGO}* ⚔️\n╚══════════════════╝\n`

const PAGINAS = [
  {
    chaves: ['personagem', 'perfil', 'conta'],
    titulo: '👤 PERSONAGEM',
    linhas: [
      '┣ *!criar Nome*\n┃   Cria seu personagem (1 por jogador)',
      '┣ *!classes*\n┃   Mostra as 12 classes e seus atributos',
      '┣ *!classe N*\n┃   Escolhe sua classe depois do !criar',
      '┣ *!perfil* (ou *!p*)\n┃   Ficha completa com barras e equipamento',
      '┣ *!status*\n┃   Atributos, bônus e tempo dos cooldowns',
      '┣ *!ranking* (ou *!top*)\n┃   Top 10 por nível',
      '┣ *!conquistas*\n┃   Medalhas que dão ouro e títulos',
      '┣ *!titulo N*\n┃   Escolhe o título que aparece no perfil',
      '┗ *!meuid*\n    Mostra seu ID no bot',
    ],
  },
  {
    chaves: ['evolucao', 'evolução', 'progresso'],
    titulo: '📈 EVOLUÇÃO',
    linhas: [
      '┣ *!treinar*\n┃   Ganha XP (a cada 30 min)',
      '┣ *!distribuir atributo N*\n┃   Gasta pontos livres. Ex: !distribuir ataque 2',
      '┣ *!daily*\n┃   Recompensa diária, com bônus de sequência',
      '┣ *!missoes*\n┃   Missões do dia. Use *!missoes coletar* pra pegar',
      '┣ *!evento*\n┃   Janelas de bônus (7h, 12h e 19h). *!evento coletar*',
      '┣ *!skill* / *!skill N*\n┃   Habilidades que gastam mana e dão bônus por 10 min',
      '┣ *!evoluir*\n┃   Evolui sua classe nos níveis 10, 20, 35, 50, 65, 80 e 100',
      '┗ *!pet*\n    Adota e treina um pet com bônus fixo',
    ],
  },
  {
    chaves: ['combate', 'luta', 'batalha'],
    titulo: '⚔️ COMBATE',
    linhas: [
      '┣ *!cacar*\n┃   Luta contra um monstro (a cada 2 min)',
      '┣ *!dungeon N* (ou *!masmorra*)\n┃   3 salas + chefe, com drops (a cada 1h)',
      '┣ *!torre*\n┃   Sobe 1 andar da torre infinita (a cada 3 min)',
      '┣ *!torretop*\n┃   Ranking de quem chegou mais alto',
      '┣ *!descansar*\n┃   Recupera vida e mana (a cada 10 min)',
      '┣ *!drops*\n┃   O que cada monstro dropa. Busque pelo nome: *!drops lobo*',
      '┗ *!bestiario*\n    Monstros que você já derrotou (a 1ª vitória dá bônus)',
    ],
  },
  {
    chaves: ['chefes', 'boss', 'chefe'],
    titulo: '🐉 CHEFES E EVENTOS',
    linhas: [
      '┣ *!boss*\n┃   Chefe global do grupo: vida, placar e tempo',
      '┣ *!atacar*\n┃   Ataca o chefe global (a cada 5 min)',
      '┣ *!mundial*\n┃   Chefe mundial com tempo limite e pontuação',
      '┣ *!am*\n┃   Ataca o chefe mundial (a cada 2 min). Pontos = dano',
      '┃   🏆 O top 3 leva ouro, XP, pontos e itens',
      '┗ *!relampago*\n    Pega o bônus quando um admin abre o evento',
    ],
  },
  {
    chaves: ['pvp', 'arena', 'duelo'],
    titulo: '🏟️ PVP',
    linhas: [
      '┣ *!duelar Nome*\n┃   Desafia outro jogador (vale por 5 min)',
      '┣ *!aceitar*\n┃   Aceita o desafio e o duelo roda na hora',
      '┣ *!recusar*\n┃   Recusa o desafio',
      '┗ *!arena*\n    Ranking de vitórias no PvP',
    ],
  },
  {
    chaves: ['itens', 'loja', 'inventario', 'inventário'],
    titulo: '🎒 ITENS E LOJA',
    linhas: [
      '┣ *!loja*\n┃   Armas, armaduras e poções à venda',
      '┣ *!comprar id [qtd]*\n┃   Ex: !comprar pocao_vida 3',
      '┣ *!inventario* (ou *!inv*)\n┃   Mochila e equipamentos usados',
      '┣ *!equipar id*\n┃   Equipa arma ou armadura',
      '┣ *!desequipar arma|armadura*\n┃   Guarda o equipamento na mochila',
      '┣ *!usar id*\n┃   Usa uma poção de vida ou de mana',
      '┣ *!vender id [qtd]*\n┃   Vende por 50% do preço',
      '┗ 💎 Itens 🔷 Raros, 🟣 Épicos e 🟡 Lendários só caem\n    em dungeons e chefes',
    ],
  },
  {
    chaves: ['guilda', 'guildas', 'clan', 'clã'],
    titulo: '🏯 GUILDA',
    linhas: [
      '┣ *!guilda criar Nome*\n┃   500 ouro, nível 3+',
      '┣ *!guilda entrar Nome*\n┃   Entra numa guilda (máx 10 membros)',
      '┣ *!guilda info*\n┃   Membros, tesouro e nível da guilda',
      '┣ *!guilda doar N*\n┃   Doa ouro e a guilda sobe de nível',
      '┣ *!guilda bonus*\n┃   Bônus diário de ouro e XP',
      '┣ *!guilda sair* / *expulsar Nome*\n┃   Sair ou expulsar (só o líder)',
      '┗ *!guildas*\n    Ranking das guildas',
    ],
  },
  {
    chaves: ['passiva', 'passivas', 'int', 'inteligencia', 'afinidade'],
    titulo: '🎭 CLASSES E EQUIPAMENTOS',
    linhas: [
      '┣ *!passiva*\n│   Mostra a passiva da sua classe. *!passiva todas* mostra as 12',
      '┣ *!int*\n│   Só Mago e Necromante: seus pontos de Inteligência e a arma equipada',
      '┣ *!distribuir int N*\n│   Gasta pontos em Inteligência (Mago e Necromante)',
      '┗ *!afinidade*\n    Mostra as armas e a armadura ideais da sua classe e se o que você equipou rende bem'
    ]
  },
  {
    chaves: ['admin2', 'adm2', 'backup', 'banir', 'manutencao', 'resetar'],
    titulo: '🛠️ ADMIN 2',
    linhas: [
      '┣ *!backup*\n│   Salva uma cópia dos dados em dados/backup',
      '┣ *!jogadores*\n│   Total de jogadores e o Top 10',
      '┣ *!ver Nome*\n│   Ficha completa de um jogador',
      '┣ *!setnivel Nome N*\n│   Muda o nível de um jogador',
      '┣ *!tirar Nome item chave [qtd]*\n│   Tira um item do inventário',
      '┣ *!darcartao Nome [qtd]*\n│   Dá o Cartão de Troca de Classe',
      '┣ *!banir Nome* e *!desbanir Nome*\n│   Bloqueia ou libera um jogador',
      '┣ *!manutencao on|off*\n│   Bloqueia o RPG para todos, menos admins',
      '┗ *!resetar Nome*\n    Apaga a ficha inteira (pede confirmação com *!resetar Nome confirmar*)'
    ]
  },
  {
    chaves: ['novidades', 'trocarclasse', 'sets', 'aprimorar', 'forja', 'berkas'],
    titulo: '🆕 NOVIDADES',
    linhas: [
      '┣ *!trocarclasse N*\n│   Usa o cartão de troca de classe (uso único). Depois: *!trocarclasse confirmar*',
      '┣ *!aprimorar*\n│   Sobe de +1 a +18 a arma, armadura, elmo, colar, botas e anel (ouro + material)',
      '┣ *!aprimorar tabela*\n│   Mostra as chances e os custos de cada nível',
      '┣ *!forja*\n│   Fabrica itens com materiais. Agora também elmo, botas, colar e anel',
      '┣ *!sets*\n│   Mostra os sets de 3 peças e os bônus de 2 e 3 peças',
      '┗ *!boss* e *!atacar*\n    Berkas: chefe que abre só sábado e domingo. Drops só se ele morrer (nível 10+ e 2% do dano)'
    ]
  },
  {
    chaves: ['chefao', 'chefe', 'worldboss', 'golpear'],
    titulo: '🌌 CHEFE DE MUNDO',
    linhas: [
      '┣ *!chefao*\n│   Status do chefe, ranking de dano e horário do próximo',
      '┣ *!golpear*\n│   Ataca o chefe (a cada 75s). Nível mínimo 10',
      '┣ Surge às 12h, 18h e 21h (Brasília) e fica 40 min',
      '┗ 🎁 Troféus 👑📿💍 para os maiores danos • 🌌 Essência de Mundo para todos'
    ]
  },
  {
    chaves: ['ranking', 'rank', 'top', 'rankings', 'liga', 'ligas'],
    titulo: '🏆 RANKING',
    linhas: [
      '┣ *!ranking*\n│   Top 10 por poder, com liga e setas ▲▼ de movimento',
      '┣ *!ranking nivel | riqueza | torre | arena | bestiario | abates*\n│   Outras categorias (adicione o nº da página: *!ranking poder 2*)',
      '┣ *!ranking classe mago* • *!ranking guilda* • *!ranking semana*',
      '┗ *!ranking eu*\n    Sua ficha: posição em tudo e quanto falta para ultrapassar'
    ]
  },
  {
    chaves: ['sazonal', 'temporada', 'presente', 'natal', 'halloween'],
    titulo: '🎄 EVENTOS SAZONAIS',
    linhas: [
      '┣ *!sazonal*\n│   Temporada atual, bônus de XP e suas moedas',
      '┣ *!presente*\n│   Presente diário (sequência de até 7 dias)',
      '┣ *!sazonal loja* • *!sazonal comprar N*\n│   Itens exclusivos da temporada',
      '┗ *!sazonal calendario*\n    Próximas temporadas'
    ]
  },
  {
    chaves: ['admin', 'adm'],
    titulo: '👑 ADMIN',
    linhas: [
      '┣ *!admin*\n┃   Painel com todos os comandos de admin',
      '┣ *!dar Nome ouro|xp|pontos|nivel|item*\n┃   Entrega recompensas a um jogador',
      '┣ *!curar Nome*\n┃   Vida e mana cheias',
      '┣ *!resetcd Nome*\n┃   Zera todos os tempos de espera',
      '┣ *!anuncio texto*\n┃   Aviso formatado no grupo',
      '┣ *!mundial iniciar|parar*\n┃   Abre ou encerra o chefe mundial',
      '┗ *!relampago iniciar|parar*\n    Abre ou encerra o evento relâmpago',
    ],
  },
]

PAGINAS.push(...[{"chaves":["mds","v1","mdsv1","painel","contratos","marcos","gloria","alquimia"],"titulo":"✨ MDS V2.0","linhas":["!mds — Central dos novos sistemas","!painel — Resumo do herói","!contratos — Missões diárias; !contratos coletar","!marcos — Marcos e recompensas do bestiário","!gloria — Bênçãos permanentes","!alquimia e !elixir — Elixires","!rankings e !poder — Salão da fama e poder","!versao — Versão atual"]},{"chaves":["banco","pagar","economia"],"titulo":"🏦 BANCO E ECONOMIA","linhas":["!banco — Saldo e juros de ouro virtual","!banco depositar N e !banco sacar N","!pagar Nome valor — Transferência de ouro virtual; taxa descontada do envio"]},{"chaves":["v2","montaria","montarias","estabulo","forjar","reinos"],"titulo":"🐎 REINOS E MONTARIAS","linhas":["!reinos — os quatro reinos (nível 61 a 100)","!montaria — lista, loja, comprar, domar, montar, desmontar, alimentar","!forjar — equipamentos tiers 70, 80, 90 e 100","!montaria domar sela_x — selas obtidas nas caçadas"]}])

function indice() {
  const lista = PAGINAS.map((p, i) => `*${i + 1}.* ${p.titulo}`).join('\n')
  return (
    `${TOPO}\n📖 *GUIA DE COMANDOS*\n${L}\n\n${lista}\n\n${L}\n` +
    'Veja os detalhes de cada parte:\n' +
    '┣ *!comandos 1* (número)\n' +
    '┗ *!comandos combate* (nome)\n\n' +
    '🚀 *Começando?*\n' +
    '1️⃣ *!criar Nome*\n2️⃣ *!classe N*\n3️⃣ *!daily* e *!treinar*\n4️⃣ *!cacar* e *!dungeon 1*\n\n' +
    `${L}\n💡 *!rpg* mostra seu resumo e *!perfil* sua ficha`
  )
}

function acharPagina(entrada) {
  const e = entrada
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
  if (/^\d{1,2}$/.test(e)) return PAGINAS[Number(e) - 1] || null
  return PAGINAS.find((p) => p.chaves.some((c) => c.normalize('NFD').replace(/[\u0300-\u036f]/g, '') === e)) || null
}

export async function cmdComandos({ args }) {
  if (args.length === 0) return indice()
  const p = acharPagina(args[0])
  if (!p) return `⚠️ Categoria não encontrada.\n\n${indice()}`
  const n = PAGINAS.indexOf(p) + 1
  const prox = PAGINAS[n % PAGINAS.length]
  return (
    `${TOPO}\n*${p.titulo}*\n${L}\n\n${p.linhas.join('\n\n')}\n\n${L}\n` +
    `➡️ Próxima: *!comandos ${(n % PAGINAS.length) + 1}* (${prox.titulo.replace(/^\S+\s/, '')})\n` +
    '📖 Menu geral: *!comandos*'
  )
}
