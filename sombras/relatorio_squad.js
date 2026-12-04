
const fmt = n => Number(n).toLocaleString('pt-BR');

const nome = n => String(n || 'Jogador')
  .replace(/[\r\n*]/g, ' ').slice(0,40);

const papel = p => ({
  tank:'🛡️', healer:'💚', dano:'⚔️'
})[p] || '👤';

export function criarMedidor(equipe) {
  const dados = new Map(equipe.map(m => [m, {
    nome:nome(m.j.nome),
    papel:m.papel,
    inicial:m.j.hp,
    dano:0,
    recebido:0,
    cura:0
  }]));

  return {
    somar(m, campo, valor) {
      const p = dados.get(m);
      if (p && Number.isFinite(valor)) {
        p[campo] += Math.max(0,valor);
      }
    },

    finalizar() {
      return equipe.map(m => ({
        ...dados.get(m),
        final:Math.max(0,m.j.hp),
        max:m.j.hpMax
      }));
    }
  };
}

export function fecharEstagio(r, monstro, chefe) {
  return {
    nome:nome(monstro),
    chefe,
    venceu:r.ok,
    turnos:r.rodadas,
    hpMonstro:r.hpMonstro,
    hpMaxMonstro:r.hpMaxMonstro,
    membros:r.medidor.finalizar()
  };
}

export function relatorioFinal(etapas) {
  if (!etapas.length) return '';

  const L = '━━━━━━━━━━━━━━';
  const total = etapas[0].membros.map(p => ({
    nome:p.nome,
    papel:p.papel,
    dano:0,
    recebido:0,
    cura:0
  }));

  let turnos = 0;
  const linhas = [
    '',
    L,
    '📊 *RELATORIO DE COMBATE*',
    L
  ];

  etapas.forEach((e,i) => {
    turnos += e.turnos;

    linhas.push(
      '',
      (e.chefe ? '👑 *CHEFE FINAL*' :
        '🚪 *ESTAGIO ' + (i+1) + '*') +
        (e.venceu ? ' ✅' : ' ❌'),
      e.nome,
      '⏱️ Turnos: ' + e.turnos,
      '👹 HP inimigo: ' +
        fmt(e.hpMonstro) + '/' +
        fmt(e.hpMaxMonstro),
      ''
    );

    e.membros.forEach((p,k) => {
      total[k].dano += p.dano;
      total[k].recebido += p.recebido;
      total[k].cura += p.cura;

      linhas.push(
        papel(p.papel) + ' *' + p.nome + '*',
        '⚔️ Dano: ' + fmt(p.dano),
        '🛡️ Recebido: ' + fmt(p.recebido),
        '❤️ HP: ' + fmt(p.inicial) + ' → ' +
          fmt(p.final) + '/' + fmt(p.max),
        '💚 Cura: ' + fmt(p.cura) +
          (p.final <= 0 ? ' | 💀 Derrotado' : ''),
        ''
      );
    });
  });

  const ranking = [...total].sort(
    (a,b) => b.dano-a.dano
  );

  const suporte = [...total].sort(
    (a,b) => b.cura-a.cura
  )[0];

  const resistente = [...total].sort(
    (a,b) => b.recebido-a.recebido
  )[0];

  linhas.push(L,'🏆 *DESEMPENHO GERAL*','');

  ranking.forEach((p,i) => {
    const medalha = ['🥇','🥈','🥉','4️⃣'][i]
      || (i+1) + 'º';

    linhas.push(
      medalha + ' *' + p.nome + '*',
      '⚔️ ' + fmt(p.dano) + ' de dano',
      '🛡️ ' + fmt(p.recebido) + ' recebido',
      '💚 ' + fmt(p.cura) + ' curado',
      ''
    );
  });

  linhas.push(
    L,
    '⭐ MVP de dano: ' +
      (ranking[0].dano > 0 ? ranking[0].nome : '—'),
    '💚 Maior cura: ' +
      (suporte.cura > 0
        ? suporte.nome + ' (' + fmt(suporte.cura) + ')'
        : 'Nenhuma'),
    '🛡️ Maior dano recebido: ' +
      resistente.nome + ' (' +
      fmt(resistente.recebido) + ')',
    '⚔️ Dano total: ' +
      fmt(total.reduce((s,p)=>s+p.dano,0)),
    '💚 Cura total: ' +
      fmt(total.reduce((s,p)=>s+p.cura,0)),
    '⏱️ Total de turnos: ' + turnos,
    L
  );

  return linhas.join('\n');
}
