// MDS ENCONTROS - eventos com escolha durante a !cacar.
// Depois de uma cacada bem-sucedida, ~12% de chance de aparecer um ENCONTRO (viajante ferido, bau trancado, altar de sangue...).
// O jogador escolhe uma opcao com  !agir 1  /  !agir 2  /  !agir 3.  Cada opcao tem resultados com sorte e risco. +30 encontros diferentes.
// Nunca mata: a vida minima apos um encontro e 1. Perda de ouro limitada a 15% do que voce tem.
import fs from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buscarJogador, salvar } from './banco.js'
import { ITENS } from './loja.js'
import { ehAdmin } from './admin.js'
import { subirNiveis } from './dungeon.js'
import { xpParaProximoNivel } from './config.js'

const AQUI = dirname(fileURLToPath(import.meta.url)), DADOS = join(AQUI, '..', 'dados')
const ARQ = join(DADOS, 'encontros.json')
const L = '━━━━━━━━━━━━━━━━━━'
// ===== AJUSTES =====
const CHANCE = 0.12            // chance de encontro apos cada cacada vencida
const ESPERA_MS = 4 * 60000    // minimo entre dois encontros do mesmo jogador
const VALIDADE_MS = 10 * 60000 // tempo para escolher
const NIVEL_MIN = 3
const fmt = (n) => Math.round(Number(n) || 0).toLocaleString('pt-BR')
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1))
ITENS.poeira_gashapon ??= { nome: 'Poeira de Gashapon', emoji: '🌟', tipo: 'material', preco: 0, nivel: 1 }

let runas = null
try { runas = await import('./v3_runas.js') } catch {}
let cal = null
try { cal = await import('./v3_sazonal_cal.js') } catch {}
const natal = () => { try { return cal?.temporadaAtiva?.()?.chave === 'natal' } catch { return false } }

