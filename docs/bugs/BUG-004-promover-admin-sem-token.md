# BUG-004 · Qualquer pessoa, sem token, promove um cliente a administrador

| Campo | |
|---|---|
| Status | **Fechado: por projeto** (a ServeRest é uma API de estudo e documenta as rotas de usuário sem autenticação) |
| Severidade | Crítica, se fosse uma loja de verdade |
| Prioridade | Baixa, neste contexto |
| Regra | Nenhuma: o Swagger não pede token em `/usuarios`. Vira o risco R-04 do [plano de teste](../plano-de-teste.md#riscos) |
| Origem | [Sessão exploratória](../sessao-exploratoria.md), achado EXP-01 |
| Ambiente | ServeRest 3.5.0, imagem Docker `paulogoncalvesbh/serverest:latest`, `http://localhost:3000` |
| Encontrado em | 30/11/2026 |
| Evidência | [evidencias/2026-11-30/avulsos.md#exp-01](../../evidencias/2026-11-30/avulsos.md#exp-01) |

## Resumo

`PUT /usuarios/{_id}` não pede token. Qualquer pessoa que saiba o ID de um usuário (e a lista de usuários com os IDs também é aberta) consegue trocar `administrador` para `"true"`. Depois disso, o ex-cliente cadastra produto.

## Passos para reproduzir

1. Cadastre um cliente (`administrador: "false"`) e anote o `_id`.
2. Sem token nenhum, edite o cliente para administrador:

```bash
curl -s -X PUT "http://localhost:3000/usuarios/oYEn7eScHR0n4884" -H 'Content-Type: application/json' \
  -d '{"nome": "promovido", "email": "promovido.1796081982@qa.dev", "password": "senha123", "administrador": "true"}'
```

3. Faça login com o cliente e cadastre um produto com esse token.

## Esperado numa loja de verdade

`401` sem token, e `403` para quem não é administrador tentando mudar permissão.

## Obtido

| Passo | Status | Resposta |
|---|---|---|
| `PUT /usuarios/{_id}` sem token | 200 | `{"message": "Registro alterado com sucesso"}` |
| `POST /login` do cliente | 200 | token |
| `POST /produtos` com esse token | 201 | `{"message": "Cadastro realizado com sucesso"}` |

## Por que fechei como "por projeto"

O Swagger da ServeRest não declara segurança nas rotas de usuário e a descrição da tag diz que ela serve para "cadastre administrador". A API existe para estudo, e qualquer pessoa precisa conseguir criar um admin para testar. Não é defeito do código, é decisão de produto.

Mesmo assim o registro fica: num sistema real seria bloqueador de liberação, e o risco está no plano de teste para ninguém copiar esse desenho achando que é normal.
