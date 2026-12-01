// Replay da homologação. Cada módulo é uma fase e cada regra do Swagger passa pela tela:
// o console mostra os casos da regra e, para cada caso, o que comprova o resultado
// (o teste do pytest, a requisição do Newman ou a evidência do roteiro), todos com o
// status real das rodadas publicadas. Bug encontrado aparece na hora. No fim, o veredito.

import { el, sprite, asset, imagemAnimada, movimentoReduzido } from './dom.js';
import { tocar } from './tema.js';
import { painelVeredito } from './veredito.js';
import { VEREDITOS } from './homologacao.js';
import { formatarData } from './resultado.js';

const ONOMATOPEIAS = ['POW!', 'BAM!', 'WHAM!', 'ZAP!', 'BOOM!'];
const VELOCIDADES = [1, 2, 4];
const ESTATICOS = new Set(['naruto', 'heroi-bigode']); // só existem em PNG

// Participação especial: um personagem por caso, um de cada vez, sem repetir até a lista acabar.
// No palco ficam no máximo dois: o anfitrião da fase e o convidado do caso.
const CONVIDADOS = [
  ['rato-eletrico', 'pula', false],
  ['fantasma-roxo', 'flutua', false],
  ['livro', 'flutua', true],
  ['dino', 'pula', false],
  ['olho-piramide', 'gira', false],
  ['gato-preto', 'espreita', true],
  ['caldeirao', 'borbulha', true],
  ['nyan', 'voa', true],
];

const ICONE = { aprovado: '✔', falha: '✕', ausente: '✕', ignorado: '–', 'sem-dado': '–' };
const CLASSE = { aprovado: 'checa-ok', falha: 'checa-falha', ausente: 'checa-falha', ignorado: 'checa-pulada', 'sem-dado': 'checa-pulada' };

/** Fases na ordem do conteúdo; cada fase leva as regras do módulo e os casos de cada regra. */
function agrupar(h, fases) {
  return fases
    .map((f) => {
      const regras = h.doc.regras
        .filter((r) => r.modulo === f.modulo)
        .map((r) => ({ ...r, casos: h.casos.filter((c) => c.regra === r.id) }));
      return { ...f, regras, nCasos: regras.reduce((n, r) => n + r.casos.length, 0) };
    })
    .filter((f) => f.regras.length);
}

/* ---------- HUD ao vivo ---------- */
function hudVivo(totalCasos, totalRegras, nFases) {
  const regras = el('dd', { class: 'pixel', text: `00/${totalRegras}` });
  const vida = el('span', { class: 'barra__cheio', style: '--p:0%' });
  const dano = el('span', { class: 'barra__cheio', style: '--p:0%' });
  const rotVida = el('dt', {}, `Casos ok: 0 de ${totalCasos}`);
  const rotDano = el('dt', {}, 'Casos com falha: 0');
  const bugs = el('dd', { class: 'pixel', text: '000' });
  const estrelas = Array.from({ length: nFases }, () => el('img', { class: 'sprite estrela', src: asset('estrela.png'), alt: '' }));
  const rotEstrelas = el('dt', {}, `Módulos limpos: 0 de ${nFases}`);
  const raiz = el(
    'section',
    { class: 'hud-rodada hud-rodada--vivo', 'aria-label': 'Placar ao vivo' },
    sprite('hud-punho', { classe: 'hud-rodada__punho' }),
    el(
      'dl',
      { class: 'hud-rodada__dados' },
      el('div', { class: 'hud-rodada__tempo' }, el('dt', {}, 'Regras conferidas'), regras),
      el('div', { class: 'hud-rodada__vida' }, rotVida, el('dd', {}, el('span', { class: 'barra' }, vida))),
      el('div', { class: 'hud-rodada__dano' }, rotDano, el('dd', {}, el('span', { class: 'barra barra--vermelha' }, dano))),
      el('div', { class: 'hud-rodada__dinheiro' }, el('dt', {}, 'Bugs no caminho'), bugs),
      el('div', { class: 'hud-rodada__procurado' }, rotEstrelas, el('dd', { 'aria-hidden': 'true' }, estrelas)),
    ),
  );
  return {
    raiz,
    atualizar({ regras: nr, ok, falhas, bugs: nb, fases }) {
      regras.textContent = `${String(nr).padStart(2, '0')}/${totalRegras}`;
      vida.style.setProperty('--p', `${(ok / totalCasos) * 100}%`);
      dano.style.setProperty('--p', `${(falhas / totalCasos) * 100}%`);
      rotVida.textContent = `Casos ok: ${ok} de ${totalCasos}`;
      rotDano.textContent = `Casos com falha: ${falhas}`;
      bugs.textContent = String(nb).padStart(3, '0');
      rotEstrelas.textContent = `Módulos limpos: ${fases} de ${nFases}`;
    },
    pular() {
      bugs.classList.remove('pula');
      void bugs.offsetWidth;
      bugs.classList.add('pula');
    },
    acenderEstrela(i) {
      estrelas[i]?.classList.add('estrela--acesa', 'estrela--nova');
    },
  };
}