// ===== ENCONTROS =====
// opcao: [rotulo, [ [peso, texto, efeitos], ... ]]   efeitos: ouro (x base), xp (% do prox. nivel), hp (% da vida max), item [chave, qtd], runa (true)
const E = (min, titulo, texto, opcoes, quando) => ({ min, titulo, texto, opcoes, quando })
const ENCONTROS = [
  E(1, '🩹 Viajante Ferido', 'Um viajante caído na trilha pede ajuda, com a perna sangrando.', [
    ['Ajudar', [[70, 'Ele agradece e te dá uma recompensa.', { ouro: 1.5, xp: 0.01 }], [30, 'Era uma emboscada de ladrões!', { hp: -0.15 }]]],
    ['Roubar a bolsa dele', [[60, 'Você pega a bolsa e some.', { ouro: 2 }], [40, 'Guardas te flagram e cobram multa.', { ouro: -1 }]]],
    ['Ignorar', [[100, 'Você segue seu caminho.', {}]]]]),
  E(1, '📦 Baú Trancado', 'Um baú velho no meio do mato, com uma fechadura enferrujada.', [
    ['Arrombar', [[50, 'Clique! Tinha ouro dentro.', { ouro: 3 }], [50, 'Uma armadilha de dardos te acerta.', { hp: -0.2 }]]],
    ['Chutar a tampa', [[60, 'Algumas moedas caem.', { ouro: 0.5 }], [40, 'Você machuca o pé.', { hp: -0.05 }]]],
    ['Deixar pra lá', [[100, 'Melhor não arriscar.', {}]]]]),
  E(1, '⛲ Poço dos Desejos', 'Um poço antigo brilha com uma luz azulada.', [
    ['Jogar uma moeda', [[50, 'O poço brilha e você sente poder.', { ouro: -0.3, xp: 0.03 }], [30, 'Uma chuva de moedas sobe do fundo!', { ouro: 2 }], [20, 'Nada acontece. A moeda some.', { ouro: -0.3 }]]],
    ['Beber a água', [[70, 'A água é revigorante.', { hp: 0.25 }], [30, 'A água é amarga e te dá enjoo.', { hp: -0.1 }]]],
    ['Ir embora', [[100, 'Você segue em frente.', {}]]]]),
  E(5, '🕯️ Mercador Sombrio', 'Um vulto encapuzado oferece poções "especiais".', [
    ['Comprar', [[100, 'Você paga e leva 2 poções.', { ouro: -1, item: ['pocao_vida', 2] }]]],
    ['Barganhar', [[50, 'Ele cede e dá 3 poções por pouco.', { ouro: -0.4, item: ['pocao_vida', 3] }], [50, 'Ele se ofende e desaparece.', {}]]],
    ['Recusar', [[100, 'Ele some na névoa.', {}]]]]),
  E(3, '🧚 Fada na Rede', 'Uma fadinha está presa numa rede de caçador.', [
    ['Libertar', [[80, 'Ela te abençoa antes de voar.', { xp: 0.025, item: ['erva_pantano', 1] }], [20, 'Ela é travessa e pega uma moeda.', { ouro: -0.3 }]]],
    ['Levar para vender', [[100, 'Um colecionador paga bem.', { ouro: 1.8 }]]],
    ['Deixar', [[100, 'Você a deixa para trás.', {}]]]]),
  E(5, '🗿 Ruínas com Inscrições', 'Runas antigas brilham numa parede de pedra.', [
    ['Decifrar', [[55, 'Você aprende um segredo antigo.', { xp: 0.04 }], [45, 'Uma maldição te atinge.', { hp: -0.15 }]]],
    ['Copiar no pergaminho', [[100, 'Algum conhecimento fica registrado.', { xp: 0.015 }]]],
    ['Seguir adiante', [[100, 'Sem tempo para isso.', {}]]]]),
  E(1, '🐺 Lobo Ferido', 'Um lobo grande, ferido, rosna fraco.', [
    ['Tratar a ferida', [[70, 'O lobo te segue um tempo e deixa um presente.', { xp: 0.015, item: ['couro', 2] }], [30, 'Ele te morde de susto.', { hp: -0.1 }]]],
    ['Abater', [[100, 'Pelagem boa.', { item: ['couro', 3], xp: 0.005 }]]],
    ['Deixar em paz', [[100, 'Você se afasta devagar.', {}]]]]),
  E(8, '🕯️ Cultistas em Ritual', 'Encapuzados cantam ao redor de uma fogueira roxa.', [
    ['Interromper', [[60, 'Eles fogem e deixam suas oferendas.', { ouro: 2.5, xp: 0.02 }], [40, 'Um deles lança uma maldição!', { hp: -0.25 }]]],
    ['Observar escondido', [[100, 'Você aprende algo sobre os rituais.', { xp: 0.012 }]]],
    ['Fugir', [[100, 'Você sai de fininho.', {}]]]]),
  E(1, '🍄 Cogumelo Brilhante', 'Um cogumelo azul pulsa na escuridão.', [
    ['Comer', [[40, 'Você se sente revigorado!', { hp: 0.3 }], [30, 'Dá uma tontura forte.', { hp: -0.15 }], [30, 'Visões estranhas ensinam algo.', { xp: 0.02 }]]],
    ['Guardar', [[100, 'Você junta ervas por perto.', { item: ['erva_pantano', 2] }]]],
    ['Ignorar', [[100, 'Melhor não.', {}]]]]),
  E(10, '⚔️ Duelo de Honra', 'Um cavaleiro solitário te desafia.', [
    ['Aceitar o duelo', [[50, 'Você vence e ganha o prêmio dele.', { ouro: 3, xp: 0.015 }], [50, 'Ele vence e te humilha.', { hp: -0.2, ouro: -0.5 }]]],
    ['Recusar com educação', [[100, 'Ele respeita sua decisão.', { xp: 0.005 }]]],
    ['Atacar de surpresa', [[40, 'Funciona. Ele cai.', { ouro: 3.5 }], [60, 'Ele estava pronto e te fere.', { hp: -0.3 }]]]]),
  E(2, '🌉 Ponte Quebrada', 'A ponte tem metade das tábuas faltando.', [
    ['Pular os vãos', [[60, 'Você passa com agilidade.', { xp: 0.01 }], [40, 'Uma tábua cede!', { hp: -0.2 }]]],
    ['Procurar outro caminho', [[100, 'Você acha moedas no mato.', { ouro: 0.4 }]]],
    ['Voltar', [[100, 'Você desiste da travessia.', {}]]]]),
  E(12, '🚚 Caravana Atacada', 'Uma caravana é atacada por bandidos.', [
    ['Defender', [[65, 'Os mercadores te pagam bem.', { ouro: 3, xp: 0.02 }], [35, 'A luta é dura.', { hp: -0.2, xp: 0.01 }]]],
    ['Saquear junto', [[60, 'Você leva um bom saque.', { ouro: 2.5 }], [40, 'Os bandidos te enxotam.', { ouro: -0.7 }]]],
    ['Seguir viagem', [[100, 'Não é problema seu.', {}]]]]),
  E(6, '🗽 Estátua Antiga', 'Uma estátua de olhos vazios te observa.', [
    ['Tocar', [[50, 'Uma energia sobe pelo seu braço.', { xp: 0.03 }], [50, 'Um choque te atinge.', { hp: -0.1 }]]],
    ['Quebrar', [[50, 'Uma gema estava escondida dentro!', { item: ['gema_rubi', 1] }], [50, 'Só pó e pedra.', { item: ['pedra_bruta', 1] }]]],
    ['Rezar', [[100, 'Você se sente em paz.', { hp: 0.2 }]]]]),
  E(7, '🔮 Cartomante', 'Uma mulher de véu oferece ler o seu destino.', [
    ['Pagar a leitura', [[60, 'As cartas revelam seu caminho.', { ouro: -0.5, xp: 0.04 }], [40, 'Previsão vaga, mas útil.', { ouro: -0.5, xp: 0.01 }]]],
    ['Recusar', [[100, 'Ela sorri e some.', {}]]]]),
  E(6, '🎲 Dados do Goblin', 'Um goblin te chama para um jogo de dados.', [
    ['Apostar', [[50, 'Sorte! Você ganha tudo.', { ouro: 2 }], [50, 'O goblin vence.', { ouro: -1 }]]],
    ['Trapacear', [[30, 'Ele nem percebe!', { ouro: 4 }], [70, 'Ele percebe e te expulsa na pancada.', { ouro: -1.5, hp: -0.1 }]]],
    ['Recusar', [[100, 'Ele resmunga.', {}]]]]),
  E(15, '🥚 Ninho de Dragão', 'Um ovo repousa num ninho quente.', [
    ['Roubar o ovo', [[15, 'Você pega algo valioso nele.', { item: ['poeira_gashapon', 8], ouro: 2 }], [85, 'A mãe dragão chega rugindo!', { hp: -0.3 }]]],
    ['Observar de longe', [[100, 'Uma visão marcante.', { xp: 0.02 }]]],
    ['Ir embora', [[100, 'Você sai de fininho.', {}]]]]),
  E(8, '🌑 Rio de Águas Negras', 'O rio escuro bloqueia o caminho.', [
    ['Atravessar a nado', [[60, 'Você chega do outro lado.', { xp: 0.02, hp: -0.05 }], [40, 'A correnteza te leva.', { hp: -0.2 }]]],
    ['Pescar', [[50, 'Você pesca algo gelado.', { item: ['cristal_gelo', 1] }], [50, 'Nada pica.', {}]]],
    ['Voltar', [[100, 'Você contorna.', {}]]]]),
  E(10, '🧙 Eremita Sábio', 'Um velho eremita medita numa caverna.', [
    ['Ouvir seus conselhos', [[100, 'Você aprende muito.', { xp: 0.03 }]]],
    ['Pedir ouro', [[50, 'Ele dá algumas moedas.', { ouro: 1.5 }], [50, 'Ele te lança uma praga.', { hp: -0.1 }]]],
    ['Desafiar para um duelo', [[50, 'Você vence e ele elogia.', { xp: 0.05 }], [50, 'Ele vence com um dedo.', { hp: -0.2 }]]]]),
  E(4, '💀 Tesouro do Esqueleto', 'Um esqueleto sentado segura uma bolsa.', [
    ['Pegar a bolsa', [[70, 'Está cheia de ouro.', { ouro: 2 }], [30, 'A bolsa está amaldiçoada.', { ouro: 1, hp: -0.1 }]]],
    ['Enterrar o corpo', [[100, 'Um gesto nobre. Você sente paz.', { xp: 0.02 }]]]]),
  E(15, '🪨 Pedra de Runa', 'Uma pedra coberta de símbolos pulsa.', [
    ['Examinar', [[12, 'A pedra se desfaz em uma runa!', { runa: true }], [38, 'Resta um pó brilhante.', { item: ['poeira_gashapon', 3] }], [50, 'Nada acontece.', {}]]],
    ['Tocar com a mão', [[60, 'Dói, mas deixa uma marca.', { hp: -0.15, xp: 0.02 }], [10, 'A pedra reage e solta uma runa!', { runa: true }], [30, 'Nada.', {}]]],
    ['Deixar', [[100, 'Você segue.', {}]]]]),
  E(2, '🎻 Bardo Errante', 'Um bardo toca numa fogueira à beira da estrada.', [
    ['Pagar uma canção', [[100, 'A música te inspira.', { ouro: -0.3, xp: 0.03 }]]],
    ['Cantar junto', [[100, 'Vocês se divertem.', { xp: 0.015 }]]],
    ['Roubar o chapéu', [[60, 'Algumas moedas!', { ouro: 1 }], [40, 'Ele grita e te acerta o alaúde.', { hp: -0.1 }]]]]),
  E(9, '🪞 Espelho Amaldiçoado', 'Um espelho antigo mostra uma versão sombria de você.', [
    ['Encarar', [[50, 'Você se vê mais forte.', { xp: 0.04 }], [50, 'A imagem te ataca por dentro.', { hp: -0.2 }]]],
    ['Quebrar', [[100, 'Sete anos de azar? Só uns cacos.', { ouro: 0.3 }]]],
    ['Cobrir com um pano', [[100, 'Melhor evitar.', {}]]]]),
  E(12, '🦎 Lagarto Gigante', 'Um lagarto enorme dorme sobre escamas brilhantes.', [
    ['Pegar as escamas', [[60, 'Você leva escamas valiosas sem acordá-lo.', { item: ['couro', 4] }], [40, 'Ele acorda!', { hp: -0.25 }]]],
    ['Atacar', [[55, 'Você vence.', { xp: 0.025, item: ['couro', 2] }], [45, 'Ele é forte demais.', { hp: -0.25 }]]],
    ['Passar de fininho', [[100, 'Ele nem se mexe.', {}]]]]),
  E(1, '🍺 Taverna na Estrada', 'Uma taverna pequena, quente e barulhenta.', [
    ['Descansar uma noite', [[100, 'Você acorda renovado.', { ouro: -0.3, hp: 0.4 }]]],
    ['Ouvir rumores', [[100, 'Você descobre algo útil.', { xp: 0.02 }]]],
    ['Seguir viagem', [[100, 'Sem pausa.', {}]]]]),
  E(14, '🌫️ Sombra que Sussurra', 'Uma sombra sussurra seu nome entre as árvores.', [
    ['Ouvir', [[50, 'Ela revela um segredo.', { xp: 0.03 }], [50, 'As palavras te corroem.', { hp: -0.15 }]]],
    ['Banir com um golpe', [[100, 'Ela some e deixa um brilho.', { ouro: 0.8 }]]],
    ['Correr', [[100, 'Você corre sem olhar pra trás.', {}]]]]),
  E(5, '🌳 Colar na Árvore', 'Um colar de ouro balança num galho.', [
    ['Pegar', [[60, 'É de ouro puro!', { ouro: 2 }], [40, 'Uma maldição se prende em você.', { hp: -0.15 }]]],
    ['Deixar', [[100, 'Parece armadilha.', { xp: 0.01 }]]]]),
  E(9, '⛏️ Mineiro Soterrado', 'Um mineiro grita de dentro de uma galeria desabada.', [
    ['Cavar para salvá-lo', [[70, 'Você o salva e ele te paga.', { item: ['pedra_bruta', 3], ouro: 1 }], [30, 'Outro desabamento!', { hp: -0.15 }]]],
    ['Chamar ajuda', [[100, 'Chega socorro. Ele agradece.', { ouro: 0.5 }]]]]),
  E(20, '🦊 Raposa de Nove Caudas', 'Uma raposa mística te observa e começa a andar.', [
    ['Seguir', [[70, 'Ela te leva a uma fonte de poder.', { xp: 0.05 }], [30, 'Você se perde na floresta.', { ouro: -0.3 }]]],
    ['Oferecer comida', [[100, 'Ela aceita e deixa uma bênção.', { xp: 0.02, hp: 0.15 }]]],
    ['Ignorar', [[100, 'Ela some.', {}]]]]),
  E(20, '🩸 Altar de Sangue', 'Um altar manchado pede uma oferenda.', [
    ['Oferecer seu sangue', [[85, 'O altar aceita e te concede poder.', { hp: -0.15, xp: 0.06 }], [15, 'O altar entrega uma runa!', { hp: -0.15, runa: true }]]],
    ['Oferecer ouro', [[100, 'O altar aceita o ouro.', { ouro: -1, xp: 0.03 }]]],
    ['Ignorar', [[100, 'Você se afasta.', {}]]]]),
  E(25, '🗻 Gigante Adormecido', 'Um gigante ronca ao lado de uma bolsa enorme.', [
    ['Furtar a bolsa', [[40, 'Sucesso! A bolsa é pesada.', { ouro: 5 }], [60, 'Ele acorda e te arremessa.', { hp: -0.35 }]]],
    ['Passar de fininho', [[100, 'Você passa e ainda acha algo no chão.', { xp: 0.01 }]]]]),
  // ---- ENCONTROS DE NATAL (so aparecem durante o Natal das Sombras) ----
  E(1, '🎅 Papai Noel Atolado', 'O trenó do Papai Noel está atolado na neve, com renas assustadas.', [
    ['Empurrar o trenó', [[70, 'O trenó sai! Ele te presenteia.', { ouro: 2.5, xp: 0.02 }], [30, 'Você escorrega e cai na neve.', { hp: -0.1, xp: 0.01 }]]],
    ['Pegar um presente escondido', [[45, 'Ninguém viu! Era um presente valioso.', { ouro: 3, item: ['poeira_gashapon', 2] }], [55, 'O Noel te vê e te dá carvão.', { ouro: -0.5 }]]],
    ['Deixar pra lá', [[100, 'O Noel suspira e dá um jeito.', {}]]]], natal),
  E(1, '🦌 Rena Perdida', 'Uma rena de nariz brilhante está perdida na floresta.', [
    ['Guiar de volta ao trenó', [[75, 'A rena te abençoa com luz natalina.', { xp: 0.035, hp: 0.2 }], [25, 'Ela te empurra de susto.', { hp: -0.05 }]]],
    ['Acariciar', [[100, 'Ela se aquece e deixa algo brilhante.', { item: ['cristal_gelo', 1], xp: 0.01 }]]],
    ['Seguir viagem', [[100, 'A rena some entre as árvores.', {}]]]], natal),
  E(5, '🧝 Elfo Ladrão', 'Um elfo foi flagrado roubando biscoitos de gengibre.', [
    ['Denunciar', [[100, 'O Noel agradece com uma recompensa.', { ouro: 2, xp: 0.015 }]]],
    ['Fazer parceria', [[55, 'Vocês dividem um saque enorme!', { ouro: 3.5 }], [45, 'Os guardas te pegam.', { ouro: -1, hp: -0.1 }]]],
    ['Perseguir', [[50, 'Você pega o elfo e leva os biscoitos.', { hp: 0.3, xp: 0.01 }], [50, 'Ele escapa e você escorrega no gelo.', { hp: -0.15 }]]]], natal),
  E(3, '⛄ Boneco de Neve Vivo', 'Um boneco de neve acena para você e propõe uma batalha de bolas de neve.', [
    ['Aceitar o desafio', [[60, 'Você vence! O boneco derrete sorrindo.', { xp: 0.03, ouro: 1 }], [40, 'Uma bola de gelo te acerta o rosto.', { hp: -0.12 }]]],
    ['Construir um boneco juntos', [[100, 'Vocês se divertem. O clima natalino te fortalece.', { xp: 0.02, hp: 0.15 }]]],
    ['Ignorar', [[100, 'Ele fica triste.', {}]]]], natal),
  E(8, '🎁 Presente sob a Árvore', 'Um presente misterioso sem etiqueta está sob uma árvore de Natal na trilha.', [
    ['Abrir agora', [[50, 'Dentro tem ouro e um mimo.', { ouro: 3, item: ['poeira_gashapon', 3] }], [35, 'Uma caixinha de música toca e te acalma.', { hp: 0.3 }], [15, 'É uma runa! Boa sorte natalina!', { runa: true }]]],
    ['Procurar o dono', [[100, 'O dono aparece e agradece.', { ouro: 1.5, xp: 0.02 }]]],
    ['Deixar', [[100, 'Você segue.', {}]]]], natal),
  E(10, '🔔 Sinos da Meia-Noite', 'Sinos tocam sozinhos no meio da floresta gelada.', [
    ['Tocar junto', [[60, 'A música ecoa e te enche de energia.', { xp: 0.04 }], [40, 'Um espírito invernal te assusta.', { hp: -0.15 }]]],
    ['Rezar por paz', [[100, 'Uma luz quente te envolve.', { hp: 0.35 }]]],
    ['Silenciar os sinos', [[100, 'Você acha moedas dentro de um dos sinos.', { ouro: 1.2 }]]]], natal),
  E(15, '😈 Sombra do Krampus', 'Uma sombra com chifres assombra a trilha e deixa carvão no chão.', [
    ['Enfrentar', [[50, 'A sombra cai e deixa algo valioso.', { xp: 0.05, ouro: 2 }], [50, 'Ela te amaldiçoa com gelo.', { hp: -0.25 }]]],
    ['Oferecer um biscoito', [[70, 'A sombra aceita e vai embora.', { xp: 0.015 }], [30, 'Ela ri e leva o biscoito e sua moeda.', { ouro: -0.4 }]]],
    ['Fugir', [[100, 'Você escapa no último segundo.', {}]]]], natal),
  E(30, '📜 Mensageiro do Void', 'Um mensageiro etéreo te entrega uma carta lacrada.', [
    ['Abrir a carta', [[55, 'Visões do Void expandem sua mente.', { xp: 0.045 }], [25, 'Poeira estelar cai do papel.', { item: ['poeira_gashapon', 5] }], [20, 'O selo queima sua mão.', { hp: -0.15 }]]],
    ['Queimar a carta', [[100, 'O mensageiro some em fumaça.', { ouro: 0.5 }]]]]),
]

