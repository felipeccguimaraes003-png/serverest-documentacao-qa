// Todo o texto deste projeto num lugar só, escrito em primeira pessoa.
// Sobre mim, só o geral: nome, áreas de interesse e links. Nada de cargo ou currículo.

const USUARIO = 'felipeccguimaraes003-png';
const REPO = 'serverest-documentacao-qa';

export const PERFIL = {
  nome: 'Felipe Guimarães',
  palavras: ['Python', 'pytest', 'APIs REST', 'Postman', 'SQL', 'Automação de testes'],
  links: {
    github: `https://github.com/${USUARIO}`,
    linkedin: 'https://www.linkedin.com/in/felipecguimar%C3%A3es/',
  },
};

export const PROJETO = {
  id: 'documentacao',
  titulo: 'Documentação de QA da ServeRest: plano, casos, matriz e bugs',
  apelido: 'Pode liberar?',
  etiqueta: 'DOCUMENTAÇÃO DE QA',
  publicado: true,
  repoUrl: `https://github.com/${USUARIO}/${REPO}`,
  dadosUrl: new URL('../dados/homologacao.json', import.meta.url).href,
  fundoTitulo: ['cenario-escalada.webp', 'cenario-escalada-parado.webp'],
  personagemTitulo: 'kakashi',

  // Tela inicial
  pitch: [
    'O plano de teste, os 44 casos, a matriz de rastreabilidade e os bugs da ServeRest, com evidência de cada um. A parte do QA que decide se a versão sai.',
    'Aperta o START: eu busco agora as últimas rodadas do pytest e do Newman, confiro regra por regra e no final digo se pode liberar.',
  ],

  abertura: {
    cenario: 'cenario-quarto-console.webp',
    personagem: 'kakashi',
    fala: 'Homologação é isso: pegar cada regra que a documentação promete e conferir se alguém provou que ela funciona. Teste sem regra é palpite; regra sem teste é fé. Bora?',
  },
  fases: [
    {
      modulo: 'Login',
      titulo: 'LOGIN',
      personagens: ['kakashi'],
      cenario: 'cenario-madrugada-3am.webp',
      fala: 'Primeiro a porta: quem entra com token, quem é barrado e se um token de quem já foi excluído ainda abre alguma coisa.',
    },
    {
      modulo: 'Usuários',
      titulo: 'USUÁRIOS',
      personagens: ['naruto'],
      cenario: 'cenario-quarto-mtv.webp',
      fala: 'Cadastro é onde nasce a bagunça: e-mail repetido, nome em branco, PUT que cria em vez de alterar.',
    },
    {
      modulo: 'Produtos',
      titulo: 'PRODUTOS',
      personagens: ['bmo'],
      cenario: 'cenario-casa-arvore.webp',
      fala: 'A prateleira: só admin mexe, nome não repete, preço e quantidade têm que fazer sentido.',
    },
    {
      modulo: 'Carrinho e estoque',
      titulo: 'CARRINHO E ESTOQUE',
      personagens: ['jake'],
      cenario: 'cenario-campo-musica.webp',
      fala: 'O protagonista. O estoque tem que fechar: baixa na compra, volta no cancelamento e ninguém leva o último item duas vezes.',
    },
    {
      modulo: 'Contrato e documentação',
      titulo: 'CONTRATO E DOCS',
      personagens: ['link'],
      cenario: 'cenario-quarto-aranha.webp',
      fala: 'Por último, o que a API promete por escrito: o formato das respostas e o texto do Swagger nos três idiomas.',
    },
  ],
  final: {
    libera: 'Pode liberar! Todas as regras conferidas, todas as rodadas verdes e nenhum bug aberto. É raro, aproveita.',
    ressalvas: 'Pode liberar, com ressalvas. Nada crítico quebrou, mas sobraram {n} pendências. Elas vão escritas junto da liberação, com a prioridade de cada uma.',
    bloqueia: 'Não pode liberar. {n} motivo(s) de bloqueio pelo plano de teste. Sem isso resolvido, a versão não sai.',
  },

  // Abas (liberadas depois do replay)
  documentos: [
    ['Plano de teste', 'Escopo, fluxo da compra, estratégia, critérios de saída e riscos.', 'docs/plano-de-teste.md', 'luva-apontando'],
    ['Casos de teste', '44 casos com prioridade, passos, esperado e onde cada um roda.', 'docs/casos-de-teste.md', 'disquete'],
    ['Matriz de rastreabilidade', 'Regra × casos × pytest × Newman × evidência × bugs.', 'docs/matriz-de-rastreabilidade.md', 'controle'],
    ['Bug reports', 'Passos, esperado × obtido, severidade, prioridade e curl.', 'docs/bugs', 'game-over'],
    ['Sessão exploratória', 'Missão, o que foi tentado, achados e uma pergunta para o PO.', 'docs/sessao-exploratoria.md', 'olho-piramide'],
    ['Relatório de execução', 'O ciclo de 30/11/2026: números, bugs, ressalvas e o veredito.', 'docs/relatorio-de-execucao.md', 'estrela'],
    ['Evidências', 'Requisição, resposta e curl de cada caso executado fora das suítes.', 'evidencias/2026-11-30/avulsos.md', 'luva-pegando'],
    ['Modelo de bug report', 'O formulário de Issue do GitHub para abrir um bug do jeito certo.', '.github/ISSUE_TEMPLATE/bug-report.yml', 'mais-1up'],
  ],
  porque: [
    'Código de teste mostra como se testa. Este projeto mostra o quê e por quê: de onde vem cada caso, o que ficou de fora de propósito e qual é a regra para liberar.',
    'Toda regra que o Swagger da ServeRest promete virou uma linha da matriz, e toda linha tem pelo menos um caso que roda de verdade, no pytest, no Newman ou num roteiro que guarda a evidência.',
    'E bug report do jeito que ajuda quem vai corrigir: passos que reproduzem, esperado contra obtido e o curl pronto. Se não dá para reproduzir, ainda não é bug.',
  ],
  competencias: ['Plano de teste', 'Casos de teste', 'Matriz de rastreabilidade', 'Bug report', 'Teste exploratório', 'Critério de homologação', 'Python', 'GitHub Actions'],
  fluxo: [
    'Li o Swagger da ServeRest e transformei cada promessa numa regra (RN-01 a RN-19).',
    'Para cada regra, os casos foram escritos numa planilha (dados/casos.csv), com prioridade e onde cada um roda.',
    'Os casos automatizados apontam para os testes do pytest e as requisições do Newman. Os outros rodam no roteiro de evidências, que guarda requisição, resposta e curl.',
    'Um script gera os casos e a matriz em Markdown e os dados desta página. O CI falha se algum teste publicado não estiver ligado a um caso.',
    'Esta página busca as rodadas mais recentes do pytest e do Newman e aplica os critérios de saída do plano para dar o veredito.',
  ],
  ferramentas: [
    ['Swagger', 'A fonte das regras. Se está escrito lá, vira caso. O contrato.'],
    ['Planilhas CSV', 'Regras, casos e bugs, abríveis no Excel. A fonte de verdade.'],
    ['Markdown', 'Plano, casos, matriz, bugs e relatório, legíveis no próprio GitHub. O arquivo.'],
    ['Roteiro de evidências', 'Python que executa os casos avulsos e guarda a prova. O fotógrafo.'],
    ['pytest e Newman', 'Os projetos irmãos que executam 34 dos 44 casos. Os braços.'],
    ['GitHub Issues', 'Modelo de bug report pronto para abrir defeito. O balcão.'],
    ['GitHub Actions', 'Confere a rastreabilidade e publica esta página. O fiscal.'],
  ],
  decisoes: [
    'Severidade e prioridade separadas: o BUG-002 tem severidade Média (ninguém perde dinheiro) e prioridade Alta (fura uma regra escrita).',
    'Fechei o BUG-004 como "por projeto" em vez de apagar: numa loja real ele seria bloqueador, e o registro fica para ninguém copiar o desenho.',
    'Comportamento que o Swagger não define não vira bug: o ajuste de estoque com carrinho aberto virou pergunta para o PO.',
    'Sem dado, não libera. Se o pytest ou o Newman não publicarem a rodada, o veredito é NÃO PODE LIBERAR, nunca um verde por falta de informação.',
  ],
  limites: [
    'Não testo carga, desempenho nem o front-end de exemplo da ServeRest.',
    'A expiração do token (10 minutos) ficou como risco aceito: esperar 10 minutos numa suíte de segundos não compensa.',
    'As evidências avulsas são de 30/11/2026. Para atualizar, é só rodar o roteiro de novo com a ServeRest no ar.',
  ],
  reproduzir: {
    intro: 'Os documentos se leem no próprio GitHub. Para conferir a rastreabilidade ou coletar evidências novas, é Python e Docker.',
    requisitos: ['Python 3.10+', 'Git', 'Docker Desktop (só para coletar evidências)'],
    comandos: [
      ['1. Baixar o projeto', `git clone https://github.com/${USUARIO}/${REPO}.git; cd ${REPO}`],
      ['2. Conferir casos, matriz e rastreabilidade', 'python tools/gerar_documentos.py --conferir --rodadas'],
      ['3. Subir a ServeRest', 'docker run -d --name serverest -p 3000:3000 paulogoncalvesbh/serverest:3.5.0'],
      ['4. Coletar evidências novas e gerar os documentos', 'python evidencias/coletar.py; python tools/gerar_documentos.py'],
    ],
  },
};
