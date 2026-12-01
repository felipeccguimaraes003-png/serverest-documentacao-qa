# Casos de teste

> Arquivo gerado por `tools/gerar_documentos.py` a partir de `dados/casos.csv`. Edite a planilha, não este arquivo.

44 casos para 19 regras do Swagger da ServeRest. 34 estão automatizados (pytest, Newman ou os dois) e 10 são executados pelo roteiro de evidências (`evidencias/coletar.py`), que guarda requisição, resposta e curl de cada passo.

| Prioridade | Casos |
|---|---|
| Crítica | 10 |
| Alta | 12 |
| Média | 17 |
| Baixa | 5 |

Os IDs `SR-*` são testes do [projeto pytest](https://github.com/felipeccguimaraes003-png/serverest-testes-api-pytest) e os `PN-*`, requisições da [coleção do Postman](https://github.com/felipeccguimaraes003-png/serverest-postman-newman).

## Login

### CT-001 · Login com e-mail e senha cadastrados devolve token

| Campo | |
|---|---|
| Regra | RN-01 |
| Tipo | Positivo |
| Prioridade | Crítica |
| Pré-condição | Usuário cadastrado |
| Passos | POST /login com e-mail e senha do usuário |
| Resultado esperado | 200, mensagem "Login realizado com sucesso" e authorization começando com "Bearer " |
| Execução | `SR-AUTH-001`, `PN-LOJA-002`, `PN-CLI-003` |

### CT-002 · Senha incorreta devolve 401

| Campo | |
|---|---|
| Regra | RN-02 |
| Tipo | Negativo |
| Prioridade | Alta |
| Pré-condição | Usuário cadastrado |
| Passos | POST /login com o e-mail certo e a senha errada |
| Resultado esperado | 401 "Email e/ou senha inválidos" e nenhum token |
| Execução | `SR-AUTH-002`, `PN-CLI-002` |

### CT-003 · E-mail não cadastrado devolve 401

| Campo | |
|---|---|
| Regra | RN-02 |
| Tipo | Negativo |
| Prioridade | Alta |
| Pré-condição | — |
| Passos | POST /login com um e-mail que não existe |
| Resultado esperado | 401 "Email e/ou senha inválidos" |
| Execução | `SR-AUTH-003` |

### CT-004 · Cadastrar produto sem token devolve 401

| Campo | |
|---|---|
| Regra | RN-03 |
| Tipo | Negativo |
| Prioridade | Crítica |
| Pré-condição | — |
| Passos | POST /produtos sem o header Authorization |
| Resultado esperado | 401 "Token de acesso ausente, inválido, expirado ou usuário do token não existe mais" |
| Execução | `SR-AUTH-004` |

### CT-005 · Token inválido devolve 401

| Campo | |
|---|---|
| Regra | RN-03 |
| Tipo | Negativo |
| Prioridade | Alta |
| Pré-condição | — |
| Passos | POST /produtos com Authorization "Bearer token-falso" |
| Resultado esperado | 401 com a mesma mensagem de token inválido |
| Execução | `SR-AUTH-005` |

### CT-006 · Token de usuário excluído devolve 401

| Campo | |
|---|---|
| Regra | RN-03 |
| Tipo | Negativo |
| Prioridade | Média |
| Pré-condição | Admin logado |
| Passos | 1. Excluir o admin  2. POST /produtos com o token dele |
| Resultado esperado | 401: o token de quem não existe mais não serve |
| Execução | roteiro de evidências: **Passou** em 2026-11-30 ([evidência](../evidencias/2026-11-30/avulsos.md#ct-006)) |


## Usuários

### CT-007 · Cadastro de usuário válido devolve 201

| Campo | |
|---|---|
| Regra | RN-05 |
| Tipo | Positivo |
| Prioridade | Crítica |
| Pré-condição | — |
| Passos | POST /usuarios com nome, e-mail novo, senha e administrador |
| Resultado esperado | 201 "Cadastro realizado com sucesso" e _id |
| Execução | `SR-USER-001`, `PN-LOJA-001`, `PN-CLI-001` |

### CT-008 · E-mail já cadastrado devolve 400

| Campo | |
|---|---|
| Regra | RN-04 |
| Tipo | Negativo |
| Prioridade | Alta |
| Pré-condição | Usuário cadastrado |
| Passos | POST /usuarios com o mesmo e-mail |
| Resultado esperado | 400 "Este email já está sendo usado" |
| Execução | `SR-USER-002` |

### CT-009 · Mesmo e-mail com maiúsculas diferentes é recusado

| Campo | |
|---|---|
| Regra | RN-04 |
| Tipo | Negativo |
| Prioridade | Média |
| Pré-condição | Usuário com e-mail "Cliente.X@QA.dev" |
| Passos | POST /usuarios com "cliente.x@qa.dev" |
| Resultado esperado | 400 "Este email já está sendo usado": e-mail não diferencia maiúsculas |
| Execução | roteiro de evidências: **Falhou** em 2026-11-30 ([evidência](../evidencias/2026-11-30/avulsos.md#ct-009)) |
| Bug | [BUG-002](bugs/BUG-002-email-maiusculas-duplica-cadastro.md) |

### CT-010 · E-mail sem @ é recusado

| Campo | |
|---|---|
| Regra | RN-05 |
| Tipo | Negativo |
| Prioridade | Média |
| Pré-condição | — |
| Passos | POST /usuarios com e-mail "sem-arroba" |
| Resultado esperado | 400 "email deve ser um email válido" |
| Execução | `SR-CONT-005` |

### CT-011 · Nome só com espaços é recusado no cadastro de usuário

| Campo | |
|---|---|
| Regra | RN-05 |
| Tipo | Negativo |
| Prioridade | Baixa |
| Pré-condição | — |
| Passos | POST /usuarios com nome "   " |
| Resultado esperado | 400 "nome não pode ficar em branco", como já acontece no cadastro de produto |
| Execução | roteiro de evidências: **Falhou** em 2026-11-30 ([evidência](../evidencias/2026-11-30/avulsos.md#ct-011)) |
| Bug | [BUG-003](bugs/BUG-003-nome-usuario-em-branco.md) |

### CT-012 · administrador fora de "true" ou "false" é recusado

| Campo | |
|---|---|
| Regra | RN-05 |
| Tipo | Negativo |
| Prioridade | Baixa |
| Pré-condição | — |
| Passos | POST /usuarios com administrador true (booleano) e depois "sim" |
| Resultado esperado | 400 nos dois envios |
| Execução | roteiro de evidências: **Passou** em 2026-11-30 ([evidência](../evidencias/2026-11-30/avulsos.md#ct-012)) |

### CT-013 · Busca de usuário por ID inválido devolve 400

| Campo | |
|---|---|
| Regra | RN-05 |
| Tipo | Negativo |
| Prioridade | Baixa |
| Pré-condição | — |
| Passos | GET /usuarios/123 |
| Resultado esperado | 400 "id deve ter exatamente 16 caracteres alfanuméricos" |
| Execução | `SR-USER-005` |

### CT-014 · PUT de usuário com ID inexistente cria cadastro novo

| Campo | |
|---|---|
| Regra | RN-06 |
| Tipo | Positivo |
| Prioridade | Média |
| Pré-condição | — |
| Passos | PUT /usuarios/{id que não existe} com dados válidos |
| Resultado esperado | 201 "Cadastro realizado com sucesso" e um _id novo |
| Execução | `SR-USER-003` |

### CT-015 · Não exclui usuário com carrinho

| Campo | |
|---|---|
| Regra | RN-07 |
| Tipo | Negativo |
| Prioridade | Alta |
| Pré-condição | Cliente com carrinho aberto |
| Passos | DELETE /usuarios/{id do cliente} |
| Resultado esperado | 400 "Não é permitido excluir usuário com carrinho cadastrado" |
| Execução | `SR-USER-004` |

### CT-016 · Exclui usuário sem carrinho

| Campo | |
|---|---|
| Regra | RN-07 |
| Tipo | Positivo |
| Prioridade | Média |
| Pré-condição | Usuário sem carrinho |
| Passos | DELETE /usuarios/{id} e depois GET /usuarios/{id} |
| Resultado esperado | 200 "Registro excluído com sucesso" e o usuário some |
| Execução | `PN-FIM-003`, `PN-FIM-004`, `PN-FIM-005` |


## Produtos

### CT-017 · Admin cadastra produto

| Campo | |
|---|---|
| Regra | RN-08 |
| Tipo | Positivo |
| Prioridade | Crítica |
| Pré-condição | Admin logado |
| Passos | POST /produtos com nome novo, preço, descrição e quantidade; GET /produtos/{_id} |
| Resultado esperado | 201 e o produto volta igual ao que foi cadastrado |
| Execução | `SR-PROD-001`, `PN-LOJA-003`, `PN-LOJA-004` |

### CT-018 · Cliente recebe 403 ao cadastrar produto

| Campo | |
|---|---|
| Regra | RN-08 |
| Tipo | Negativo |
| Prioridade | Crítica |
| Pré-condição | Cliente logado |
| Passos | POST /produtos com o token do cliente |
| Resultado esperado | 403 "Rota exclusiva para administradores" |
| Execução | `SR-PROD-002`, `PN-CLI-004` |

### CT-019 · Cliente recebe 403 ao excluir produto

| Campo | |
|---|---|
| Regra | RN-08 |
| Tipo | Negativo |
| Prioridade | Alta |
| Pré-condição | Cliente logado e produto cadastrado |
| Passos | DELETE /produtos/{_id} com o token do cliente |
| Resultado esperado | 403 e o produto continua lá |
| Execução | `SR-PROD-006` |

### CT-020 · Nome de produto duplicado devolve 400

| Campo | |
|---|---|
| Regra | RN-09 |
| Tipo | Negativo |
| Prioridade | Alta |
| Pré-condição | Produto cadastrado |
| Passos | POST /produtos com o mesmo nome |
| Resultado esperado | 400 "Já existe produto com esse nome" |
| Execução | `SR-PROD-003` |

### CT-021 · Preço negativo é recusado

| Campo | |
|---|---|
| Regra | RN-10 |
| Tipo | Negativo |
| Prioridade | Média |
| Pré-condição | Admin logado |
| Passos | POST /produtos com preço -10 |
| Resultado esperado | 400 "preco deve ser um número positivo" |
| Execução | `SR-CONT-006` |

### CT-022 · Nome de produto vazio é recusado

| Campo | |
|---|---|
| Regra | RN-10 |
| Tipo | Negativo |
| Prioridade | Média |
| Pré-condição | Admin logado |
| Passos | POST /produtos com nome "" |
| Resultado esperado | 400 "nome não pode ficar em branco" |
| Execução | `SR-CONT-007` |

### CT-023 · Preço e quantidade decimais são recusados

| Campo | |
|---|---|
| Regra | RN-10 |
| Tipo | Negativo |
| Prioridade | Média |
| Pré-condição | Admin logado |
| Passos | POST /produtos com preço 10.5; depois com quantidade 1.5 |
| Resultado esperado | 400 "deve ser um inteiro" nos dois |
| Execução | roteiro de evidências: **Passou** em 2026-11-30 ([evidência](../evidencias/2026-11-30/avulsos.md#ct-023)) |

### CT-024 · Admin edita produto

| Campo | |
|---|---|
| Regra | RN-11 |
| Tipo | Positivo |
| Prioridade | Alta |
| Pré-condição | Admin logado e produto cadastrado |
| Passos | PUT /produtos/{_id} com preço novo; GET /produtos/{_id} |
| Resultado esperado | 200 "Registro alterado com sucesso" e o preço novo gravado |
| Execução | `SR-PROD-004` |

### CT-025 · PUT de produto com ID inexistente cria cadastro novo

| Campo | |
|---|---|
| Regra | RN-11 |
| Tipo | Positivo |
| Prioridade | Baixa |
| Pré-condição | Admin logado |
| Passos | PUT /produtos/{id de 16 caracteres que não existe} |
| Resultado esperado | 201 "Cadastro realizado com sucesso" e um _id novo |
| Execução | roteiro de evidências: **Passou** em 2026-11-30 ([evidência](../evidencias/2026-11-30/avulsos.md#ct-025)) |

### CT-026 · Não exclui produto que está em carrinho

| Campo | |
|---|---|
| Regra | RN-12 |
| Tipo | Negativo |
| Prioridade | Alta |
| Pré-condição | Produto dentro de um carrinho aberto |
| Passos | DELETE /produtos/{_id} com o token do admin |
| Resultado esperado | 400 "Não é permitido excluir produto que faz parte de carrinho" |
| Execução | `SR-PROD-005` |

### CT-027 · Exclui produto fora de carrinho

| Campo | |
|---|---|
| Regra | RN-12 |
| Tipo | Positivo |
| Prioridade | Média |
| Pré-condição | Produto sem carrinho |
| Passos | DELETE /produtos/{_id} e depois GET /produtos/{_id} |
| Resultado esperado | 200 e o produto some |
| Execução | `PN-FIM-002` |


## Carrinho e estoque

### CT-028 · Carrinho sem token devolve 401

| Campo | |
|---|---|
| Regra | RN-13 |
| Tipo | Negativo |
| Prioridade | Crítica |
| Pré-condição | — |
| Passos | POST /carrinhos sem Authorization |
| Resultado esperado | 401 de token ausente |
| Execução | `PN-CLI-005` |

### CT-029 · Segundo carrinho do mesmo usuário devolve 400

| Campo | |
|---|---|
| Regra | RN-13 |
| Tipo | Negativo |
| Prioridade | Alta |
| Pré-condição | Cliente com carrinho aberto |
| Passos | POST /carrinhos de novo com o mesmo token |
| Resultado esperado | 400 "Não é permitido ter mais de 1 carrinho" |
| Execução | `SR-CART-005`, `PN-COMP-005` |

### CT-030 · Produto repetido no carrinho devolve 400

| Campo | |
|---|---|
| Regra | RN-14 |
| Tipo | Negativo |
| Prioridade | Média |
| Pré-condição | Cliente logado |
| Passos | POST /carrinhos com o mesmo idProduto duas vezes |
| Resultado esperado | 400 "Não é permitido possuir produto duplicado" |
| Execução | `SR-CART-006` |

### CT-031 · Produto inexistente no carrinho devolve 400

| Campo | |
|---|---|
| Regra | RN-14 |
| Tipo | Negativo |
| Prioridade | Média |
| Pré-condição | Cliente logado |
| Passos | POST /carrinhos com um idProduto que não existe |
| Resultado esperado | 400 "Produto não encontrado" |
| Execução | `SR-CART-007` |

### CT-032 · Quantidade maior que o estoque devolve 400

| Campo | |
|---|---|
| Regra | RN-14 |
| Tipo | Negativo |
| Prioridade | Crítica |
| Pré-condição | Produto com 10 no estoque |
| Passos | POST /carrinhos pedindo 11 |
| Resultado esperado | 400 "Produto não possui quantidade suficiente" e o estoque não muda |
| Execução | `SR-CART-004`, `PN-VOLTA-005` |

### CT-033 · Quantidade 0, negativa ou decimal no carrinho é recusada

| Campo | |
|---|---|
| Regra | RN-14 |
| Tipo | Negativo |
| Prioridade | Média |
| Pré-condição | Produto com 10 no estoque |
| Passos | POST /carrinhos com quantidade 0, depois -1, depois 1.5 |
| Resultado esperado | 400 nos três e o estoque continua 10 |
| Execução | roteiro de evidências: **Passou** em 2026-11-30 ([evidência](../evidencias/2026-11-30/avulsos.md#ct-033)) |

### CT-034 · 20 clientes ao mesmo tempo pelo último item: só um leva

| Campo | |
|---|---|
| Regra | RN-14 |
| Tipo | Negativo |
| Prioridade | Alta |
| Pré-condição | Produto com 1 no estoque e 20 clientes logados |
| Passos | 20 POST /carrinhos disparados juntos, 5 rodadas |
| Resultado esperado | Em cada rodada: um 201, dezenove 400 e estoque 0, nunca negativo |
| Execução | roteiro de evidências: **Passou** em 2026-11-30 ([evidência](../evidencias/2026-11-30/avulsos.md#ct-034)) |

### CT-035 · Criar carrinho baixa o estoque

| Campo | |
|---|---|
| Regra | RN-15 |
| Tipo | Positivo |
| Prioridade | Crítica |
| Pré-condição | Produto com estoque conhecido |
| Passos | Ler o estoque; POST /carrinhos com N unidades; ler de novo |
| Resultado esperado | O estoque cai exatamente N |
| Execução | `SR-CART-001`, `PN-COMP-001`, `PN-COMP-002`, `PN-COMP-003`, `PN-VOLTA-001`, `PN-VOLTA-002` |

### CT-036 · Total do carrinho é preço × quantidade

| Campo | |
|---|---|
| Regra | RN-15 |
| Tipo | Positivo |
| Prioridade | Alta |
| Pré-condição | Produto de R$ 120 |
| Passos | POST /carrinhos com 3 unidades; GET /carrinhos/{_id} |
| Resultado esperado | precoTotal 360 e quantidadeTotal 3 |
| Execução | `PN-COMP-004` |

### CT-037 · Preço alterado depois não muda o carrinho aberto

| Campo | |
|---|---|
| Regra | RN-15 |
| Tipo | Positivo |
| Prioridade | Média |
| Pré-condição | Carrinho aberto com produto de R$ 50 |
| Passos | PUT /produtos/{_id} com preço 999; GET /carrinhos/{_id} |
| Resultado esperado | O carrinho continua com precoUnitario 50 e precoTotal 50 |
| Execução | roteiro de evidências: **Passou** em 2026-11-30 ([evidência](../evidencias/2026-11-30/avulsos.md#ct-037)) |

### CT-038 · Concluir compra mantém a baixa

| Campo | |
|---|---|
| Regra | RN-16 |
| Tipo | Positivo |
| Prioridade | Crítica |
| Pré-condição | Carrinho aberto |
| Passos | DELETE /carrinhos/concluir-compra; ler o estoque |
| Resultado esperado | 200, carrinho excluído e o estoque não volta |
| Execução | `SR-CART-003`, `PN-COMP-006`, `PN-COMP-007` |

### CT-039 · Cancelar compra devolve o estoque inteiro

| Campo | |
|---|---|
| Regra | RN-17 |
| Tipo | Positivo |
| Prioridade | Crítica |
| Pré-condição | Carrinho aberto |
| Passos | DELETE /carrinhos/cancelar-compra; ler o estoque |
| Resultado esperado | 200 e o estoque volta ao valor de antes do carrinho |
| Execução | `SR-CART-002`, `PN-VOLTA-003`, `PN-VOLTA-004` |


## Contrato e documentação

### CT-040 · Login segue o contrato

| Campo | |
|---|---|
| Regra | RN-18 |
| Tipo | Positivo |
| Prioridade | Média |
| Pré-condição | Usuário cadastrado |
| Passos | POST /login e validar a resposta com JSON Schema |
| Resultado esperado | Campos message e authorization, ambos texto |
| Execução | `SR-CONT-001` |

### CT-041 · Lista de usuários segue o contrato

| Campo | |
|---|---|
| Regra | RN-18 |
| Tipo | Positivo |
| Prioridade | Média |
| Pré-condição | — |
| Passos | GET /usuarios e validar com JSON Schema |
| Resultado esperado | quantidade inteiro e usuarios com nome, email, password, administrador e _id |
| Execução | `SR-CONT-002` |

### CT-042 · Lista de produtos segue o contrato

| Campo | |
|---|---|
| Regra | RN-18 |
| Tipo | Positivo |
| Prioridade | Média |
| Pré-condição | — |
| Passos | GET /produtos e validar com JSON Schema |
| Resultado esperado | quantidade inteiro e produtos com nome, preco, descricao, quantidade e _id |
| Execução | `SR-CONT-003`, `PN-FIM-001` |

### CT-043 · Carrinho segue o contrato

| Campo | |
|---|---|
| Regra | RN-18 |
| Tipo | Positivo |
| Prioridade | Média |
| Pré-condição | Carrinho aberto |
| Passos | GET /carrinhos/{_id} e validar com JSON Schema |
| Resultado esperado | produtos, precoTotal, quantidadeTotal, idUsuario e _id com os tipos certos |
| Execução | `SR-CONT-004` |

### CT-044 · Swagger em português descreve o PUT /produtos corretamente

| Campo | |
|---|---|
| Regra | RN-19 |
| Tipo | Positivo |
| Prioridade | Baixa |
| Pré-condição | — |
| Passos | GET /swagger.json?lang=pt-BR, en e es; comparar a descrição do PUT /produtos/{_id} |
| Resultado esperado | A descrição fala em produto com o ID informado, como em inglês e espanhol |
| Execução | roteiro de evidências: **Falhou** em 2026-11-30 ([evidência](../evidencias/2026-11-30/avulsos.md#ct-044)) |
| Bug | [BUG-001](bugs/BUG-001-swagger-put-produtos.md) |