// ===== estado =====
let S = null
const ler = () => { if (S) return S; try { S = JSON.parse(fs.readFileSync(ARQ, 'utf8')) } catch { S = {} } S.pend ??= {}; S.ult ??= {}; return S }
const gravar = () => { try { fs.mkdirSync(DADOS, { recursive: true }); fs.writeFileSync(ARQ + '.tmp', JSON.stringify(S, null, 1)); fs.renameSync(ARQ + '.tmp', ARQ) } catch (e) { console.log('[encontros] gravar:', e?.message) } }
const totalXp = (j) => { let t = j.xp || 0; for (let n = 1; n < (j.nivel || 1); n++) t += xpParaProximoNivel(n); return t }
const nomeItem = (k) => (ITENS[k] ? `${ITENS[k].emoji || ''} ${ITENS[k].nome}` : k)

function textoEncontro(enc) {
  return `🎲 *ENCONTRO!* ${enc.titulo}\n${L}\n_${enc.texto}_\n${L}\n${enc.opcoes.map((o, i) => `*${i + 1}.* ${o[0]}`).join('\n')}\n${L}\n👉 Responda com *!agir 1* (você tem 10 min)`
}
function sortear(j) {
  const elig = ENCONTROS.map((e, i) => ({ e, i })).filter(({ e }) => (j.nivel || 1) >= e.min && (!e.quando || e.quando()))
  if (!elig.length) return null
  // evita repetir o ultimo encontro
  const ult = ler().ult[j.id]?.ultimo
  const pool = elig.length > 1 ? elig.filter(({ i }) => i !== ult) : elig
  return pool[Math.floor(Math.random() * pool.length)]
}
export function resolver(j, enc, escolha) {
  const op = enc.opcoes[escolha]; if (!op) return null
  const rs = op[1], tot = rs.reduce((a, r) => a + r[0], 0)
  let x = Math.random() * tot, r = rs[0]
  for (const rr of rs) { x -= rr[0]; if (x <= 0) { r = rr; break } }
  const ef = r[2] || {}, lin = []
  const nv = j.nivel || 1
  if (ef.ouro) {
    let v = Math.round((600 + nv * 45) * ef.ouro)
    if (v < 0) v = -Math.min(-v, Math.floor((j.ouro || 0) * 0.15))
    if (v) { j.ouro = Math.max(0, (j.ouro || 0) + v); lin.push(`💰 ${v > 0 ? '+' : ''}${fmt(v)} ouro`) }
  }
  if (ef.xp) { const v = Math.round(xpParaProximoNivel(Math.min(nv, 199)) * ef.xp); j.xp = (j.xp || 0) + v; lin.push(`✨ +${fmt(v)} XP`); if (subirNiveis(j) > 0) lin.push(`🌟 Nível ${j.nivel}!`) }
  if (ef.hp) {
    const delta = Math.round((j.hpMax || 100) * ef.hp), antes = j.hp || 0
    j.hp = Math.max(1, Math.min(j.hpMax || 100, antes + delta)); const real = j.hp - antes
    if (real) lin.push(`❤️ ${real > 0 ? '+' : ''}${fmt(real)} vida`)
  }
  if (ef.item && ITENS[ef.item[0]]) { j.inventario ??= {}; j.inventario[ef.item[0]] = (j.inventario[ef.item[0]] || 0) + ef.item[1]; lin.push(`🎁 ${nomeItem(ef.item[0])} x${ef.item[1]}`) }
  if (ef.runa && runas?.sortearRuna) lin.push(`🔮 ${runas.sortearRuna(j, Math.max(10, Math.round(nv / 2)), 1)}`)
  else if (ef.runa) { j.ouro = (j.ouro || 0) + 2000; lin.push('💰 +2.000 ouro') }
  return { texto: r[1], lin }
}