/**
 * Monta a arena. `h` é a homologação carregada (carregarHomologacao).
 * Devolve { raiz, iniciar(), pular() }.
 */
export function criarArena({ h, projeto, aoTerminar, aoDeNovo }) {
  let velocidade = 1;
  let pausado = false;
  let pulando = false;

  const esperar = async (ms) => {
    let falta = ms;
    while (falta > 0 && !pulando) {
      await new Promise((ok) => setTimeout(ok, 40));
      if (!pausado) falta -= 40 * velocidade;
    }
  };

  /* --- peças da tela --- */
  const ok = h.estado === 'ok';
  const fases = ok ? agrupar(h, projeto.fases) : [];
  const totalCasos = ok ? h.casos.length : 1;
  const hud = hudVivo(totalCasos, ok ? h.doc.regras.length : 0, fases.length || 5);

  const fundo = el('div', { class: 'palco__fundo' });
  const cartaoFase = el('div', { class: 'palco__fase', 'aria-hidden': 'true' });
  const lugarPersonagem = el('div', { class: 'palco__personagem' });
  const fala = el('p', { class: 'palco__fala', hidden: true });
  const efeitos = el('div', { class: 'palco__efeitos', 'aria-hidden': 'true' });
  const corredores = el('div', { class: 'palco__corredores', 'aria-hidden': 'true' });
  const lugarConvidado = el('div', { class: 'palco__convidado', 'aria-hidden': 'true' });
  const palco = el('div', { class: 'palco' }, fundo, lugarPersonagem, lugarConvidado, corredores, fala, cartaoFase, efeitos);

  const consoleLista = el('ol', { class: 'console__linhas' });
  const consoleCaixa = el(
    'div',
    { class: 'console', role: 'log', 'aria-live': 'off', 'aria-label': 'Console da homologação' },
    el('p', { class: 'console__barra' }, el('span', { 'aria-hidden': 'true' }, '● ● ●'), ' homologação — regra por regra'),
    consoleLista,
  );

  const pontos = Array.from({ length: ok ? totalCasos : 0 }, () => el('span', { class: 'pista__ponto' }));
  const comedor = imagemAnimada('pacman.webp', 'pacman-parado.png', { class: 'pista__pacman' });
  const fimPista = el('span', { class: 'pista__fim' });
  const pista = el('div', { class: 'pista', 'aria-hidden': 'true' }, el('div', { class: 'pista__pontos' }, pontos), comedor, fimPista);

  const anuncio = el('p', { class: 'sr-only', 'aria-live': 'polite' });

  const botaoPausa = el('button', { type: 'button', class: 'botao botao--secundario', 'aria-pressed': 'false' }, '❚❚ PAUSAR');
  const botaoVel = el('button', { type: 'button', class: 'botao botao--secundario' }, '⏩ VELOCIDADE 1X');
  const botaoPular = el('button', { type: 'button', class: 'botao botao--vermelho' }, '⏭ PULAR PRO VEREDITO');
  const controles = el('div', { class: 'arena__controles' }, botaoPausa, botaoVel, botaoPular);

  const fim = el('div', { class: 'arena__fim', hidden: true });

  for (const peca of [hud.raiz, consoleCaixa, pista]) peca.classList.add('arena__peca', 'arena__peca--oculta');
  const revelar = (peca) => {
    if (!peca.classList.contains('arena__peca--oculta')) return;
    peca.classList.remove('arena__peca--oculta');
    if (!pulando) peca.classList.add('arena__peca--entra');
  };

  const raiz = el(
    'section',
    { class: 'arena', id: 'arena', 'aria-label': 'Replay da homologação' },
    el('div', { class: 'conteiner arena__grade' }, hud.raiz, el('div', { class: 'arena__corpo' }, palco, consoleCaixa), pista, controles, fim, anuncio),
  );

  botaoPausa.addEventListener('click', () => {
    pausado = !pausado;
    botaoPausa.setAttribute('aria-pressed', String(pausado));
    botaoPausa.textContent = pausado ? '▶ CONTINUAR' : '❚❚ PAUSAR';
    raiz.classList.toggle('arena--pausada', pausado);
  });
  botaoVel.addEventListener('click', () => {
    velocidade = VELOCIDADES[(VELOCIDADES.indexOf(velocidade) + 1) % VELOCIDADES.length];
    botaoVel.textContent = `⏩ VELOCIDADE ${velocidade}X`;
    raiz.style.setProperty('--vel', velocidade);
    tocar('cursor');
  });
  botaoPular.addEventListener('click', () => pular());
  raiz.addEventListener('click', (e) => {
    if (e.target.closest('[data-acao="de-novo"]')) aoDeNovo?.();
  });

  /* --- efeitos --- */
  const linha = (classe, ...partes) => {
    const li = el('li', { class: `console__linha console__linha--${classe}` }, ...partes);
    consoleLista.append(li);
    consoleCaixa.scrollTop = consoleCaixa.scrollHeight; // rola só o console, não a página
    return li;
  };

  // Balão de quadrinho: borda preta, fundo com retícula de jornal e o texto tremendo.
  const onomatopeia = (texto, { x = 50, y = 30, cor = 'amarela', giro = -8 } = {}) => {
    if (pulando) return;
    efeitos.querySelectorAll('.onomatopeia').forEach((o) => o.remove()); // um balão por vez
    const b = el(
      'span',
      { class: `onomatopeia onomatopeia--${cor}`, style: `left:${x}%;top:${y}%;--giro:${giro}deg` },
      el('span', { class: 'onomatopeia__corpo' }, el('span', { class: 'onomatopeia__borda' }), el('span', { class: 'onomatopeia__fundo' }), el('span', { class: 'onomatopeia__texto', text: texto })),
    );
    efeitos.append(b);
    b.addEventListener('animationend', (e) => e.target === b && b.remove());
    if (movimentoReduzido()) setTimeout(() => b.remove(), 1900);
  };

  let proximoConvidado = 0;
  const chamarConvidado = () => {
    if (pulando) return;
    const [nome, acao, animado] = CONVIDADOS[proximoConvidado++ % CONVIDADOS.length];
    const attrs = { class: `convidado convidado--${acao}`, alt: '' };
    lugarConvidado.replaceChildren(animado ? imagemAnimada(`${nome}.webp`, `${nome}-parado.png`, attrs) : el('img', { ...attrs, src: asset(`${nome}.png`) }));
  };
  const dispensarConvidado = () => {
    const c = lugarConvidado.firstElementChild;
    if (!c) return;
    c.classList.add('convidado--sai');
    setTimeout(() => c.remove(), 280);
  };

  // Mario e Sonic sempre correm juntos, cruzando o palco na troca de fase.
  const correrDupla = () => {
    if (pulando) return;
    const dupla = el(
      'span',
      { class: 'dupla' },
      imagemAnimada('corredor-vermelho.webp', 'corredor-vermelho-parado.png', { class: 'dupla__mario' }),
      imagemAnimada('corredor-azul.webp', 'corredor-azul-parado.png', { class: 'dupla__sonic' }),
    );
    corredores.replaceChildren(dupla);
    dupla.addEventListener('animationend', () => dupla.remove());
  };

  const falar = (texto) => {
    fala.hidden = false;
    fala.textContent = texto;
    fala.classList.remove('palco__fala--nova');
    void fala.offsetWidth;
    fala.classList.add('palco__fala--nova');
  };

  const trocarPersonagem = (nomes) => {
    lugarPersonagem.replaceChildren(
      ...nomes.map((n, i) =>
        ESTATICOS.has(n)
          ? el('img', { class: `personagem-fase personagem-fase--${i}`, src: asset(`${n}.png`), alt: '' })
          : imagemAnimada(`${n}.webp`, `${n}-parado.png`, { class: `personagem-fase personagem-fase--${i}` }),
      ),
    );
  };

  /* --- placar --- */
  const estado = { regras: 0, ok: 0, falhas: 0, bugs: 0, fases: 0, feitos: 0 };
  const bugsVistos = new Set();
  const andarPacman = () => {
    pontos[estado.feitos - 1]?.classList.add('pista__ponto--comido');
    comedor.style.setProperty('--progresso', estado.feitos / Math.max(1, totalCasos));
  };

  /* --- um caso --- */
  async function rodarCaso(c) {
    linha('caso', el('span', { class: 'console__id', text: c.id }), ` ${c.titulo} `, el('span', { class: `console__prioridade console__prioridade--${c.prioridade === 'Crítica' ? 'critica' : 'normal'}`, text: `[${c.prioridade}]` }));
    chamarConvidado();
    await esperar(380);

    for (const f of c.fontes) {
      const quem = f.tipo === 'evidência' ? `evidência ${h.doc.evidencias.data.split('-').reverse().slice(0, 2).join('/')}` : `${f.tipo} ${f.id}`;
      const extra = f.status === 'ausente' ? ' (não está na rodada)' : f.status === 'sem-dado' ? ' (sem rodada)' : '';
      linha(CLASSE[f.status], `    ${ICONE[f.status]} ${quem}${extra}`);
      if (f.tipo === 'evidência' && f.status === 'falha') linha('nota', `      obtido: ${f.obtido}`);
      await esperar(150);
    }

    estado.feitos += 1;
    if (c.resultado === 'passou') {
      estado.ok += 1;
      linha('passou', '  ✔ CASO OK');
      tocar('moeda');
      if (!pulando) {
        const pop = el('span', { class: 'mais-um', 'aria-hidden': 'true', text: '+1' });
        efeitos.append(pop);
        pop.addEventListener('animationend', () => pop.remove());
      }
    } else if (c.resultado === 'falhou') {
      estado.falhas += 1;
      linha('falhou', `  ✕ CASO FALHOU · esperado: ${c.esperado}`);
      if (c.bug && !bugsVistos.has(c.bug)) {
        bugsVistos.add(c.bug);
        estado.bugs += 1;
        const b = h.doc.bugs.find((x) => x.id === c.bug);
        linha('bug', `  🐞 ${b.id} · ${b.titulo} · severidade ${b.severidade} · ${b.status.toLowerCase()}`);
        hud.pular();
      }
      tocar('gameover');
      onomatopeia(c.bug ? 'BUG!' : 'ARRGH!', { x: 58, y: 18, cor: 'vermelha', giro: 6 });
      raiz.classList.add('arena--tremendo');
      setTimeout(() => raiz.classList.remove('arena--tremendo'), 450);
    } else {
      linha('pulou', '  – SEM DADO: não dá para dizer se passou');
    }
    andarPacman();
    hud.atualizar(estado);
    await esperar(c.resultado === 'falhou' ? 1300 : 330);
    dispensarConvidado();
    await esperar(200);
  }

  /* --- uma fase (módulo) --- */
  async function rodarFase(f, i) {
    fundo.style.backgroundImage = `url('${asset(f.cenario)}')`;
    fundo.classList.remove('palco__fundo--entra');
    void fundo.offsetWidth;
    fundo.classList.add('palco__fundo--entra');
    cartaoFase.replaceChildren(el('span', { class: 'palco__fase-num', text: `FASE ${i + 1}/${fases.length}` }), el('span', { class: 'palco__fase-nome', text: f.titulo }));
    cartaoFase.classList.remove('palco__fase--ativa');
    void cartaoFase.offsetWidth;
    cartaoFase.classList.add('palco__fase--ativa');
    lugarPersonagem.replaceChildren();
    lugarConvidado.replaceChildren();
    efeitos.replaceChildren();
    fala.hidden = true;
    correrDupla();
    await esperar(1300);
    trocarPersonagem(f.personagens);
    falar(f.fala);
    anuncio.textContent = `Fase ${i + 1}: ${f.titulo}. ${f.regras.length} regras, ${f.nCasos} casos.`;
    linha('fase', `── FASE ${i + 1} · ${f.titulo} · ${f.regras.length} regras · ${f.nCasos} casos ──`);
    if (i === 0) revelar(pista);
    await esperar(2200);

    const antes = estado.falhas;
    for (const r of f.regras) {
      linha('regra', `▸ ${r.id} · ${r.regra}`);
      falar(`${r.id}: ${r.regra}.`);
      await esperar(500);
      for (const c of r.casos) await rodarCaso(c);
      estado.regras += 1;
      hud.atualizar(estado);
    }

    if (estado.falhas === antes) {
      estado.fases += 1;
      hud.acenderEstrela(i);
      hud.atualizar(estado);
      tocar('vitoria');
      onomatopeia(ONOMATOPEIAS[i % ONOMATOPEIAS.length], { x: 62, y: 26, cor: ['amarela', 'azul', 'verde', 'rosa', 'amarela'][i % 5], giro: i % 2 ? 7 : -7 });
      linha('fase-ok', `★ ${f.titulo.toLowerCase()}: tudo conferido`);
    } else {
      onomatopeia('OUCH!', { x: 58, y: 22, cor: 'vermelha' });
      linha('fase-falha', `☆ ${f.titulo.toLowerCase()}: ${estado.falhas - antes} ${estado.falhas - antes === 1 ? 'caso falhou' : 'casos falharam'}, estrela perdida`);
    }
    await esperar(1500);
  }

  /* --- abertura --- */
  async function abertura() {
    fundo.style.backgroundImage = `url('${asset(projeto.abertura.cenario)}')`;
    trocarPersonagem([projeto.abertura.personagem]);
    onomatopeia('READY?', { x: 50, y: 24, cor: 'azul', giro: -6 });
    falar(projeto.abertura.fala);
    await esperar(1400);
    revelar(consoleCaixa);
    const d = h.doc;
    linha('comando', '$ abrir dados/homologacao.json');
    linha('info', `${d.regras.length} regras do Swagger · ${d.casos.length} casos · ${d.bugs.length} bugs registrados`);
    await esperar(500);
    for (const s of Object.values(h.suites)) {
      linha('comando', `$ buscar a rodada publicada do ${s.nome}`);
      if (s.estado === 'indisponivel') linha('falhou', `  ✕ ${s.motivo}`);
      else linha('info', `  ${s.totais.aprovados + s.totais.falhas + s.totais.ignorados} testes · ${formatarData(s.executadoEm)} · commit ${s.dados.commit || '?'} · ${s.totais.falhas} ${s.totais.falhas === 1 ? 'falha' : 'falhas'}`);
      await esperar(500);
    }
    linha('comando', '$ abrir as evidências do roteiro');
    linha('info', `  ${h.casos.filter((c) => c.avulso).length} casos · ${d.evidencias.data.split('-').reverse().join('/')} · ServeRest ${d.evidencias.versaoApi}`);
    anuncio.textContent = `Homologação começou: ${d.regras.length} regras, ${d.casos.length} casos, em ${fases.length} módulos.`;
    await esperar(1500);
    revelar(hud.raiz);
    onomatopeia('GO!', { x: 50, y: 26, cor: 'verde', giro: 6 });
    await esperar(1500);
  }

  /* --- final: o veredito --- */
  async function final() {
    const v = h.veredito;
    const info = VEREDITOS[v.nivel];
    const t = h.totais;
    linha(v.nivel === 'bloqueia' ? 'resumo-falha' : 'resumo', `====== ${t.casos} casos · ${t.passou} ok · ${t.falhou} com falha · ${t.bugsAbertos} bugs abertos ======`);
    linha(v.nivel === 'bloqueia' ? 'resumo-falha' : 'resumo', `====== VEREDITO: ${info.titulo} ======`);
    cartaoFase.classList.remove('palco__fase--ativa');
    lugarConvidado.replaceChildren();

    fimPista.textContent = info.curto;
    pista.classList.add('pista--fim', `pista--${info.classe}`);

    const cena = {
      libera: ['cenario-noite-estrelada.webp', 'aranha-pose', 'APROVADO!', 'verde'],
      ressalvas: ['cenario-casa-arvore.webp', 'heroi-bigode', 'COM RESSALVAS', 'amarela'],
      bloqueia: ['cenario-chuva-roxa.webp', 'gato-preto', 'BLOQUEADO!', 'vermelha'],
    }[v.nivel];
    fundo.style.backgroundImage = `url('${asset(cena[0])}')`;
    trocarPersonagem([cena[1]]);
    falar(projeto.final[v.nivel].replace('{n}', String(v.bloqueios.length || v.ressalvas.length)));
    onomatopeia(cena[2], { x: 50, y: 18, cor: cena[3], giro: -5 });
    tocar(v.nivel === 'bloqueia' ? 'gameover' : 'vitoria');
    anuncio.textContent = `Fim da homologação. Veredito: ${info.titulo}.`;

    const painel = painelVeredito(h);
    fim.replaceChildren(
      el(
        'div',
        { class: 'fim__tela' },
        imagemAnimada('cenario-one-more-time.webp', 'cenario-one-more-time-parado.webp', { class: 'fim__imagem', alt: '' }),
        el(
          'div',
          { class: 'fim__botoes' },
          el('button', { type: 'button', class: 'botao', 'data-acao': 'de-novo' }, '↻ ONE MORE TIME'),
          el('a', { class: 'botao botao--secundario', href: '#jogo' }, 'VER OS DETALHES ▼'),
        ),
      ),
      painel,
    );
    fim.hidden = false;
    controles.hidden = true;
    requestAnimationFrame(() => painel.aoMostrar?.());
    fim.scrollIntoView({ behavior: pulando ? 'auto' : 'smooth', block: 'start' });
  }

  async function iniciar() {
    if (!ok) {
      fim.replaceChildren(painelVeredito(h));
      fim.hidden = false;
      controles.hidden = true;
      aoTerminar?.(h);
      return;
    }
    hud.atualizar(estado);
    await abertura();
    for (const [i, f] of fases.entries()) await rodarFase(f, i);
    await final();
    aoTerminar?.(h);
  }

  function pular() {
    pulando = true;
    pausado = false;
    raiz.classList.add('arena--pulando');
    [hud.raiz, consoleCaixa, pista].forEach(revelar);
  }

  return { raiz, iniciar, pular };
}
