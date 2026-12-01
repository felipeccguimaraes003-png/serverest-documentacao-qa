// Junta tudo o que a homologação precisa e calcula o veredito.
// - dados/homologacao.json: regras, casos, bugs e as evidências do roteiro (gerado das planilhas)
// - as rodadas publicadas do pytest e do Newman (buscadas ao vivo nas páginas dos dois projetos)
// Regra de ouro: sem dado, não libera. Rodada que não chegou nunca vira "passou".

import { classificar, DIAS_PARA_ANTIGO } from './resultado.js';

export const PRIORIDADES = ['Crítica', 'Alta', 'Média', 'Baixa'];
const GRAVES = new Set(['Crítica', 'Alta']);

// Modo protótipo (?demo=...): parte dos dados reais e muda só o necessário, sempre avisando na tela.
export const DEMOS = {
  libera: 'Tudo verde e nenhum bug aberto',
  bloqueia: 'Um caso crítico quebrou no pytest',
  'sem-rodada': 'O Newman não publicou a rodada',
};

export function lerDemo() {
  const demo = new URLSearchParams(location.search).get('demo');
  return demo && demo in DEMOS ? demo : null;
}

async function buscarJson(url) {
  try {
    const r = await fetch(url, { cache: 'no-store' });
    if (!r.ok) return { erro: `HTTP ${r.status}` };
    return { json: await r.json() };
  } catch {
    return { erro: 'não respondeu' };
  }
}

/** Uma suíte automática: o resultado classificado e um mapa id -> status. */
async function carregarSuite(prefixo, info) {
  const { json, erro } = await buscarJson(info.resultado);
  if (erro) return { prefixo, ...info, estado: 'indisponivel', motivo: `A rodada publicada do ${info.nome} ${erro === 'não respondeu' ? 'não respondeu' : `não pôde ser lida (${erro})`}.` };
  if (json.execucaoUrl) json.execucaoUrl = new URL(json.execucaoUrl, info.resultado).href;
  const r = classificar(json);
  if (r.estado === 'indisponivel') return { prefixo, ...info, ...r };
  return { prefixo, ...info, ...r, status: new Map(json.testes.map((t) => [t.id, t.status])) };
}

function aplicarDemo(demo, doc, suites) {
  if (demo === 'bloqueia') {
    const sr = suites.SR;
    if (sr.status) {
      sr.status.set('SR-CART-002', 'falha');
      sr.totais = { ...sr.totais, aprovados: sr.totais.aprovados - 1, falhas: sr.totais.falhas + 1 };
      sr.estado = 'falha';
    }
  } else if (demo === 'sem-rodada') {
    suites.PN = { ...suites.PN, estado: 'indisponivel', motivo: 'Exemplo: o CI do Newman não publicou a rodada.', status: undefined };
  } else if (demo === 'libera') {
    for (const c of doc.casos) if (c.avulso) c.avulso = { ...c.avulso, resultado: 'Passou', obtido: 'Exemplo: corrigido e conferido de novo.' };
    for (const b of doc.bugs) if (b.status === 'Aberto') b.status = 'Fechado: corrigido';
  }
}

/** Resultado de cada caso, com as fontes que o comprovam. */
function avaliarCaso(c, suites) {
  const fontes = [];
  for (const id of c.automacao) {
    const prefixo = id.split('-')[0];
    const s = suites[prefixo];
    const status = s?.status ? s.status.get(id) || 'ausente' : 'sem-dado';
    fontes.push({ tipo: s?.nome || prefixo, id, status });
  }
  if (c.avulso) {
    fontes.push({ tipo: 'evidência', id: c.id, status: c.avulso.resultado === 'Passou' ? 'aprovado' : 'falha', obtido: c.avulso.obtido });
  }
  let resultado = 'passou';
  if (fontes.some((f) => f.status === 'falha' || f.status === 'ausente')) resultado = 'falhou';
  else if (fontes.some((f) => f.status === 'sem-dado' || f.status === 'ignorado')) resultado = 'sem-dado';
  return { ...c, fontes, resultado };
}