async function cmdAgir({ id, args }) {
  const j = buscarJogador(id); if (!j) return '⚠️ Você ainda não tem personagem. Crie com *!criar SeuNome*'
  const st = ler(), p = st.pend[id]
  if (!p || p.exp < Date.now()) { if (p) { delete st.pend[id]; gravar() } return '🎲 Você não tem nenhum encontro agora. Eles aparecem de surpresa quando você usa *!cacar*.' }
  const enc = ENCONTROS[p.i], n = Number(args?.[0])
  if (!Number.isInteger(n) || n < 1 || n > enc.opcoes.length) return textoEncontro(enc)
  delete st.pend[id]
  const res = resolver(j, enc, n - 1); gravar(); await salvar()
  return `🎲 *${enc.titulo}*\nVocê escolheu: *${enc.opcoes[n - 1][0]}*\n${L}\n${res.texto}\n${res.lin.length ? res.lin.join('\n') : '_nada mudou_'}`
}
async function cmdEncontro({ id, args }) {
  const j = buscarJogador(id); if (!j) return '⚠️ Você ainda não tem personagem.'
  const st = ler()
  if (String(args?.[0] || '').toLowerCase() === 'teste' && ehAdmin(id)) {
    const i = Number(args?.[1]) ? Number(args[1]) - 1 : Math.floor(Math.random() * ENCONTROS.length); if (!ENCONTROS[i]) return `⚠️ Existem ${ENCONTROS.length} encontros (1 a ${ENCONTROS.length}).`
    st.pend[id] = { i, exp: Date.now() + VALIDADE_MS }; gravar(); return textoEncontro(ENCONTROS[i])
  }
  const p = st.pend[id]
  if (p && p.exp > Date.now()) return textoEncontro(ENCONTROS[p.i])
  return `🎲 *ENCONTROS*\n${L}\nDepois de uma caçada, às vezes aparece um encontro surpresa (${ENCONTROS.length} diferentes!).\nVocê escolhe com *!agir 1*, *!agir 2*... e cada escolha tem sorte e risco.\n💡 Nunca te mata: a vida mínima é 1.`
}

