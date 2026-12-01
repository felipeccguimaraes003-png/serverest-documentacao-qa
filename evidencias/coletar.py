"""Roteiro de evidências: reexecuta os casos que não estão nas suítes automáticas.

Cada caso faz as requisições, compara com o resultado esperado e guarda tudo:
método, rota, corpo enviado, status, resposta, tempo e o curl para reproduzir.
Tokens saem mascarados. No final apaga o que criou.

Uso (com a ServeRest no ar em localhost:3000):
    python evidencias/coletar.py
Grava evidencias/<data>/avulsos.json e evidencias/<data>/avulsos.md.
"""

from __future__ import annotations

import json
import sys
import threading
import time
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

BASE = 'http://localhost:3000'
SUFIXO = str(int(time.time()))
SENHA = 'senha123'


class Sessao:
    def __init__(self) -> None:
        self.chamadas: list[dict] = []
        self.gravar = True

    def req(self, metodo: str, rota: str, corpo=None, token: str | None = None) -> tuple[int, object]:
        dados = json.dumps(corpo, ensure_ascii=False).encode() if corpo is not None else None
        r = urllib.request.Request(BASE + rota, data=dados, method=metodo)
        r.add_header('Content-Type', 'application/json')
        if token:
            r.add_header('Authorization', token)
        t0 = time.perf_counter()
        try:
            with urllib.request.urlopen(r, timeout=15) as resp:
                status, texto = resp.status, resp.read().decode()
        except urllib.error.HTTPError as e:
            status, texto = e.code, e.read().decode()
        ms = round((time.perf_counter() - t0) * 1000)
        try:
            resposta = json.loads(texto)
        except ValueError:
            resposta = texto
        if self.gravar:
            self.chamadas.append({
                'metodo': metodo, 'rota': rota, 'corpo': corpo, 'comToken': bool(token),
                'status': status, 'resposta': mascarar(resposta), 'ms': ms,
            })
        return status, resposta


def mascarar(valor):
    if isinstance(valor, dict):
        return {k: ('Bearer <token>' if k == 'authorization' else mascarar(v)) for k, v in valor.items()}
    if isinstance(valor, list):
        return [mascarar(v) for v in valor]
    return valor


def curl(c: dict) -> str:
    partes = [f'curl -s -X {c["metodo"]} "{BASE}{c["rota"]}"']
    if c['comToken']:
        partes.append('-H "Authorization: $TOKEN"')
    if c['corpo'] is not None:
        corpo = json.dumps(c['corpo'], ensure_ascii=False).replace("'", "'\\''")
        partes.append(f"-H 'Content-Type: application/json' -d '{corpo}'")
    return ' '.join(partes)


# ---------- massa de teste ----------
LIXO = {'usuarios': [], 'produtos': [], 'tokensComCarrinho': []}


def novo_usuario(s: Sessao, apelido: str, admin: bool = False, gravar: bool = False) -> dict:
    s.gravar = gravar
    email = f'{apelido}.{SUFIXO}@qa.dev'
    _, u = s.req('POST', '/usuarios', {'nome': apelido, 'email': email, 'password': SENHA, 'administrador': 'true' if admin else 'false'})
    _, l = s.req('POST', '/login', {'email': email, 'password': SENHA})
    s.gravar = True
    LIXO['usuarios'].append(u['_id'])
    return {'id': u['_id'], 'email': email, 'token': l['authorization']}


def novo_produto(s: Sessao, admin: dict, nome: str, quantidade: int, preco: int = 100) -> str:
    s.gravar = False
    _, p = s.req('POST', '/produtos', {'nome': f'{nome} {SUFIXO}', 'preco': preco, 'descricao': 'evidência', 'quantidade': quantidade}, admin['token'])
    s.gravar = True
    LIXO['produtos'].append(p['_id'])
    return p['_id']


# ---------- casos ----------
CASOS = []


def caso(id_, titulo, esperado):
    def registrar(fn):
        CASOS.append((id_, titulo, esperado, fn))
        return fn
    return registrar


@caso('CT-006', 'Token de usuário excluído devolve 401', 'POST /produtos com o token de um admin excluído devolve 401')
def token_de_excluido(s, admin):
    outro = novo_usuario(s, 'adminexcluido', admin=True)
    s.req('DELETE', f'/usuarios/{outro["id"]}')
    st, r = s.req('POST', '/produtos', {'nome': f'Fantasma {SUFIXO}', 'preco': 1, 'descricao': 'x', 'quantidade': 1}, outro['token'])
    return st == 401, f'{st}: {r.get("message")}'


