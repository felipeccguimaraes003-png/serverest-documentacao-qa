# BUG-001 · Swagger em português fala em "usuário" na rota de editar produto

| Campo | |
|---|---|
| Status | Aberto |
| Severidade | Baixa (texto da documentação; a API funciona) |
| Prioridade | Baixa |
| Regra | RN-19: a documentação descreve cada rota corretamente nos três idiomas |
| Caso de teste | [CT-044](../casos-de-teste.md#ct-044--swagger-em-português-descreve-o-put-produtos-corretamente) |
| Ambiente | ServeRest 3.5.0, imagem Docker `paulogoncalvesbh/serverest:latest`, `http://localhost:3000` |
| Encontrado em | 30/11/2026, lendo o Swagger para montar as regras; confirmado pelo roteiro de evidências |
| Evidência | [evidencias/2026-11-30/avulsos.md#ct-044](../../evidencias/2026-11-30/avulsos.md#ct-044) |

## Resumo

Na rota `PUT /produtos/{_id}`, a descrição em português diz que o cadastro novo acontece quando não é encontrado **usuário** com o ID informado. A rota é de produto. Em inglês e espanhol o texto está certo.

## Passos para reproduzir

1. Suba a ServeRest: `docker run -d -p 3000:3000 paulogoncalvesbh/serverest:latest`
2. Peça o Swagger nos três idiomas e compare a descrição do `PUT /produtos/{_id}`:

```bash
curl -s "http://localhost:3000/swagger.json?lang=pt-BR"
curl -s "http://localhost:3000/swagger.json?lang=en"
curl -s "http://localhost:3000/swagger.json?lang=es"
```

## Esperado

> Caso não seja encontrado **produto** com o ID informado é realizado novo cadastro ao invés de alteração.

## Obtido

| Idioma | Segunda linha de `paths./produtos/{_id}.put.description` |
|---|---|
| pt-BR | Caso não seja encontrado **usuário** com o ID informado é realizado novo cadastro ao invés de alteração. |
| en | If no **product** is found with the given ID, a new record is created instead of an update. |
| es | Si no se encuentra un **producto** con el ID informado, se crea un nuevo registro en lugar de una modificación. |

## Impacto

Quem lê a documentação em português pode achar que o PUT de produto cria um **usuário** quando o ID não existe. É o tipo de dúvida que vira pergunta no canal do time ou teste escrito errado.

## Causa provável

Texto copiado da rota `PUT /usuarios/{_id}`, que tem a mesma frase com "usuário". A chave é `paths.produtosById.put.description` em `src/swagger/translations/pt-BR.js`.

## Sugestão

Trocar "usuário" por "produto" na frase em pt-BR.