// ===== liga na !cacar =====
function envolver(COMANDOS) {
  const orig = COMANDOS['!cacar']; if (typeof orig !== 'function' || orig.__enc) return
  COMANDOS['!cacar'] = Object.assign(async (ctx) => {
    const j = buscarJogador(ctx.id); if (!j || (j.nivel || 1) < NIVEL_MIN) return orig(ctx)
    const xp0 = totalXp(j), o0 = j.ouro || 0
    const r = await orig(ctx)
    try {
      const ganhou = totalXp(j) > xp0 || (j.ouro || 0) > o0
      if (!ganhou) return r
      const st = ler(), agora = Date.now(), p = st.pend[ctx.id]
      if (p && p.exp > agora) return r
      if (agora - (st.ult[ctx.id]?.t || 0) < ESPERA_MS || Math.random() >= CHANCE) return r
      const pick = sortear(j); if (!pick) return r
      st.pend[ctx.id] = { i: pick.i, exp: agora + VALIDADE_MS }; st.ult[ctx.id] = { t: agora, ultimo: pick.i }; gravar()
      const extra = '\n\n' + textoEncontro(pick.e)
      if (typeof r === 'string') return r + extra
      if (r && typeof r === 'object' && typeof r.legenda === 'string') return { ...r, legenda: r.legenda + extra }
    } catch (e) { console.log('[encontros] erro:', e?.message) }
    return r
  }, { __enc: true })
}
export function hookEncontros() { return false }
export function instalarEncontros(COMANDOS) {
  envolver(COMANDOS)
  for (const ms of [1500, 10000, 60000]) setTimeout(() => { try { envolver(COMANDOS) } catch {} }, ms).unref?.()
  COMANDOS['!agir'] = cmdAgir; COMANDOS['!encontro'] = cmdEncontro; COMANDOS['!encontros'] = cmdEncontro
}
export const _t = { ENCONTROS, resolver, cmdAgir, cmdEncontro, ler, envolver }