/** Veredito pelos critérios de saída do plano de teste (seção 7). */
export function calcularVeredito({ casos, bugs, suites }) {
  const bloqueios = [];
  const ressalvas = [];
  const criterios = [];

  for (const s of Object.values(suites)) {
    if (s.estado === 'indisponivel') bloqueios.push(`Sem rodada do ${s.nome}: ${s.motivo} Sem dado, não libera.`);
    else if (s.antigo) bloqueios.push(`A rodada do ${s.nome} tem mais de ${DIAS_PARA_ANTIGO} dias.`);
  }
  const suitesOk = Object.values(suites).every((s) => s.estado !== 'indisponivel' && !s.antigo);
  criterios.push({ ok: suitesOk, texto: `Rodadas do pytest e do Newman publicadas, com até ${DIAS_PARA_ANTIGO} dias` });

  const gravesFalhando = casos.filter((c) => c.resultado === 'falhou' && GRAVES.has(c.prioridade));
  for (const c of gravesFalhando) bloqueios.push(`${c.id} (${c.prioridade}) falhou: ${c.titulo}.`);
  criterios.push({ ok: gravesFalhando.length === 0, texto: 'Nenhum caso Crítico ou Alto falhando' });

  const abertos = bugs.filter((b) => b.status === 'Aberto');
  const bugsGraves = abertos.filter((b) => GRAVES.has(b.severidade));
  for (const b of bugsGraves) bloqueios.push(`${b.id} aberto com severidade ${b.severidade}: ${b.titulo}.`);
  criterios.push({ ok: bugsGraves.length === 0, texto: 'Nenhum bug aberto de severidade Crítica ou Alta' });

  for (const c of casos.filter((c) => c.resultado === 'falhou' && !GRAVES.has(c.prioridade))) {
    ressalvas.push(`${c.id} (${c.prioridade}) falhou: ${c.titulo}${c.bug ? ` → ${c.bug}` : ''}.`);
  }
  for (const b of abertos.filter((b) => !GRAVES.has(b.severidade))) {
    if (!ressalvas.some((r) => r.includes(b.id))) ressalvas.push(`${b.id} aberto (severidade ${b.severidade}): ${b.titulo}.`);
  }
  criterios.push({ ok: ressalvas.length === 0, texto: 'Nenhuma falha ou bug aberto, de qualquer tamanho' });

  const nivel = bloqueios.length ? 'bloqueia' : ressalvas.length ? 'ressalvas' : 'libera';
  return { nivel, bloqueios, ressalvas, criterios };
}

export const VEREDITOS = {
  libera: { titulo: 'PODE LIBERAR', curto: 'PODE LIBERAR!', classe: 'libera' },
  ressalvas: { titulo: 'PODE LIBERAR COM RESSALVAS', curto: 'LIBERA COM RESSALVAS', classe: 'ressalvas' },
  bloqueia: { titulo: 'NÃO PODE LIBERAR', curto: 'NÃO PODE LIBERAR', classe: 'bloqueia' },
};

/** Carrega tudo. Nunca lança erro: se o documento base não chegar, devolve estado indisponível. */
export async function carregarHomologacao(projeto, demo = null) {
  const { json: doc, erro } = await buscarJson(projeto.dadosUrl);
  if (erro) return { estado: 'indisponivel', motivo: `Os dados da homologação não puderam ser lidos (${erro}).` };

  const entradas = await Promise.all(Object.entries(doc.suites).map(async ([p, info]) => [p, await carregarSuite(p, info)]));
  const suites = Object.fromEntries(entradas);
  if (demo) aplicarDemo(demo, doc, suites);

  const casos = doc.casos.map((c) => avaliarCaso(c, suites));
  const regraDe = Object.fromEntries(doc.regras.map((r) => [r.id, r]));
  const veredito = calcularVeredito({ casos, bugs: doc.bugs, suites });
  const conta = (f) => casos.filter(f).length;
  return {
    estado: 'ok',
    demo,
    doc,
    suites,
    casos,
    regraDe,
    veredito,
    totais: {
      casos: casos.length,
      passou: conta((c) => c.resultado === 'passou'),
      falhou: conta((c) => c.resultado === 'falhou'),
      semDado: conta((c) => c.resultado === 'sem-dado'),
      regras: doc.regras.length,
      bugsAbertos: doc.bugs.filter((b) => b.status === 'Aberto').length,
    },
  };
}
