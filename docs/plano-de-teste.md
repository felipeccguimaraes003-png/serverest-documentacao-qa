# Plano de teste · ServeRest

| | |
|---|---|
| Sistema | [ServeRest](https://serverest.dev) 3.5.0, a loja de estudos com usuários, produtos e carrinhos |
| Versão do plano | 1.0 · 30/11/2026 |
| Autor | Felipe Guimarães |
| Documentos ligados | [Casos de teste](casos-de-teste.md) · [Matriz de rastreabilidade](matriz-de-rastreabilidade.md) · [Sessão exploratória](sessao-exploratoria.md) · [Relatório de execução](relatorio-de-execucao.md) · [Bugs](bugs/) |

## 1. Objetivo

Responder uma pergunta antes de liberar: **a loja vende sem perder estoque e sem deixar ninguém entrar onde não deve?**

Na prática, o plano define o que eu testo, como, onde roda e qual é a regra para dizer "pode liberar" ou "não pode liberar". As regras vêm do Swagger da própria API: cada frase que promete um comportamento virou uma regra (RN-01 a RN-19) e cada regra tem pelo menos um caso de teste.

## 2. Escopo

| Módulo | Rotas | Regras |
|---|---|---|
| Login | `POST /login` e o token nas rotas protegidas | RN-01 a RN-03 |
| Usuários | `GET`, `POST`, `PUT`, `DELETE /usuarios` | RN-04 a RN-07 |
| Produtos | `GET`, `POST`, `PUT`, `DELETE /produtos` | RN-08 a RN-12 |
| Carrinho e estoque | `POST /carrinhos`, concluir e cancelar compra | RN-13 a RN-17 |
| Contrato e documentação | formato das respostas e textos do Swagger | RN-18 e RN-19 |

### Fora do escopo (e por quê)

- **Carga e desempenho.** A ServeRest roda num container local. Cada requisição do Newman tem um alarme de 1 s, mas isso não é teste de desempenho.
- **Front-end.** A ServeRest tem um front de exemplo; aqui o alvo é a API.
- **Segurança a fundo.** Não faço pentest. O que aparecer de segurança no caminho vira registro, como o [BUG-004](bugs/BUG-004-promover-admin-sem-token.md).
- **Expiração do token (10 minutos).** Esperar 10 minutos numa suíte que roda em segundos não compensa; fica como risco aceito.

## 3. O fluxo que mais importa

O estoque é o protagonista. Todo caminho de compra mexe nele, e é onde um erro vira prejuízo de verdade.

```mermaid
flowchart LR
    A[Cadastro do cliente] --> B[Login]
    B --> C{Monta o carrinho}
    C -- "item repetido, inexistente<br>ou acima do estoque" --> X[400: carrinho recusado<br>estoque não muda]
    C -- ok --> D[Carrinho criado<br>estoque baixa N]
    D --> E{Decide}
    E -- concluir --> F[Carrinho excluído<br>baixa fica]
    E -- cancelar --> G[Carrinho excluído<br>estoque volta N]
```

As perguntas que eu faço em cada ponto: o estoque baixou exatamente N? Voltou inteiro? Dois clientes ao mesmo tempo conseguem levar o último item? Alguém mexeu no estoque com o carrinho aberto?

## 4. Estratégia

Cada caso roda no lugar que faz mais sentido para ele. Nenhum caso existe "só no papel": ou está automatizado, ou está no roteiro de evidências, que executa e guarda a prova.

| Onde roda | O que cobre | Quando roda | Projeto |
|---|---|---|---|
| **pytest** (30 testes) | Regras isoladas, permissões e contrato com JSON Schema | A cada push e a cada 3 dias, no GitHub Actions | [serverest-testes-api-pytest](https://github.com/felipeccguimaraes003-png/serverest-testes-api-pytest) |
| **Postman + Newman** (26 requisições, 75 checagens) | A jornada de compra inteira, em ordem, passando token, ID e estoque de uma requisição para a outra | A cada push e a cada 3 dias, no GitHub Actions | [serverest-postman-newman](https://github.com/felipeccguimaraes003-png/serverest-postman-newman) |
| **Roteiro de evidências** (10 casos) | Casos que nasceram da exploração ou que não valem uma suíte inteira: concorrência, documentação, validações de borda | Antes de cada relatório | Este repositório, `evidencias/coletar.py` |
| **Sessão exploratória** | O que nenhum roteiro pensou | Uma por ciclo, com missão definida | Este repositório, [sessão exploratória](sessao-exploratoria.md) |

### Prioridade dos casos

| Prioridade | Quando uso | Exemplos |
|---|---|---|
| Crítica | Quebrou, a loja perde dinheiro, estoque ou controle de acesso | Baixa e devolução de estoque, cliente cadastrando produto |
| Alta | Quebrou, uma regra escrita é desrespeitada | E-mail duplicado, segundo carrinho, excluir produto em carrinho |
| Média | Validação de dado ou contrato | Preço negativo, formato da resposta |
| Baixa | Incômodo pequeno ou texto | Nome com espaços, descrição do Swagger |

## 5. Ambiente

| Item | Valor |
|---|---|
| API | Imagem Docker `paulogoncalvesbh/serverest:latest` (3.5.0 em 30/11/2026), em `http://localhost:3000` |
| Dados | Banco em memória da própria imagem. Cada execução cria a sua massa com um sufixo de horário e apaga tudo no final |
| CI | GitHub Actions com a ServeRest como serviço do job |
| Ferramentas | Python 3.12 + pytest, Newman 6, Python para o roteiro de evidências e para gerar os documentos |

## 6. Critérios de entrada

- A ServeRest responde em `GET /produtos` antes do primeiro teste. Se não responder, a rodada para e aparece "API indisponível", nunca um resultado verde.
- A massa de teste é criada pelo próprio teste, nunca reaproveitada de outra rodada.

## 7. Critérios de saída: pode liberar?

O veredito é calculado do mesmo jeito aqui e na [página do projeto](https://felipeccguimaraes003-png.github.io/serverest-documentacao-qa/), com os resultados mais recentes.

| Veredito | Condição |
|---|---|
| **PODE LIBERAR** | As duas rodadas automáticas estão publicadas, têm no máximo 7 dias e passaram inteiras; nenhum caso falhou; nenhum bug aberto |
| **PODE LIBERAR COM RESSALVAS** | Rodadas automáticas verdes e recentes; nenhum caso Crítico ou Alto falhando; nenhum bug aberto de severidade Crítica ou Alta. As falhas e bugs que sobram viram a lista de ressalvas |
| **NÃO PODE LIBERAR** | Qualquer caso Crítico ou Alto falhando, bug aberto de severidade Crítica ou Alta, ou uma rodada automática indisponível ou com mais de 7 dias. Sem dado, não libera |

## 8. Riscos

| ID | Risco | Probabilidade | Impacto | O que eu faço |
|---|---|---|---|---|
| R-01 | Estoque fica errado depois de cancelar, concluir ou de compras simultâneas | Baixa | Alto | Casos Críticos de baixa e devolução nas duas suítes; CT-034 dispara 20 compras ao mesmo tempo pelo último item |
| R-02 | Cadastro duplicado: o PUT com ID inexistente cria registro novo, e o e-mail aceita variação de maiúsculas | Média | Médio | CT-014 e CT-025 documentam o PUT; o [BUG-002](bugs/BUG-002-email-maiusculas-duplica-cadastro.md) registra o e-mail |
| R-03 | Teste deixa lixo no banco e a próxima rodada tropeça nele | Média | Médio | Toda massa tem sufixo de horário e cada suíte apaga o que criou; a faxina do Newman também é teste (PN-FIM) |
| R-04 | Rotas de usuário sem autenticação: qualquer um edita ou exclui usuário, inclusive vira admin | Alta | Crítico numa loja real | Fora do controle do time (é o desenho da API de estudo). Registrado no [BUG-004](bugs/BUG-004-promover-admin-sem-token.md), fechado como "por projeto" |
| R-05 | Ajuste de estoque feito pelo admin com carrinho aberto: o cancelamento devolve em cima do valor novo (7 → 10 → 13) | Média | Médio | Pergunta aberta para o PO na [sessão exploratória](sessao-exploratoria.md#pergunta-para-o-po). Não é bug enquanto a regra não for definida |
| R-06 | Documentação diz uma coisa e a API faz outra | Média | Baixo | RN-19 e o [BUG-001](bugs/BUG-001-swagger-put-produtos.md) |

## 9. Entregáveis

| Documento | Onde |
|---|---|
| Casos de teste (44) | [casos-de-teste.md](casos-de-teste.md), gerado de `dados/casos.csv` |
| Matriz de rastreabilidade | [matriz-de-rastreabilidade.md](matriz-de-rastreabilidade.md), gerada das planilhas |
| Bug reports | [docs/bugs/](bugs/), com o modelo de Issue em `.github/ISSUE_TEMPLATE` |
| Evidências | [evidencias/](../evidencias/), com requisição, resposta e curl de cada passo |
| Sessão exploratória | [sessao-exploratoria.md](sessao-exploratoria.md) |
| Relatório de execução | [relatorio-de-execucao.md](relatorio-de-execucao.md) |
