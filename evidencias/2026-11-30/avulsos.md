# Evidências dos casos avulsos · 2026-11-30

Gerado por `evidencias/coletar.py` contra a ServeRest 3.5.0 em `http://localhost:3000`.
Tokens mascarados: para repetir um curl com token, faça login e exporte `TOKEN` com o valor de `authorization`.

| Caso | Resultado | Obtido |
|---|---|---|
| [CT-006](#ct-006) | Passou | 401: Token de acesso ausente, inválido, expirado ou usuário do token não existe mais |
| [CT-009](#ct-009) | Falhou | primeiro cadastro 201, segundo cadastro 201: Cadastro realizado com sucesso |
| [CT-011](#ct-011) | Falhou | usuário: 201 Cadastro realizado com sucesso; produto: 400 {'nome': 'nome não pode ficar em branco'} |
| [CT-012](#ct-012) | Passou | status [400, 400] |
| [CT-023](#ct-023) | Passou | 400 {'preco': 'preco deve ser um inteiro'}; 400 {'quantidade': 'quantidade deve ser um inteiro'} |
| [CT-025](#ct-025) | Passou | 201: {'message': 'Cadastro realizado com sucesso', '_id': 'vYLNB0846ADNqrV1'} |
| [CT-033](#ct-033) | Passou | status [400, 400, 400], estoque 10 |
| [CT-034](#ct-034) | Passou | rodada 1: 1 carrinho criado, estoque 0; rodada 2: 1 carrinho criado, estoque 0; rodada 3: 1 carrinho criado, estoque 0; rodada 4: 1 carrinho criado, estoque 0; rodada 5: 1 carrinho criado, estoque 0 |
| [CT-037](#ct-037) | Passou | precoUnitario 50, precoTotal 50 |
| [CT-044](#ct-044) | Falhou | pt-BR: "Caso não seja encontrado usuário com o ID informado é realizado novo cadastro ao invés de alteração." |
| [EXP-01](#exp-01) | Registrado | PUT sem token: 200; depois o ex-cliente cadastrou produto: 201 |
| [EXP-02](#exp-02) | Registrado | estoque com o carrinho aberto 7; admin acertou para 10; depois do cancelamento 13 |
| [EXP-03](#exp-03) | Registrado | 201; gravado como preco=10, quantidade=5 |
| [EXP-04](#exp-04) | Registrado | 201: Cadastro realizado com sucesso |

## CT-006

**Token de usuário excluído devolve 401**

- Esperado: POST /produtos com o token de um admin excluído devolve 401
- Obtido: 401: Token de acesso ausente, inválido, expirado ou usuário do token não existe mais
- Resultado: **Passou**

`DELETE /usuarios/TPc4qUq5xGa3Wld5` → **200** em 15 ms

```bash
curl -s -X DELETE "http://localhost:3000/usuarios/TPc4qUq5xGa3Wld5"
```

```json
{
  "message": "Registro excluído com sucesso"
}
```

`POST /produtos` → **401** em 16 ms

```bash
curl -s -X POST "http://localhost:3000/produtos" -H "Authorization: $TOKEN" -H 'Content-Type: application/json' -d '{"nome": "Fantasma 1796081982", "preco": 1, "descricao": "x", "quantidade": 1}'
```

```json
{
  "message": "Token de acesso ausente, inválido, expirado ou usuário do token não existe mais"
}
```


## CT-009

**Mesmo e-mail com maiúsculas diferentes é recusado**

- Esperado: O segundo cadastro devolve 400 "Este email já está sendo usado"
- Obtido: primeiro cadastro 201, segundo cadastro 201: Cadastro realizado com sucesso
- Resultado: **Falhou**

`POST /usuarios` → **201** em 5 ms

```bash
curl -s -X POST "http://localhost:3000/usuarios" -H 'Content-Type: application/json' -d '{"nome": "Cliente A", "email": "Cliente.1796081982@QA.dev", "password": "senha123", "administrador": "false"}'
```

```json
{
  "message": "Cadastro realizado com sucesso",
  "_id": "ymYoXGtL4qzK6zGS"
}
```

`POST /usuarios` → **201** em 26 ms

```bash
curl -s -X POST "http://localhost:3000/usuarios" -H 'Content-Type: application/json' -d '{"nome": "Cliente B", "email": "cliente.1796081982@qa.dev", "password": "senha123", "administrador": "false"}'
```

```json
{
  "message": "Cadastro realizado com sucesso",
  "_id": "iYxNZ0MUvvy6BYPA"
}
```


## CT-011

**Nome só com espaços é recusado no cadastro de usuário**

- Esperado: 400 "nome não pode ficar em branco", como no cadastro de produto
- Obtido: usuário: 201 Cadastro realizado com sucesso; produto: 400 {'nome': 'nome não pode ficar em branco'}
- Resultado: **Falhou**

`POST /usuarios` → **201** em 6 ms

```bash
curl -s -X POST "http://localhost:3000/usuarios" -H 'Content-Type: application/json' -d '{"nome": "   ", "email": "espacos.1796081982@qa.dev", "password": "senha123", "administrador": "false"}'
```

```json
{
  "message": "Cadastro realizado com sucesso",
  "_id": "RJajoRsIWRQ3PoeG"
}
```

`POST /produtos` → **400** em 28 ms

```bash
curl -s -X POST "http://localhost:3000/produtos" -H "Authorization: $TOKEN" -H 'Content-Type: application/json' -d '{"nome": "   ", "preco": 1, "descricao": "x", "quantidade": 1}'
```

```json
{
  "nome": "nome não pode ficar em branco"
}
```


## CT-012

**administrador fora de "true" ou "false" é recusado**

- Esperado: 400 nos dois envios (booleano true e o texto "sim")
- Obtido: status [400, 400]
- Resultado: **Passou**

`POST /usuarios` → **400** em 27 ms

```bash
curl -s -X POST "http://localhost:3000/usuarios" -H 'Content-Type: application/json' -d '{"nome": "Adm", "email": "adm0.1796081982@qa.dev", "password": "senha123", "administrador": true}'
```

```json
{
  "administrador": "administrador deve ser 'true' ou 'false'"
}
```

`POST /usuarios` → **400** em 16 ms

```bash
curl -s -X POST "http://localhost:3000/usuarios" -H 'Content-Type: application/json' -d '{"nome": "Adm", "email": "adm1.1796081982@qa.dev", "password": "senha123", "administrador": "sim"}'
```

```json
{
  "administrador": "administrador deve ser 'true' ou 'false'"
}
```


## CT-023

**Preço e quantidade decimais são recusados**

- Esperado: 400 para preço 10.5 e para quantidade 1.5
- Obtido: 400 {'preco': 'preco deve ser um inteiro'}; 400 {'quantidade': 'quantidade deve ser um inteiro'}
- Resultado: **Passou**

`POST /produtos` → **400** em 17 ms

```bash
curl -s -X POST "http://localhost:3000/produtos" -H "Authorization: $TOKEN" -H 'Content-Type: application/json' -d '{"nome": "Decimal A 1796081982", "preco": 10.5, "descricao": "x", "quantidade": 1}'
```

```json
{
  "preco": "preco deve ser um inteiro"
}
```

`POST /produtos` → **400** em 15 ms

```bash
curl -s -X POST "http://localhost:3000/produtos" -H "Authorization: $TOKEN" -H 'Content-Type: application/json' -d '{"nome": "Decimal B 1796081982", "preco": 10, "descricao": "x", "quantidade": 1.5}'
```

```json
{
  "quantidade": "quantidade deve ser um inteiro"
}
```


## CT-025

**PUT de produto com ID inexistente cria cadastro novo**

- Esperado: 201 "Cadastro realizado com sucesso" com um _id novo
- Obtido: 201: {'message': 'Cadastro realizado com sucesso', '_id': 'vYLNB0846ADNqrV1'}
- Resultado: **Passou**

`PUT /produtos/naoexiste1234567` → **201** em 20 ms

```bash
curl -s -X PUT "http://localhost:3000/produtos/naoexiste1234567" -H "Authorization: $TOKEN" -H 'Content-Type: application/json' -d '{"nome": "Criado pelo PUT 1796081982", "preco": 5, "descricao": "x", "quantidade": 1}'
```

```json
{
  "message": "Cadastro realizado com sucesso",
  "_id": "vYLNB0846ADNqrV1"
}
```


## CT-033

**Quantidade 0, negativa ou decimal no carrinho é recusada**

- Esperado: 400 para 0, -1 e 1.5, e o estoque não muda
- Obtido: status [400, 400, 400], estoque 10
- Resultado: **Passou**

`POST /carrinhos` → **400** em 30 ms

```bash
curl -s -X POST "http://localhost:3000/carrinhos" -H "Authorization: $TOKEN" -H 'Content-Type: application/json' -d '{"produtos": [{"idProduto": "ei0sVv5yzwRh9HEu", "quantidade": 0}]}'
```

```json
{
  "produtos[0].quantidade": "produtos[0].quantidade deve ser um número positivo"
}
```

`POST /carrinhos` → **400** em 16 ms

```bash
curl -s -X POST "http://localhost:3000/carrinhos" -H "Authorization: $TOKEN" -H 'Content-Type: application/json' -d '{"produtos": [{"idProduto": "ei0sVv5yzwRh9HEu", "quantidade": -1}]}'
```

```json
{
  "produtos[0].quantidade": "produtos[0].quantidade deve ser um número positivo"
}
```

`POST /carrinhos` → **400** em 15 ms

```bash
curl -s -X POST "http://localhost:3000/carrinhos" -H "Authorization: $TOKEN" -H 'Content-Type: application/json' -d '{"produtos": [{"idProduto": "ei0sVv5yzwRh9HEu", "quantidade": 1.5}]}'
```

```json
{
  "produtos[0].quantidade": "produtos[0].quantidade deve ser um inteiro"
}
```

`GET /produtos/ei0sVv5yzwRh9HEu` → **200** em 14 ms

```bash
curl -s -X GET "http://localhost:3000/produtos/ei0sVv5yzwRh9HEu"
```

```json
{
  "nome": "Teclado qtd 1796081982",
  "preco": 100,
  "descricao": "evidência",
  "quantidade": 10,
  "_id": "ei0sVv5yzwRh9HEu"
}
```


## CT-034

**20 clientes ao mesmo tempo pelo último item: só um leva**

- Esperado: Em cada rodada, um 201, dezenove 400 e estoque 0
- Obtido: rodada 1: 1 carrinho criado, estoque 0; rodada 2: 1 carrinho criado, estoque 0; rodada 3: 1 carrinho criado, estoque 0; rodada 4: 1 carrinho criado, estoque 0; rodada 5: 1 carrinho criado, estoque 0
- Resultado: **Passou**

`POST /carrinhos` → **400** em 18 ms

```bash
curl -s -X POST "http://localhost:3000/carrinhos" -H "Authorization: $TOKEN" -H 'Content-Type: application/json' -d '{"produtos": [{"idProduto": "ITZhaJUSSLkhPS9q", "quantidade": 1}]}'
```

```json
{
  "message": "Produto não possui quantidade suficiente",
  "item": {
    "idProduto": "ITZhaJUSSLkhPS9q",
    "quantidade": 1,
    "quantidadeEstoque": 0,
    "index": 0
  }
}
```

`POST /carrinhos` → **400** em 16 ms

```bash
curl -s -X POST "http://localhost:3000/carrinhos" -H "Authorization: $TOKEN" -H 'Content-Type: application/json' -d '{"produtos": [{"idProduto": "ITZhaJUSSLkhPS9q", "quantidade": 1}]}'
```

```json
{
  "message": "Produto não possui quantidade suficiente",
  "item": {
    "idProduto": "ITZhaJUSSLkhPS9q",
    "quantidade": 1,
    "quantidadeEstoque": 0,
    "index": 0
  }
}
```

`POST /carrinhos` → **201** em 30 ms

```bash
curl -s -X POST "http://localhost:3000/carrinhos" -H "Authorization: $TOKEN" -H 'Content-Type: application/json' -d '{"produtos": [{"idProduto": "ITZhaJUSSLkhPS9q", "quantidade": 1}]}'
```

```json
{
  "message": "Cadastro realizado com sucesso",
  "_id": "5LyfDG8wHXY6CFER"
}
```

`POST /carrinhos` → **400** em 29 ms

```bash
curl -s -X POST "http://localhost:3000/carrinhos" -H "Authorization: $TOKEN" -H 'Content-Type: application/json' -d '{"produtos": [{"idProduto": "ITZhaJUSSLkhPS9q", "quantidade": 1}]}'
```

```json
{
  "message": "Produto não possui quantidade suficiente",
  "item": {
    "idProduto": "ITZhaJUSSLkhPS9q",
    "quantidade": 1,
    "quantidadeEstoque": 0,
    "index": 0
  }
}
```

`POST /carrinhos` → **400** em 29 ms

```bash
curl -s -X POST "http://localhost:3000/carrinhos" -H "Authorization: $TOKEN" -H 'Content-Type: application/json' -d '{"produtos": [{"idProduto": "ITZhaJUSSLkhPS9q", "quantidade": 1}]}'
```

```json
{
  "message": "Produto não possui quantidade suficiente",
  "item": {
    "idProduto": "ITZhaJUSSLkhPS9q",
    "quantidade": 1,
    "quantidadeEstoque": 0,
    "index": 0
  }
}
```

`POST /carrinhos` → **400** em 29 ms

```bash
curl -s -X POST "http://localhost:3000/carrinhos" -H "Authorization: $TOKEN" -H 'Content-Type: application/json' -d '{"produtos": [{"idProduto": "ITZhaJUSSLkhPS9q", "quantidade": 1}]}'
```

```json
{
  "message": "Produto não possui quantidade suficiente",
  "item": {
    "idProduto": "ITZhaJUSSLkhPS9q",
    "quantidade": 1,
    "quantidadeEstoque": 0,
    "index": 0
  }
}
```

`POST /carrinhos` → **400** em 34 ms

```bash
curl -s -X POST "http://localhost:3000/carrinhos" -H "Authorization: $TOKEN" -H 'Content-Type: application/json' -d '{"produtos": [{"idProduto": "ITZhaJUSSLkhPS9q", "quantidade": 1}]}'
```

```json
{
  "message": "Produto não possui quantidade suficiente",
  "item": {
    "idProduto": "ITZhaJUSSLkhPS9q",
    "quantidade": 1,
    "quantidadeEstoque": 0,
    "index": 0
  }
}
```

`POST /carrinhos` → **400** em 37 ms

```bash
curl -s -X POST "http://localhost:3000/carrinhos" -H "Authorization: $TOKEN" -H 'Content-Type: application/json' -d '{"produtos": [{"idProduto": "ITZhaJUSSLkhPS9q", "quantidade": 1}]}'
```

```json
{
  "message": "Produto não possui quantidade suficiente",
  "item": {
    "idProduto": "ITZhaJUSSLkhPS9q",
    "quantidade": 1,
    "quantidadeEstoque": 0,
    "index": 0
  }
}
```

`POST /carrinhos` → **400** em 39 ms

```bash
curl -s -X POST "http://localhost:3000/carrinhos" -H "Authorization: $TOKEN" -H 'Content-Type: application/json' -d '{"produtos": [{"idProduto": "ITZhaJUSSLkhPS9q", "quantidade": 1}]}'
```

```json
{
  "message": "Produto não possui quantidade suficiente",
  "item": {
    "idProduto": "ITZhaJUSSLkhPS9q",
    "quantidade": 1,
    "quantidadeEstoque": 0,
    "index": 0
  }
}
```

`POST /carrinhos` → **400** em 44 ms

```bash
curl -s -X POST "http://localhost:3000/carrinhos" -H "Authorization: $TOKEN" -H 'Content-Type: application/json' -d '{"produtos": [{"idProduto": "ITZhaJUSSLkhPS9q", "quantidade": 1}]}'
```

```json
{
  "message": "Produto não possui quantidade suficiente",
  "item": {
    "idProduto": "ITZhaJUSSLkhPS9q",
    "quantidade": 1,
    "quantidadeEstoque": 0,
    "index": 0
  }
}
```

`POST /carrinhos` → **400** em 48 ms

```bash
curl -s -X POST "http://localhost:3000/carrinhos" -H "Authorization: $TOKEN" -H 'Content-Type: application/json' -d '{"produtos": [{"idProduto": "ITZhaJUSSLkhPS9q", "quantidade": 1}]}'
```

```json
{
  "message": "Produto não possui quantidade suficiente",
  "item": {
    "idProduto": "ITZhaJUSSLkhPS9q",
    "quantidade": 1,
    "quantidadeEstoque": 0,
    "index": 0
  }
}
```

`POST /carrinhos` → **400** em 49 ms

```bash
curl -s -X POST "http://localhost:3000/carrinhos" -H "Authorization: $TOKEN" -H 'Content-Type: application/json' -d '{"produtos": [{"idProduto": "ITZhaJUSSLkhPS9q", "quantidade": 1}]}'
```

```json
{
  "message": "Produto não possui quantidade suficiente",
  "item": {
    "idProduto": "ITZhaJUSSLkhPS9q",
    "quantidade": 1,
    "quantidadeEstoque": 0,
    "index": 0
  }
}
```

`POST /carrinhos` → **400** em 53 ms

```bash
curl -s -X POST "http://localhost:3000/carrinhos" -H "Authorization: $TOKEN" -H 'Content-Type: application/json' -d '{"produtos": [{"idProduto": "ITZhaJUSSLkhPS9q", "quantidade": 1}]}'
```

```json
{
  "message": "Produto não possui quantidade suficiente",
  "item": {
    "idProduto": "ITZhaJUSSLkhPS9q",
    "quantidade": 1,
    "quantidadeEstoque": 0,
    "index": 0
  }
}
```

`POST /carrinhos` → **400** em 58 ms

```bash
curl -s -X POST "http://localhost:3000/carrinhos" -H "Authorization: $TOKEN" -H 'Content-Type: application/json' -d '{"produtos": [{"idProduto": "ITZhaJUSSLkhPS9q", "quantidade": 1}]}'
```

```json
{
  "message": "Produto não possui quantidade suficiente",
  "item": {
    "idProduto": "ITZhaJUSSLkhPS9q",
    "quantidade": 1,
    "quantidadeEstoque": 0,
    "index": 0
  }
}
```

`POST /carrinhos` → **400** em 60 ms

```bash
curl -s -X POST "http://localhost:3000/carrinhos" -H "Authorization: $TOKEN" -H 'Content-Type: application/json' -d '{"produtos": [{"idProduto": "ITZhaJUSSLkhPS9q", "quantidade": 1}]}'
```

```json
{
  "message": "Produto não possui quantidade suficiente",
  "item": {
    "idProduto": "ITZhaJUSSLkhPS9q",
    "quantidade": 1,
    "quantidadeEstoque": 0,
    "index": 0
  }
}
```

`POST /carrinhos` → **400** em 64 ms

```bash
curl -s -X POST "http://localhost:3000/carrinhos" -H "Authorization: $TOKEN" -H 'Content-Type: application/json' -d '{"produtos": [{"idProduto": "ITZhaJUSSLkhPS9q", "quantidade": 1}]}'
```

```json
{
  "message": "Produto não possui quantidade suficiente",
  "item": {
    "idProduto": "ITZhaJUSSLkhPS9q",
    "quantidade": 1,
    "quantidadeEstoque": 0,
    "index": 0
  }
}
```

`POST /carrinhos` → **400** em 67 ms

```bash
curl -s -X POST "http://localhost:3000/carrinhos" -H "Authorization: $TOKEN" -H 'Content-Type: application/json' -d '{"produtos": [{"idProduto": "ITZhaJUSSLkhPS9q", "quantidade": 1}]}'
```

```json
{
  "message": "Produto não possui quantidade suficiente",
  "item": {
    "idProduto": "ITZhaJUSSLkhPS9q",
    "quantidade": 1,
    "quantidadeEstoque": 0,
    "index": 0
  }
}
```

`POST /carrinhos` → **400** em 71 ms

```bash
curl -s -X POST "http://localhost:3000/carrinhos" -H "Authorization: $TOKEN" -H 'Content-Type: application/json' -d '{"produtos": [{"idProduto": "ITZhaJUSSLkhPS9q", "quantidade": 1}]}'
```

```json
{
  "message": "Produto não possui quantidade suficiente",
  "item": {
    "idProduto": "ITZhaJUSSLkhPS9q",
    "quantidade": 1,
    "quantidadeEstoque": 0,
    "index": 0
  }
}
```

`POST /carrinhos` → **400** em 75 ms

```bash
curl -s -X POST "http://localhost:3000/carrinhos" -H "Authorization: $TOKEN" -H 'Content-Type: application/json' -d '{"produtos": [{"idProduto": "ITZhaJUSSLkhPS9q", "quantidade": 1}]}'
```

```json
{
  "message": "Produto não possui quantidade suficiente",
  "item": {
    "idProduto": "ITZhaJUSSLkhPS9q",
    "quantidade": 1,
    "quantidadeEstoque": 0,
    "index": 0
  }
}
```

`POST /carrinhos` → **400** em 79 ms

```bash
curl -s -X POST "http://localhost:3000/carrinhos" -H "Authorization: $TOKEN" -H 'Content-Type: application/json' -d '{"produtos": [{"idProduto": "ITZhaJUSSLkhPS9q", "quantidade": 1}]}'
```

```json
{
  "message": "Produto não possui quantidade suficiente",
  "item": {
    "idProduto": "ITZhaJUSSLkhPS9q",
    "quantidade": 1,
    "quantidadeEstoque": 0,
    "index": 0
  }
}
```

`GET /produtos/ITZhaJUSSLkhPS9q` → **200** em 4 ms

```bash
curl -s -X GET "http://localhost:3000/produtos/ITZhaJUSSLkhPS9q"
```

```json
{
  "nome": "Ultimo item 0 1796081982",
  "preco": 100,
  "descricao": "evidência",
  "quantidade": 0,
  "_id": "ITZhaJUSSLkhPS9q"
}
```

`GET /produtos/fsZxZHzA6zO0A8zH` → **200** em 15 ms

```bash
curl -s -X GET "http://localhost:3000/produtos/fsZxZHzA6zO0A8zH"
```

```json
{
  "nome": "Ultimo item 1 1796081982",
  "preco": 100,
  "descricao": "evidência",
  "quantidade": 0,
  "_id": "fsZxZHzA6zO0A8zH"
}
```

`GET /produtos/UuVyGJcIJouQzf0F` → **200** em 5 ms

```bash
curl -s -X GET "http://localhost:3000/produtos/UuVyGJcIJouQzf0F"
```

```json
{
  "nome": "Ultimo item 2 1796081982",
  "preco": 100,
  "descricao": "evidência",
  "quantidade": 0,
  "_id": "UuVyGJcIJouQzf0F"
}
```

`GET /produtos/Z7BUSCUsPNEO1rFq` → **200** em 5 ms

```bash
curl -s -X GET "http://localhost:3000/produtos/Z7BUSCUsPNEO1rFq"
```

```json
{
  "nome": "Ultimo item 3 1796081982",
  "preco": 100,
  "descricao": "evidência",
  "quantidade": 0,
  "_id": "Z7BUSCUsPNEO1rFq"
}
```

`GET /produtos/l3zo69UEXvDtai1j` → **200** em 4 ms

```bash
curl -s -X GET "http://localhost:3000/produtos/l3zo69UEXvDtai1j"
```

```json
{
  "nome": "Ultimo item 4 1796081982",
  "preco": 100,
  "descricao": "evidência",
  "quantidade": 0,
  "_id": "l3zo69UEXvDtai1j"
}
```


## CT-037

**Preço alterado depois não muda o carrinho aberto**

- Esperado: O carrinho guarda o preço da hora da compra (50), mesmo depois do produto ir para 999
- Obtido: precoUnitario 50, precoTotal 50
- Resultado: **Passou**

`POST /carrinhos` → **201** em 18 ms

```bash
curl -s -X POST "http://localhost:3000/carrinhos" -H "Authorization: $TOKEN" -H 'Content-Type: application/json' -d '{"produtos": [{"idProduto": "NucCy7ITgr2SDwGD", "quantidade": 1}]}'
```

```json
{
  "message": "Cadastro realizado com sucesso",
  "_id": "Ief1HZEQFQQxb5Ix"
}
```

`PUT /produtos/NucCy7ITgr2SDwGD` → **200** em 29 ms

```bash
curl -s -X PUT "http://localhost:3000/produtos/NucCy7ITgr2SDwGD" -H "Authorization: $TOKEN" -H 'Content-Type: application/json' -d '{"nome": "Mouse preco 1796081982", "preco": 999, "descricao": "evidência", "quantidade": 9}'
```

```json
{
  "message": "Registro alterado com sucesso"
}
```

`GET /carrinhos/Ief1HZEQFQQxb5Ix` → **200** em 29 ms

```bash
curl -s -X GET "http://localhost:3000/carrinhos/Ief1HZEQFQQxb5Ix"
```

```json
{
  "produtos": [
    {
      "idProduto": "NucCy7ITgr2SDwGD",
      "quantidade": 1,
      "precoUnitario": 50
    }
  ],
  "precoTotal": 50,
  "quantidadeTotal": 1,
  "idUsuario": "4iO41aXdAO6zRndW",
  "_id": "Ief1HZEQFQQxb5Ix"
}
```


## CT-044

**Swagger em português descreve o PUT /produtos corretamente**

- Esperado: A descrição fala em "produto" com o ID informado, como em inglês e espanhol
- Obtido: pt-BR: "Caso não seja encontrado usuário com o ID informado é realizado novo cadastro ao invés de alteração."
- Resultado: **Falhou**

`GET /swagger.json?lang=pt-BR` → **200** em 6 ms

```bash
curl -s -X GET "http://localhost:3000/swagger.json?lang=pt-BR"
```

```json
{
  "paths./produtos/{_id}.put.description": "Não é permitido cadastrar produto com nome já utilizado.\nCaso não seja encontrado usuário com o ID informado é realizado novo cadastro ao invés de alteração."
}
```

`GET /swagger.json?lang=en` → **200** em 27 ms

```bash
curl -s -X GET "http://localhost:3000/swagger.json?lang=en"
```

```json
{
  "paths./produtos/{_id}.put.description": "It is not allowed to register a product with a name already in use.\nIf no product is found with the given ID, a new record is created instead of an update."
}
```

`GET /swagger.json?lang=es` → **200** em 7 ms

```bash
curl -s -X GET "http://localhost:3000/swagger.json?lang=es"
```

```json
{
  "paths./produtos/{_id}.put.description": "No se permite registrar un producto con un nombre ya utilizado.\nSi no se encuentra un producto con el ID informado, se crea un nuevo registro en lugar de una modificación."
}
```


## EXP-01

**PUT /usuarios sem token promove cliente a administrador**

- Esperado: Registro do comportamento: a rota de usuários não pede token
- Obtido: PUT sem token: 200; depois o ex-cliente cadastrou produto: 201
- Resultado: **Registrado**

`PUT /usuarios/oYEn7eScHR0n4884` → **200** em 15 ms

```bash
curl -s -X PUT "http://localhost:3000/usuarios/oYEn7eScHR0n4884" -H 'Content-Type: application/json' -d '{"nome": "promovido", "email": "promovido.1796081982@qa.dev", "password": "senha123", "administrador": "true"}'
```

```json
{
  "message": "Registro alterado com sucesso"
}
```

`POST /login` → **200** em 15 ms

```bash
curl -s -X POST "http://localhost:3000/login" -H 'Content-Type: application/json' -d '{"email": "promovido.1796081982@qa.dev", "password": "senha123"}'
```

```json
{
  "message": "Login realizado com sucesso",
  "authorization": "Bearer <token>"
}
```

`POST /produtos` → **201** em 18 ms

```bash
curl -s -X POST "http://localhost:3000/produtos" -H "Authorization: $TOKEN" -H 'Content-Type: application/json' -d '{"nome": "Produto do promovido 1796081982", "preco": 1, "descricao": "x", "quantidade": 1}'
```

```json
{
  "message": "Cadastro realizado com sucesso",
  "_id": "2k6L9pRwuLdjK5GX"
}
```


## EXP-02

**Ajuste de estoque com carrinho aberto e depois cancelado**

- Esperado: Pergunta para o PO: o estoque final deveria ser 10 ou 13?
- Obtido: estoque com o carrinho aberto 7; admin acertou para 10; depois do cancelamento 13
- Resultado: **Registrado**

`POST /carrinhos` → **201** em 33 ms

```bash
curl -s -X POST "http://localhost:3000/carrinhos" -H "Authorization: $TOKEN" -H 'Content-Type: application/json' -d '{"produtos": [{"idProduto": "prboICQOR7W63Qfr", "quantidade": 3}]}'
```

```json
{
  "message": "Cadastro realizado com sucesso",
  "_id": "fVUsKZFY1eJG34Vq"
}
```

`GET /produtos/prboICQOR7W63Qfr` → **200** em 26 ms

```bash
curl -s -X GET "http://localhost:3000/produtos/prboICQOR7W63Qfr"
```

```json
{
  "nome": "Mouse inventario 1796081982",
  "preco": 50,
  "descricao": "evidência",
  "quantidade": 7,
  "_id": "prboICQOR7W63Qfr"
}
```

`PUT /produtos/prboICQOR7W63Qfr` → **200** em 9 ms

```bash
curl -s -X PUT "http://localhost:3000/produtos/prboICQOR7W63Qfr" -H "Authorization: $TOKEN" -H 'Content-Type: application/json' -d '{"nome": "Mouse inventario 1796081982", "preco": 50, "descricao": "evidência", "quantidade": 10}'
```

```json
{
  "message": "Registro alterado com sucesso"
}
```

`DELETE /carrinhos/cancelar-compra` → **200** em 23 ms

```bash
curl -s -X DELETE "http://localhost:3000/carrinhos/cancelar-compra" -H "Authorization: $TOKEN"
```

```json
{
  "message": "Registro excluído com sucesso. Estoque dos produtos reabastecido"
}
```

`GET /produtos/prboICQOR7W63Qfr` → **200** em 28 ms

```bash
curl -s -X GET "http://localhost:3000/produtos/prboICQOR7W63Qfr"
```

```json
{
  "nome": "Mouse inventario 1796081982",
  "preco": 50,
  "descricao": "evidência",
  "quantidade": 13,
  "_id": "prboICQOR7W63Qfr"
}
```


## EXP-03

**Número enviado como texto**

- Esperado: Registro do comportamento: preço e quantidade como texto ("10")
- Obtido: 201; gravado como preco=10, quantidade=5
- Resultado: **Registrado**

`POST /produtos` → **201** em 18 ms

```bash
curl -s -X POST "http://localhost:3000/produtos" -H "Authorization: $TOKEN" -H 'Content-Type: application/json' -d '{"nome": "Texto 1796081982", "preco": "10", "descricao": "x", "quantidade": "5"}'
```

```json
{
  "message": "Cadastro realizado com sucesso",
  "_id": "jVeP2RNh7IAeIaTs"
}
```

`GET /produtos/jVeP2RNh7IAeIaTs` → **200** em 28 ms

```bash
curl -s -X GET "http://localhost:3000/produtos/jVeP2RNh7IAeIaTs"
```

```json
{
  "nome": "Texto 1796081982",
  "preco": 10,
  "descricao": "x",
  "quantidade": 5,
  "_id": "jVeP2RNh7IAeIaTs"
}
```


## EXP-04

**Senha de 1 caractere**

- Esperado: Registro do comportamento: não há regra de senha no Swagger
- Obtido: 201: Cadastro realizado com sucesso
- Resultado: **Registrado**

`POST /usuarios` → **201** em 17 ms

```bash
curl -s -X POST "http://localhost:3000/usuarios" -H 'Content-Type: application/json' -d '{"nome": "Senha curta", "email": "senha.1796081982@qa.dev", "password": "1", "administrador": "false"}'
```

```json
{
  "message": "Cadastro realizado com sucesso",
  "_id": "wvZmwRoheMbFIYeJ"
}
```

