# Matriz de rastreabilidade

> Arquivo gerado por `tools/gerar_documentos.py`. Edite as planilhas em `dados/`, não este arquivo.

Cada regra do Swagger, os casos que a cobrem, onde cada caso roda e os bugs encontrados. O resultado ao vivo das suítes automáticas está nas páginas do [pytest](https://felipeccguimaraes003-png.github.io/serverest-testes-api-pytest/) e do [Newman](https://felipeccguimaraes003-png.github.io/serverest-postman-newman/); a [página deste projeto](https://felipeccguimaraes003-png.github.io/serverest-documentacao-qa/) junta tudo e diz se pode liberar.

| Regra | Módulo | Casos | pytest | Newman | Roteiro de evidências | Bugs |
|---|---|---|---|---|---|---|
| **RN-01** Login com e-mail e senha cadastrados devolve um token Bearer válido por 10 minutos | Login | CT-001 | SR-AUTH-001 | PN-LOJA-002, PN-CLI-003 | — | — |
| **RN-02** Login com e-mail ou senha incorretos devolve 401 | Login | CT-002, CT-003 | SR-AUTH-002, SR-AUTH-003 | PN-CLI-002 | — | — |
| **RN-03** Rotas protegidas recusam token ausente, inválido, expirado ou de usuário excluído (401) | Login | CT-004, CT-005, CT-006 | SR-AUTH-004, SR-AUTH-005 | — | CT-006 ✔ | — |
| **RN-04** Não é permitido cadastrar usuário com e-mail já utilizado | Usuários | CT-008, CT-009 | SR-USER-002 | — | CT-009 ✕ | [BUG-002](bugs/BUG-002-email-maiusculas-duplica-cadastro.md) |
| **RN-05** Cadastro de usuário exige nome, e-mail válido, senha e administrador "true" ou "false"; ID no formato certo | Usuários | CT-007, CT-010, CT-011, CT-012, CT-013 | SR-USER-001, SR-CONT-005, SR-USER-005 | PN-LOJA-001, PN-CLI-001 | CT-011 ✕, CT-012 ✔ | [BUG-003](bugs/BUG-003-nome-usuario-em-branco.md) |
| **RN-06** PUT de usuário com ID inexistente faz cadastro novo em vez de alteração | Usuários | CT-014 | SR-USER-003 | — | — | — |
| **RN-07** Não é permitido excluir usuário com carrinho | Usuários | CT-015, CT-016 | SR-USER-004 | PN-FIM-003, PN-FIM-004, PN-FIM-005 | — | — |
| **RN-08** Só administrador cadastra, edita e exclui produtos (403 para quem não é) | Produtos | CT-017, CT-018, CT-019 | SR-PROD-001, SR-PROD-002, SR-PROD-006 | PN-LOJA-003, PN-LOJA-004, PN-CLI-004 | — | — |
| **RN-09** Não é permitido cadastrar produto com nome já utilizado | Produtos | CT-020 | SR-PROD-003 | — | — | — |
| **RN-10** Produto exige nome, preço inteiro maior que zero e quantidade inteira maior ou igual a zero | Produtos | CT-021, CT-022, CT-023 | SR-CONT-006, SR-CONT-007 | — | CT-023 ✔ | — |
| **RN-11** PUT de produto altera o cadastro; com ID inexistente faz cadastro novo | Produtos | CT-024, CT-025 | SR-PROD-004 | — | CT-025 ✔ | — |
| **RN-12** Não é permitido excluir produto que faz parte de carrinho | Produtos | CT-026, CT-027 | SR-PROD-005 | PN-FIM-002 | — | — |
| **RN-13** Carrinho exige token e cada usuário só pode ter um carrinho | Carrinho e estoque | CT-028, CT-029 | SR-CART-005 | PN-CLI-005, PN-COMP-005 | — | — |
| **RN-14** Itens do carrinho: sem produto repetido, produto existente, quantidade inteira positiva e até o estoque | Carrinho e estoque | CT-030, CT-031, CT-032, CT-033, CT-034 | SR-CART-006, SR-CART-007, SR-CART-004 | PN-VOLTA-005 | CT-033 ✔, CT-034 ✔ | — |
| **RN-15** Cadastrar carrinho baixa o estoque de cada produto e calcula o total | Carrinho e estoque | CT-035, CT-036, CT-037 | SR-CART-001 | PN-COMP-001, PN-COMP-002, PN-COMP-003, PN-VOLTA-001, PN-VOLTA-002, PN-COMP-004 | CT-037 ✔ | — |
| **RN-16** Concluir compra exclui o carrinho e mantém a baixa do estoque | Carrinho e estoque | CT-038 | SR-CART-003 | PN-COMP-006, PN-COMP-007 | — | — |
| **RN-17** Cancelar compra exclui o carrinho e devolve o estoque | Carrinho e estoque | CT-039 | SR-CART-002 | PN-VOLTA-003, PN-VOLTA-004 | — | — |
| **RN-18** As respostas seguem o contrato publicado (campos e tipos) | Contrato e documentação | CT-040, CT-041, CT-042, CT-043 | SR-CONT-001, SR-CONT-002, SR-CONT-003, SR-CONT-004 | PN-FIM-001 | — | — |
| **RN-19** A documentação (Swagger) descreve cada rota corretamente nos três idiomas | Contrato e documentação | CT-044 | — | — | CT-044 ✕ | [BUG-001](bugs/BUG-001-swagger-put-produtos.md) |

## Leitura rápida

- 19 regras, todas com pelo menos um caso.
- 18 regras têm automação. Só no roteiro de evidências: RN-19.
- Evidências dos casos avulsos: [2026-11-30](../evidencias/2026-11-30/avulsos.md).
- [BUG-004](bugs/BUG-004-promover-admin-sem-token.md) não tem regra no Swagger: veio da [sessão exploratória](sessao-exploratoria.md).