@caso('CT-009', 'Mesmo e-mail com maiúsculas diferentes é recusado', 'O segundo cadastro devolve 400 "Este email já está sendo usado"')
def email_caixa(s, admin):
    email = f'Cliente.{SUFIXO}@QA.dev'
    st1, r1 = s.req('POST', '/usuarios', {'nome': 'Cliente A', 'email': email, 'password': SENHA, 'administrador': 'false'})
    st2, r2 = s.req('POST', '/usuarios', {'nome': 'Cliente B', 'email': email.lower(), 'password': SENHA, 'administrador': 'false'})
    for r in (r1, r2):
        if isinstance(r, dict) and r.get('_id'):
            LIXO['usuarios'].append(r['_id'])
    return st2 == 400, f'primeiro cadastro {st1}, segundo cadastro {st2}: {r2.get("message")}'


@caso('CT-011', 'Nome só com espaços é recusado no cadastro de usuário', '400 "nome não pode ficar em branco", como no cadastro de produto')
def nome_espacos(s, admin):
    st, r = s.req('POST', '/usuarios', {'nome': '   ', 'email': f'espacos.{SUFIXO}@qa.dev', 'password': SENHA, 'administrador': 'false'})
    if isinstance(r, dict) and r.get('_id'):
        LIXO['usuarios'].append(r['_id'])
    stp, rp = s.req('POST', '/produtos', {'nome': '   ', 'preco': 1, 'descricao': 'x', 'quantidade': 1}, admin['token'])
    return st == 400, f'usuário: {st} {r.get("message") or r}; produto: {stp} {rp}'


@caso('CT-012', 'administrador fora de "true" ou "false" é recusado', '400 nos dois envios (booleano true e o texto "sim")')
def admin_formato(s, admin):
    sts = []
    for valor in (True, 'sim'):
        st, r = s.req('POST', '/usuarios', {'nome': 'Adm', 'email': f'adm{len(sts)}.{SUFIXO}@qa.dev', 'password': SENHA, 'administrador': valor})
        sts.append(st)
        if isinstance(r, dict) and r.get('_id'):
            LIXO['usuarios'].append(r['_id'])
    return sts == [400, 400], f'status {sts}'


@caso('CT-023', 'Preço e quantidade decimais são recusados', '400 para preço 10.5 e para quantidade 1.5')
def decimais(s, admin):
    st1, r1 = s.req('POST', '/produtos', {'nome': f'Decimal A {SUFIXO}', 'preco': 10.5, 'descricao': 'x', 'quantidade': 1}, admin['token'])
    st2, r2 = s.req('POST', '/produtos', {'nome': f'Decimal B {SUFIXO}', 'preco': 10, 'descricao': 'x', 'quantidade': 1.5}, admin['token'])
    return (st1, st2) == (400, 400), f'{st1} {r1}; {st2} {r2}'


@caso('CT-025', 'PUT de produto com ID inexistente cria cadastro novo', '201 "Cadastro realizado com sucesso" com um _id novo')
def put_inexistente(s, admin):
    st, r = s.req('PUT', '/produtos/naoexiste1234567', {'nome': f'Criado pelo PUT {SUFIXO}', 'preco': 5, 'descricao': 'x', 'quantidade': 1}, admin['token'])
    if isinstance(r, dict) and r.get('_id'):
        LIXO['produtos'].append(r['_id'])
    return st == 201 and r.get('_id') != 'naoexiste1234567', f'{st}: {r}'


@caso('CT-033', 'Quantidade 0, negativa ou decimal no carrinho é recusada', '400 para 0, -1 e 1.5, e o estoque não muda')
def quantidades_carrinho(s, admin):
    cliente = novo_usuario(s, 'qtd')
    pid = novo_produto(s, admin, 'Teclado qtd', 10)
    sts = [s.req('POST', '/carrinhos', {'produtos': [{'idProduto': pid, 'quantidade': q}]}, cliente['token'])[0] for q in (0, -1, 1.5)]
    _, p = s.req('GET', f'/produtos/{pid}')
    return sts == [400, 400, 400] and p['quantidade'] == 10, f'status {sts}, estoque {p["quantidade"]}'


@caso('CT-037', 'Preço alterado depois não muda o carrinho aberto', 'O carrinho guarda o preço da hora da compra (50), mesmo depois do produto ir para 999')
def preco_congelado(s, admin):
    cliente = novo_usuario(s, 'preco')
    pid = novo_produto(s, admin, 'Mouse preco', 10, preco=50)
    _, c = s.req('POST', '/carrinhos', {'produtos': [{'idProduto': pid, 'quantidade': 1}]}, cliente['token'])
    LIXO['tokensComCarrinho'].append(cliente['token'])
    s.req('PUT', f'/produtos/{pid}', {'nome': f'Mouse preco {SUFIXO}', 'preco': 999, 'descricao': 'evidência', 'quantidade': 9}, admin['token'])
    _, car = s.req('GET', f'/carrinhos/{c["_id"]}')
    return car['precoTotal'] == 50, f'precoUnitario {car["produtos"][0]["precoUnitario"]}, precoTotal {car["precoTotal"]}'


