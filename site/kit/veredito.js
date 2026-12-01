// Painel do veredito: o carimbo (pode liberar / com ressalvas / não pode),
// os critérios do plano com ✔ e ✕, o que bloqueia ou vira ressalva e de onde veio cada número.

import { el, sprite, imagemAnimada } from './dom.js';
import { VEREDITOS } from './homologacao.js';
import { formatarData, formatarIdade } from './resultado.js';
import { tocar } from './tema.js';

const PERSONAGEM = {
  libera: ['aranha-pose', true],
  ressalvas: ['heroi-bigode', false],
  bloqueia: ['gato-preto', true],
};

const figura = ([nome, animado], classe) =>
  animado ? imagemAnimada(`${nome}.webp`, `${nome}-parado.png`, { class: classe }) : sprite(nome, { classe });

function linhaSuite(s) {
  if (s.estado === 'indisponivel') return el('li', {}, el('strong', {}, s.nome), `: ${s.motivo}`);
  const t = s.totais;
  return el(
    'li',
    {},
    el('strong', {}, s.nome),
    `: ${t.aprovados} aprovados, ${t.falhas} ${t.falhas === 1 ? 'falha' : 'falhas'} · ${formatarData(s.executadoEm)} (${formatarIdade(s.idadeDias)})`,
    s.dados?.commit ? ` · commit ${s.dados.commit}` : '',
    ' · ',
    el('a', { href: s.pagina, target: '_blank', rel: 'noopener' }, 'ver a página'),
    s.dados?.execucaoUrl ? [' · ', el('a', { href: s.dados.execucaoUrl, target: '_blank', rel: 'noopener' }, 'ver no GitHub Actions')] : null,
  );
}

/** Painel completo. `aoMostrar` toca o som uma vez quando aparece. */
export function painelVeredito(h) {
  if (h.estado !== 'ok') {
    return el(
      'div',
      { class: 'veredito veredito--bloqueia' },
      el('div', { class: 'veredito__cena' }, sprite('dino', { classe: 'flutua' })),
      el(
        'div',
        { class: 'veredito__info' },
        el('p', { class: 'veredito__titulo pixel', text: 'SEM DADOS' }),
        el('p', { text: h.motivo }),
        el('p', { class: 'veredito__nota', text: 'Sem dado, não libera. A página só mostra o que foi executado de verdade.' }),
      ),
    );
  }
  const v = h.veredito;
  const info = VEREDITOS[v.nivel];
  const t = h.totais;
  const legenda = {
    libera: 'Todos os critérios do plano de teste foram cumpridos.',
    ressalvas: 'Nada grave falhou, mas há pendências pequenas. Libera, com a lista de ressalvas abaixo.',
    bloqueia: 'Pelo menos um critério de bloqueio foi atingido. Não libera até resolver.',
  }[v.nivel];

  const raiz = el(
    'div',
    { class: `veredito veredito--${info.classe}` },
    h.demo ? el('p', { class: 'veredito__prototipo', text: 'PROTÓTIPO · parte dos dados foi alterada para mostrar este estado' }) : null,
    el(
      'div',
      { class: 'veredito__cena' },
      figura(PERSONAGEM[v.nivel], 'veredito__personagem personagem personagem--pula'),
      el('p', { class: 'carimbo', 'aria-hidden': 'true' }, info.titulo),
    ),
    el(
      'div',
      { class: 'veredito__info' },
      el('p', { class: 'veredito__titulo pixel', text: info.titulo }),
      el('p', { class: 'veredito__legenda', text: legenda }),
      el(
        'dl',
        { class: 'totais totais--4' },
        [['Casos', t.casos, 'neutro'], ['Passaram', t.passou, 'aprovado'], ['Falharam', t.falhou, 'falha'], ['Bugs abertos', t.bugsAbertos, 'ignorado']].map(([r, n, c]) =>
          el('div', { class: `totais__item totais__item--${c}` }, el('dt', { text: r }), el('dd', { text: String(n) })),
        ),
      ),
      el('h3', {}, 'Critérios do plano de teste'),
      el(
        'ul',
        { class: 'criterios' },
        v.criterios.map((c) =>
          el('li', { class: c.ok ? 'criterios--ok' : 'criterios--nao' }, el('span', { 'aria-hidden': 'true' }, c.ok ? '✔ ' : '✕ '), el('span', { class: 'sr-only' }, c.ok ? 'Cumprido: ' : 'Não cumprido: '), c.texto),
        ),
      ),
      v.bloqueios.length ? [el('h3', {}, 'O que bloqueia'), el('ul', { class: 'lista-simples' }, v.bloqueios.map((b) => el('li', {}, b)))] : null,
      v.ressalvas.length ? [el('h3', {}, v.nivel === 'bloqueia' ? 'Também pendente' : 'Ressalvas'), el('ul', { class: 'lista-simples' }, v.ressalvas.map((r) => el('li', {}, r)))] : null,
      el('h3', {}, 'De onde vêm os números'),
      el(
        'ul',
        { class: 'lista-simples veredito__fontes' },
        Object.values(h.suites).map(linhaSuite),
        el(
          'li',
          {},
          el('strong', {}, 'Roteiro de evidências'),
          `: ${h.casos.filter((c) => c.avulso).length} casos em ${h.doc.evidencias.data.split('-').reverse().join('/')} · `,
          el('a', { href: h.doc.evidencias.url, target: '_blank', rel: 'noopener' }, 'ver as evidências'),
        ),
      ),
    ),
  );
  let mostrado = false;
  raiz.aoMostrar = () => {
    if (mostrado || raiz.offsetParent === null) return;
    mostrado = true;
    tocar(v.nivel === 'bloqueia' ? 'gameover' : 'vitoria');
  };
  return raiz;
}
