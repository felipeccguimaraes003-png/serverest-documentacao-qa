# Relatório de execução · ciclo de 30/11/2026

| | |
|---|---|
| Sistema | ServeRest 3.5.0 (imagem Docker `paulogoncalvesbh/serverest:latest`) |
| Ciclo | 30/11/2026 |
| Responsável | Felipe Guimarães |
| Plano | [plano-de-teste.md](plano-de-teste.md) |

## Veredito

> ## 🟡 PODE LIBERAR COM RESSALVAS
>
> Nenhum caso Crítico ou Alto falhou e as duas suítes automáticas passaram inteiras. Ficam três bugs abertos, nenhum de severidade Crítica ou Alta. O mais importante é o e-mail duplicado ([BUG-002](bugs/BUG-002-email-maiusculas-duplica-cadastro.md)): severidade Média, mas prioridade Alta, porque fura uma regra escrita no Swagger. A recomendação é corrigi-lo antes da próxima versão.

O critério está na seção 7 do plano. A [página do projeto](https://felipeccguimaraes003-png.github.io/serverest-documentacao-qa/) recalcula o veredito com as rodadas mais recentes. Este relatório é a foto do dia 30/11.

## O que rodou

| Execução | Quando (Brasília) | Resultado | Onde ver |
|---|---|---|---|
| pytest · 30 testes | 30/11, 20:26 · commit `a21d9b5` | **30 passaram**, 0 falhas, 0,8 s | [rodada no GitHub Actions](https://github.com/felipeccguimaraes003-png/serverest-testes-api-pytest/actions/runs/46536650566) |
| Newman · 26 requisições, 75 checagens | 30/11, 20:26 · commit `ece040e` | **26 passaram**, 0 checagens falharam, 0,53 s | [rodada no GitHub Actions](https://github.com/felipeccguimaraes003-png/serverest-postman-newman/actions/runs/46536596331) |
| Roteiro de evidências · 10 casos | 30/11, 20:39 | **7 passaram, 3 falharam** | [evidencias/2026-11-30/avulsos.md](../evidencias/2026-11-30/avulsos.md) |
| Sessão exploratória | 30/11 | 3 bugs, 1 risco, 1 pergunta, 2 observações | [sessao-exploratoria.md](sessao-exploratoria.md) |

## Casos por prioridade

Um caso automatizado passa quando todos os testes ligados a ele passam (há casos cobertos pelo pytest e pelo Newman ao mesmo tempo).

| Prioridade | Casos | Passaram | Falharam |
|---|---|---|---|
| Crítica | 10 | 10 | 0 |
| Alta | 12 | 12 | 0 |
| Média | 17 | 16 | 1 (CT-009) |
| Baixa | 5 | 3 | 2 (CT-011, CT-044) |
| **Total** | **44** | **41** | **3** |

## Cobertura

- 19 de 19 regras com pelo menos um caso.
- 18 regras com automação. A RN-19 (texto do Swagger) só é conferida pelo roteiro de evidências.
- 56 testes automáticos (30 do pytest e 26 do Newman), todos ligados a um caso. O gerador dos documentos confere isso contra as rodadas publicadas e falha se algum teste novo aparecer sem caso.

## Bugs

| ID | Título | Severidade | Prioridade | Status |
|---|---|---|---|---|
| [BUG-001](bugs/BUG-001-swagger-put-produtos.md) | Swagger em português fala em "usuário" na rota de editar produto | Baixa | Baixa | Aberto |
| [BUG-002](bugs/BUG-002-email-maiusculas-duplica-cadastro.md) | Cadastro aceita o mesmo e-mail com maiúsculas diferentes | Média | Alta | Aberto |
| [BUG-003](bugs/BUG-003-nome-usuario-em-branco.md) | Cadastro de usuário aceita nome só com espaços | Baixa | Média | Aberto |
| [BUG-004](bugs/BUG-004-promover-admin-sem-token.md) | Qualquer pessoa, sem token, promove um cliente a administrador | Crítica (numa loja real) | Baixa | Fechado: por projeto |

## Ressalvas para liberar

1. **BUG-002 (e-mail duplicado).** Liberar sabendo que podem surgir contas duplicadas. Corrigir antes da próxima versão e levantar os e-mails duplicados que já existem.
2. **BUG-003 e BUG-001.** Pequenos, entram na fila normal.
3. **Pergunta R-05 (ajuste de estoque com carrinho aberto).** Precisa de resposta do PO antes de qualquer tela de inventário.

## O que não foi testado neste ciclo

- Expiração do token depois de 10 minutos (risco aceito no plano).
- Carga e desempenho.
- O front-end de exemplo da ServeRest.