@caso('CT-034', '20 clientes ao mesmo tempo pelo último item: só um leva', 'Em cada rodada, um 201, dezenove 400 e estoque 0')
def corrida(s, admin):
    clientes = [novo_usuario(s, f'corrida{i}') for i in range(20)]
    rodadas = []
    for n in range(5):
        pid = novo_produto(s, admin, f'Ultimo item {n}', 1)
        res = [0] * 20
        largada = threading.Barrier(20)
        s.gravar = n == 0  # grava só a primeira rodada para a evidência não virar um livro

        def comprar(i):
            largada.wait()
            res[i] = s.req('POST', '/carrinhos', {'produtos': [{'idProduto': pid, 'quantidade': 1}]}, clientes[i]['token'])[0]

        ts = [threading.Thread(target=comprar, args=(i,)) for i in range(20)]
        [t.start() for t in ts]
        [t.join() for t in ts]
        s.gravar = True
        _, p = s.req('GET', f'/produtos/{pid}')
        rodadas.append((res.count(201), p['quantidade']))
        s.gravar = False
        for c in clientes:
            s.req('DELETE', '/carrinhos/cancelar-compra', token=c['token'])
        s.gravar = True
    ok = all(r == (1, 0) for r in rodadas)
    return ok, '; '.join(f'rodada {i + 1}: {a} carrinho criado, estoque {e}' for i, (a, e) in enumerate(rodadas))


@caso('CT-044', 'Swagger em português descreve o PUT /produtos corretamente', 'A descrição fala em "produto" com o ID informado, como em inglês e espanhol')
def swagger_pt(s, admin):
    textos = {}
    for lang in ('pt-BR', 'en', 'es'):
        _, doc = s.req('GET', f'/swagger.json?lang={lang}')
        textos[lang] = doc['paths']['/produtos/{_id}']['put']['description'].strip()
    # o JSON inteiro do swagger não precisa ir para a evidência: fica só a descrição
    for c in s.chamadas[-3:]:
        c['resposta'] = {'paths./produtos/{_id}.put.description': textos[c['rota'].split('=')[1]]}
    linha = textos['pt-BR'].splitlines()[1]
    return 'usuário' not in linha, f'pt-BR: "{linha}"'


# ---------- achados da sessão exploratória (não são casos: viram bug ou pergunta) ----------
@caso('EXP-01', 'PUT /usuarios sem token promove cliente a administrador', 'Registro do comportamento: a rota de usuários não pede token')
def promover_sem_token(s, admin):
    cliente = novo_usuario(s, 'promovido')
    st, r = s.req('PUT', f'/usuarios/{cliente["id"]}', {'nome': 'promovido', 'email': cliente['email'], 'password': SENHA, 'administrador': 'true'})
    _, l = s.req('POST', '/login', {'email': cliente['email'], 'password': SENHA})
    stp, rp = s.req('POST', '/produtos', {'nome': f'Produto do promovido {SUFIXO}', 'preco': 1, 'descricao': 'x', 'quantidade': 1}, l['authorization'])
    if isinstance(rp, dict) and rp.get('_id'):
        LIXO['produtos'].append(rp['_id'])
    return None, f'PUT sem token: {st}; depois o ex-cliente cadastrou produto: {stp}'


@caso('EXP-02', 'Ajuste de estoque com carrinho aberto e depois cancelado', 'Pergunta para o PO: o estoque final deveria ser 10 ou 13?')
def inventario(s, admin):
    cliente = novo_usuario(s, 'inventario')
    pid = novo_produto(s, admin, 'Mouse inventario', 10, preco=50)
    s.req('POST', '/carrinhos', {'produtos': [{'idProduto': pid, 'quantidade': 3}]}, cliente['token'])
    _, p1 = s.req('GET', f'/produtos/{pid}')
    s.req('PUT', f'/produtos/{pid}', {'nome': f'Mouse inventario {SUFIXO}', 'preco': 50, 'descricao': 'evidência', 'quantidade': 10}, admin['token'])
    s.req('DELETE', '/carrinhos/cancelar-compra', token=cliente['token'])
    _, p2 = s.req('GET', f'/produtos/{pid}')
    return None, f'estoque com o carrinho aberto {p1["quantidade"]}; admin acertou para 10; depois do cancelamento {p2["quantidade"]}'


