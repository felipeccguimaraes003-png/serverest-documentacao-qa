# BUG-002 · Cadastro aceita o mesmo e-mail com maiúsculas diferentes

| Campo | |
|---|---|
| Status | Aberto |
| Severidade | Média (cadastro duplicado; não derruba nenhuma rota) |
| Prioridade | Alta (fura uma regra escrita no Swagger) |
| Regra | RN-04: não é permitido cadastrar usuário com e-mail já utilizado |
| Caso de teste | [CT-009](../casos-de-teste.md#ct-009--mesmo-e-mail-com-maiúsculas-diferentes-é-recusado) |
| Ambiente | ServeRest 3.5.0, imagem Docker `paulogoncalvesbh/serverest:latest`, `http://localhost:3000` |
| Encontrado em | 30/11/2026, sessão exploratória; confirmado pelo roteiro de evidências |
| Evidência | [evidencias/2026-11-30/avulsos.md#ct-009](../../evidencias/2026-11-30/avulsos.md#ct-009) |

## Resumo

A regra de e-mail único compara o texto exato. `Cliente@QA.dev` e `cliente@qa.dev` viram duas contas, mas são o mesmo endereço: o domínio nunca diferencia maiúsculas, e na prática nenhum provedor diferencia o nome antes do @.

## Passos para reproduzir

1. Cadastre um usuário com letras maiúsculas no e-mail:

```bash
curl -s -X POST "http://localhost:3000/usuarios" -H 'Content-Type: application/json' \
  -d '{"nome": "Cliente A", "email": "Cliente.1796081982@QA.dev", "password": "senha123", "administrador": "false"}'
```

2. Cadastre outro usuário com o mesmo e-mail em minúsculas:

```bash
curl -s -X POST "http://localhost:3000/usuarios" -H 'Content-Type: application/json' \
  -d '{"nome": "Cliente B", "email": "cliente.1796081982@qa.dev", "password": "senha123", "administrador": "false"}'
```

## Esperado

O segundo cadastro devolve `400`, como já acontece com o e-mail idêntico:

```json
{ "message": "Este email já está sendo usado" }
```

## Obtido

Os dois cadastros devolvem `201`, com IDs diferentes:

```json
{ "message": "Cadastro realizado com sucesso", "_id": "ymYoXGtL4qzK6zGS" }
{ "message": "Cadastro realizado com sucesso", "_id": "iYxNZ0MUvvy6BYPA" }
```

## Impacto

- A mesma pessoa fica com duas contas, cada uma com carrinho, senha e permissão próprios.
- O login depende de como a pessoa digitou o e-mail naquele dia: uma letra maiúscula leva para a outra conta.
- Relatórios por cliente contam a pessoa duas vezes. É o mesmo problema do cadastro duplicado de cliente num ERP: depois de criado, alguém tem que descobrir qual dos dois é o certo.

## Sugestão

Guardar e comparar o e-mail em minúsculas (no cadastro, na edição e no login). Para os dados que já existem, listar os e-mails que ficam iguais depois de passar para minúsculas e decidir caso a caso.
