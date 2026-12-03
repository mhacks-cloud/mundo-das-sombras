// !resetar Nome  /  !resetar Nome confirmar  (só admin)
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { ehAdmin } from './admin.js'
import { todosJogadores, salvar, removerJogador } from './banco.js'

const RAIZ = fileURLToPath(new URL('../', import.meta.url))

export async function cmdResetar({ id, args }) {
  if (!ehAdmin(id)) return '⛔ Só administradores podem usar isso.'
  const a = [...(args || [])]
  const confirmou = a.length > 1 && a[a.length - 1].toLowerCase() === 'confirmar'
  if (confirmou) a.pop()
  const nome = a.join(' ').trim()
  if (!nome) return 'Use: *!resetar Nome*\nEx: !resetar Kael\nO nome é o do personagem.'
  const j = todosJogadores().find((x) => x.nome.toLowerCase() === nome.toLowerCase())
  if (!j) return '⚠️ Jogador não encontrado. Use o nome exato do personagem.'
  if (!confirmou) {
    return (
      `⚠️ *ATENÇÃO!* Você vai apagar a ficha inteira de *${j.nome}*:\n` +
      `Nível ${j.nivel} | Classe ${j.classe || '-'} | Ouro ${j.ouro}\n` +
      `Tudo some: nível, ouro, itens, equipamentos e classe.\n\n` +
      `Para confirmar: *!resetar ${j.nome} confirmar*`
    )
  }
  try {
    await salvar()
    const pasta = path.join(RAIZ, 'dados', 'backup')
    fs.mkdirSync(pasta, { recursive: true })
    const data = new Date(Date.now() - 3 * 3600 * 1000).toISOString().slice(0, 19).replace('T', '_').replace(/:/g, '-')
    const arq = `antes_reset_${data}.json`
    fs.copyFileSync(path.join(RAIZ, 'dados', 'sombras.json'), path.join(pasta, arq))
    const ok = removerJogador(j.id)
    if (!ok) return '⚠️ Não consegui apagar essa ficha.'
    await salvar()
    return `🧹 A ficha de *${j.nome}* foi apagada.\nEle pode criar o personagem de novo com *!criar SeuNome*.`
  } catch (e) {
    console.log('[resetar] erro', e)
    return '⚠️ Deu erro ao resetar. Veja o erro no Termux.'
  }
}