@caso('EXP-03', 'Número enviado como texto', 'Registro do comportamento: preço e quantidade como texto ("10")')
def numero_texto(s, admin):
    st, r = s.req('POST', '/produtos', {'nome': f'Texto {SUFIXO}', 'preco': '10', 'descricao': 'x', 'quantidade': '5'}, admin['token'])
    if isinstance(r, dict) and r.get('_id'):
        LIXO['produtos'].append(r['_id'])
        _, p = s.req('GET', f'/produtos/{r["_id"]}')
        return None, f'{st}; gravado como preco={p["preco"]!r}, quantidade={p["quantidade"]!r}'
    return None, f'{st}: {r}'


@caso('EXP-04', 'Senha de 1 caractere', 'Registro do comportamento: não há regra de senha no Swagger')
def senha_curta(s, admin):
    st, r = s.req('POST', '/usuarios', {'nome': 'Senha curta', 'email': f'senha.{SUFIXO}@qa.dev', 'password': '1', 'administrador': 'false'})
    if isinstance(r, dict) and r.get('_id'):
        LIXO['usuarios'].append(r['_id'])
    return None, f'{st}: {r.get("message") if isinstance(r, dict) else r}'


# ---------- execução ----------
def faxina(s: Sessao, admin: dict) -> None:
    s.gravar = False
    for t in LIXO['tokensComCarrinho']:
        s.req('DELETE', '/carrinhos/cancelar-compra', token=t)
    for pid in LIXO['produtos']:
        s.req('DELETE', f'/produtos/{pid}', token=admin['token'])
    for uid in LIXO['usuarios']:
        s.req('DELETE', f'/usuarios/{uid}')


def markdown(saida: dict) -> str:
    linhas = [
        f'# Evidências dos casos avulsos · {saida["data"]}',
        '',
        f'Gerado por `evidencias/coletar.py` contra a ServeRest {saida["versaoApi"]} em `{BASE}`.',
        'Tokens mascarados: para repetir um curl com token, faça login e exporte `TOKEN` com o valor de `authorization`.',
        '',
        '| Caso | Resultado | Obtido |',
        '|---|---|---|',
    ]
    for c in saida['casos']:
        linhas.append(f'| [{c["id"]}](#{c["id"].lower()}) | {c["resultado"]} | {c["obtido"].replace("|", "/")} |')
    for c in saida['casos']:
        linhas += ['', f'## {c["id"]}', '', f'**{c["titulo"]}**', '', f'- Esperado: {c["esperado"]}', f'- Obtido: {c["obtido"]}', f'- Resultado: **{c["resultado"]}**', '']
        for ch in c['chamadas']:
            linhas += [
                f'`{ch["metodo"]} {ch["rota"]}` → **{ch["status"]}** em {ch["ms"]} ms',
                '',
                '```bash',
                curl(ch),
                '```',
                '',
                '```json',
                json.dumps(ch['resposta'], ensure_ascii=False, indent=2),
                '```',
                '',
            ]
    return '\n'.join(linhas) + '\n'


def main() -> int:
    s = Sessao()
    try:
        _, info = Sessao().req('GET', '/swagger.json')
    except OSError:
        print(f'A ServeRest não respondeu em {BASE}. Suba o container antes.', file=sys.stderr)
        return 1
    admin = novo_usuario(s, 'adminevidencias', admin=True)
    saida = {
        'data': datetime.now().astimezone().strftime('%Y-%m-%d'),
        'executadoEm': datetime.now(timezone.utc).isoformat(timespec='seconds').replace('+00:00', 'Z'),
        'versaoApi': info.get('info', {}).get('version', '?'),
        'casos': [],
    }
    for id_, titulo, esperado, fn in CASOS:
        s.chamadas = []
        passou, obtido = fn(s, admin)
        resultado = 'Registrado' if passou is None else 'Passou' if passou else 'Falhou'
        saida['casos'].append({'id': id_, 'titulo': titulo, 'esperado': esperado, 'obtido': obtido, 'resultado': resultado, 'chamadas': s.chamadas})
        print(f'{id_:7} {resultado:10} {obtido}')
    faxina(s, admin)
    saida['casos'].sort(key=lambda c: (c['id'].startswith('EXP'), c['id']))

    pasta = Path(__file__).parent / saida['data']
    pasta.mkdir(exist_ok=True)
    (pasta / 'avulsos.json').write_text(json.dumps(saida, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    (pasta / 'avulsos.md').write_text(markdown(saida), encoding='utf-8')
    print(f'\nEvidências em {pasta}')
    return 0


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    sys.exit(main())
