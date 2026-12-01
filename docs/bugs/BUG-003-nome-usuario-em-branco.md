# BUG-003 · Cadastro de usuário aceita nome só com espaços

| Campo | |
|---|---|
| Status | Aberto |
| Severidade | Baixa |
| Prioridade | Média (a mesma API já recusa isso no cadastro de produto) |
| Regra | RN-05: cadastro de usuário exige nome |
| Caso de teste | [CT-011](../casos-de-teste.md#ct-011--nome-só-com-espaços-é-recusado-no-cadastro-de-usuário) |
| Ambiente | ServeRest 3.5.0, imagem Docker `paulogoncalvesbh/serverest:latest`, `http://localhost:3000` |
| Encontrado em | 30/11/2026, sessão exploratória; confirmado pelo roteiro de evidências |
| Evidência | [evidencias/2026-11-30/avulsos.md#ct-011](../../evidencias/2026-11-30/avulsos.md#ct-011) |

## Resumo

O campo `nome` é obrigatório, mas o cadastro de usuário aceita `"   "` (três espaços). O cadastro de produto, na mesma API, recusa o mesmo valor com "nome não pode ficar em branco". As duas validações deveriam se comportar igual.

## Passos para reproduzir

```bash
# usuário com nome só de espaços
curl -s -X POST "http://localhost:3000/usuarios" -H 'Content-Type: application/json' \
  -d '{"nome": "   ", "email": "espacos.1796081982@qa.dev", "password": "senha123", "administrador": "false"}'

# para comparar: produto com nome só de espaços (precisa de token de admin)
curl -s -X POST "http://localhost:3000/produtos" -H "Authorization: $TOKEN" -H 'Content-Type: application/json' \
  -d '{"nome": "   ", "preco": 1, "descricao": "x", "quantidade": 1}'
```

## Esperado

`400` nos dois:

```json
{ "nome": "nome não pode ficar em branco" }
```

## Obtido

| Rota | Status | Resposta |
|---|---|---|
| `POST /usuarios` | **201** | `{"message": "Cadastro realizado com sucesso", "_id": "RJajoRsIWRQ3PoeG"}` |
| `POST /produtos` | 400 | `{"nome": "nome não pode ficar em branco"}` |

## Impacto

Usuário sem nome visível em listas, e-mails e telas de pedido ("Olá, !"). Pequeno, mas mostra que as validações de usuário e produto foram escritas separadas e podem divergir em outros campos.

## Sugestão

Usar no cadastro e na edição de usuário a mesma validação de texto do produto (tirar os espaços das pontas antes de conferir se está vazio).
