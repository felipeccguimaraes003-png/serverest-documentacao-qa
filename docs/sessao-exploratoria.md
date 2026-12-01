# Sessão exploratória · estoque, cadastro e o que ninguém roteirizou

| | |
|---|---|
| Data | 30/11/2026 |
| Testador | Felipe Guimarães |
| Ambiente | ServeRest 3.5.0 em Docker, `http://localhost:3000` |
| Ferramentas | Requisições pelo terminal (Python), Swagger da própria API |
| Evidências | [evidencias/2026-11-30/avulsos.md](../evidencias/2026-11-30/avulsos.md) |

## Missão

> Explorar **o estoque e os cadastros** com **compras simultâneas, edições no meio da compra e dados no limite**, para descobrir **onde a loja deixa o saldo ou o cadastro inconsistente**.

As suítes do pytest e do Newman já cobrem o caminho feliz e as recusas documentadas. Aqui a ideia era fazer o que um cliente apressado, um admin distraído ou dois clientes ao mesmo tempo fariam.

## O que eu tentei

1. **Corrida pelo último item.** Um produto com 1 no estoque e 20 clientes logados disparando `POST /carrinhos` no mesmo instante (uma barreira segura todas as threads e solta juntas). Repeti 5 vezes.
2. **Quantidades estranhas no carrinho:** 0, -1, 1.5, `"2"` (texto) e `null`.
3. **Campos do produto no limite:** preço 0, 10.5, -1, 10<sup>16</sup>, texto `"10"`; quantidade 1.5 e -1; nome só com espaços.
4. **Cadastro de usuário:** o mesmo e-mail com maiúsculas diferentes, senha de 1 caractere, nome só com espaços, administrador como booleano.
5. **Mexer no produto com carrinho aberto:** mudar o preço; mudar o estoque (como num inventário) e depois cancelar a compra.
6. **Permissões fora do caminho:** editar usuário sem token; usar o token de um admin que acabou de ser excluído.
7. **Ler o Swagger nos três idiomas**, rota por rota, comparando com o que a API faz.

## Achados

| ID | O que aconteceu | Classificação | Para onde foi |
|---|---|---|---|
| — | 20 clientes, 1 item, 5 rodadas: sempre **um** carrinho criado e estoque 0. Nunca negativo | ✔ OK | Virou o caso [CT-034](casos-de-teste.md#ct-034--20-clientes-ao-mesmo-tempo-pelo-último-item-só-um-leva) |
| — | Preço do produto mudou de 50 para 999 com o carrinho aberto: o carrinho manteve 50 | ✔ OK | Virou o caso CT-037 |
| — | Quantidade 0, -1 e 1.5 no carrinho: 400 e o estoque não mexe | ✔ OK | Virou o caso CT-033 |
| — | Token de admin excluído: 401 na hora | ✔ OK | Virou o caso CT-006 |
| — | `Cliente@QA.dev` e `cliente@qa.dev` viram duas contas | ✕ Bug | [BUG-002](bugs/BUG-002-email-maiusculas-duplica-cadastro.md) |
| — | Usuário com nome `"   "` é aceito; produto com o mesmo nome é recusado | ✕ Bug | [BUG-003](bugs/BUG-003-nome-usuario-em-branco.md) |
| — | Swagger em português fala em "usuário" no PUT de produto | ✕ Bug (documentação) | [BUG-001](bugs/BUG-001-swagger-put-produtos.md) |
| EXP-01 | Sem token, editei um cliente para `administrador: "true"` e ele cadastrou produto | Risco (por projeto) | [BUG-004](bugs/BUG-004-promover-admin-sem-token.md), fechado; risco R-04 no plano |
| EXP-02 | Estoque 10, carrinho com 3 (fica 7), admin acerta para 10, cliente cancela: **13** | ? Pergunta para o PO | Abaixo; risco R-05 no plano |
| EXP-03 | Preço e quantidade enviados como texto (`"10"`, `"5"`) são aceitos e gravados como número | Observação | Contrato mais tolerante do que o Swagger diz (ele pede inteiro). Não quebra nada; anotado |
| EXP-04 | Senha de 1 caractere é aceita | Observação | O Swagger não tem regra de senha. Sugestão de melhoria, não bug |

## Pergunta para o PO

**Quando o admin ajusta o estoque de um produto que está num carrinho aberto, o número que ele digita é o estoque disponível ou o estoque físico?**

O que aconteceu (evidência EXP-02):

| Momento | Estoque |
|---|---|
| Produto cadastrado | 10 |
| Cliente monta carrinho com 3 | 7 |
| Admin faz inventário e grava 10 | 10 |
| Cliente cancela a compra | **13** |

Se o admin contou 10 na prateleira (estoque físico, com os 3 reservados dentro), o certo no final seria 10, e a loja agora "tem" 3 teclados que não existem. Se ele quis dizer 10 disponíveis além dos reservados, 13 está certo.

Não abri como bug porque o Swagger não define o que o campo `quantidade` significa nesse caso. É exatamente o tipo de dúvida que, num ERP, aparece no fechamento do mês: o saldo do sistema não bate com o da prateleira e ninguém sabe dizer quando divergiu. Melhor decidir a regra antes.

## Lições da sessão

- A validação de tipo da API é boa: decimais, negativos e zero são recusados com mensagens claras. A mesma clareza falta entre módulos (o nome em branco é tratado diferente em usuário e produto).
- Concorrência estava no topo da minha lista de medo e passou limpa. Ficou como caso fixo no roteiro, porque concorrência que passa hoje pode quebrar amanhã.
- Ler a documentação nos três idiomas achou um bug que nenhum teste automático acharia.
