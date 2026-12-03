# Pode liberar? · Documentação de QA da ServeRest

**▶ Página do projeto: https://felipeccguimaraes003-png.github.io/serverest-documentacao-qa/**

Plano de teste, casos, matriz de rastreabilidade, bug reports com evidência, sessão exploratória e relatório de execução da loja de estudos [ServeRest](https://serverest.dev). É a parte do trabalho de QA que vem antes e depois do código: o que testar, por quê, e se dá para liberar.

Os dois projetos irmãos executam os casos:

- [O saldo fecha?](https://github.com/felipeccguimaraes003-png/serverest-testes-api-pytest): 30 testes em pytest
- [Passa no caixa?](https://github.com/felipeccguimaraes003-png/serverest-postman-newman): a jornada de compra no Postman, rodada pelo Newman

A página deste projeto busca as rodadas mais recentes dos dois, junta com os casos executados aqui e calcula o veredito: **pode liberar, pode liberar com ressalvas ou não pode liberar**.

## Os documentos

| Documento | O que tem |
|---|---|
| [Plano de teste](docs/plano-de-teste.md) | Escopo, fluxo da compra, estratégia, ambiente, critérios de saída e riscos |
| [Casos de teste](docs/casos-de-teste.md) | 44 casos para 19 regras, com prioridade, passos, esperado e onde cada um roda |
| [Matriz de rastreabilidade](docs/matriz-de-rastreabilidade.md) | Regra × casos × pytest × Newman × evidência × bugs |
| [Bug reports](docs/bugs/) | 4 bugs: 3 abertos e 1 fechado "por projeto", cada um com passos, esperado × obtido e curl |
| [Sessão exploratória](docs/sessao-exploratoria.md) | Missão, o que foi tentado, achados e uma pergunta para o PO |
| [Relatório de execução](docs/relatorio-de-execucao.md) | O ciclo de 30/11/2026: números, bugs, ressalvas e o veredito |
| [Evidências](evidencias/2026-11-30/avulsos.md) | Requisição, resposta e curl de cada caso executado fora das suítes |

## O que aconteceu em 30/11/2026

| | |
|---|---|
| Casos | 44 (41 passaram, 3 falharam) |
| Regras cobertas | 19 de 19 |
| Testes automáticos ligados a casos | 56 de 56 (30 pytest + 26 Newman) |
| Bugs | 3 abertos (1 média, 2 baixas) e 1 fechado por projeto. Registrados só neste repositório: não foram enviados como Issue ao projeto da ServeRest |
| Veredito | 🟡 Pode liberar com ressalvas |

## Por que a planilha manda

Os casos, as regras e os bugs ficam em `dados/*.csv`, que dá para abrir no Excel. O resto sai deles:

```
dados/*.csv + evidencias/  ──►  tools/gerar_documentos.py  ──►  docs/casos-de-teste.md
                                                               docs/matriz-de-rastreabilidade.md
                                                               site/dados/homologacao.json
```

O CI roda o gerador em modo de conferência. Ele fica vermelho se:

- alguém mexeu na planilha e não gerou os documentos;
- um caso aponta para uma regra ou um bug que não existe;
- o pytest ou o Newman publicaram um teste que não está ligado a nenhum caso (ou um caso aponta para um teste que sumiu).

Ou seja: a matriz de rastreabilidade não envelhece sozinha.

## Rodar na sua máquina

Precisa de Python 3.10+ e, para coletar evidências, Docker Desktop aberto.

```powershell
git clone https://github.com/felipeccguimaraes003-png/serverest-documentacao-qa.git
cd serverest-documentacao-qa
python tools/gerar_documentos.py --conferir --rodadas
```

Para coletar evidências novas (cria uma pasta com a data do dia em `evidencias/`):

```powershell
docker run -d --name serverest -p 3000:3000 paulogoncalvesbh/serverest:3.5.0
python evidencias/coletar.py
python tools/gerar_documentos.py
```

Para ver a página:

```powershell
python -m http.server 8000 --directory site
```

## Estrutura

```
dados/              regras.csv, casos.csv, bugs.csv (a fonte de tudo)
docs/               plano, casos, matriz, sessão exploratória, relatório e bugs/
evidencias/         coletar.py e uma pasta por data com as evidências
tools/              gerar_documentos.py
site/               a página (HTML, CSS e JS puros, sem build)
.github/            modelo de Issue para bug e o CI
```

## Por que este projeto

Eu já escrevo caso de teste, abro bug com evidência e participo de homologação no trabalho, com XML, log e SQL. Aqui é o mesmo jeito de trabalhar, com requisição, resposta e curl, num sistema que qualquer pessoa pode subir e conferir.

## Como este projeto foi feito

A ideia, o escopo e as decisões são meus: o problema a resolver, o que entra e o que fica de fora, o visual e os critérios de qualidade. O código, os testes e a documentação foram escritos com o Claude, uma IA da Anthropic, a partir das minhas instruções; por isso os commits trazem "Co-Authored-By: Claude". Revisei todo o código e os documentos antes de publicar, pedi correções e apontei defeitos.
