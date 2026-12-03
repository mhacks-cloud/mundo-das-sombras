import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

const executar = promisify(execFile)

export async function detectarCorte(entrada, duracao) {
  try {
    const { stderr } = await executar(
      'ffmpeg',
      [
        '-i', entrada,
        '-t', String(duracao),
        '-vf', 'cropdetect=limit=24:round=2',
        '-an',
        '-f', 'null',
        '-',
      ],
      { maxBuffer: 20 * 1024 * 1024 }
    )
    const achados = [...stderr.matchAll(/crop=(\d+):(\d+):(\d+):(\d+)/g)]
    if (achados.length === 0) return ''
    const [, largura, altura, x, y] = achados[achados.length - 1]
    if (Number(largura) < 64 || Number(altura) < 64) return ''
    return 'crop=' + largura + ':' + altura + ':' + x + ':' + y + ','
  } catch {
    return ''
  }
}
