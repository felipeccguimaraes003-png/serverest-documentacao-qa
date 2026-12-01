"""Gera os documentos derivados das planilhas em dados/.

Fonte (editada à mão):  dados/regras.csv, dados/casos.csv, dados/bugs.csv
                        evidencias/<data mais recente>/avulsos.json (gerado por evidencias/coletar.py)
Gerados (não editar):   docs/casos-de-teste.md
                        docs/matriz-de-rastreabilidade.md
                        site/dados/homologacao.json

Uso:
    python tools/gerar_documentos.py              grava os arquivos
    python tools/gerar_documentos.py --conferir   falha se algum gerado estiver desatualizado
    python tools/gerar_documentos.py --rodadas    também confere a rastreabilidade contra as
                                                  rodadas publicadas do pytest e do Newman
"""

from __future__ import annotations

import argparse
import csv
import json
import sys
import urllib.request
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
USUARIO = 'felipeccguimaraes003-png'
REPO = 'serverest-documentacao-qa'
BLOB = f'https://github.com/{USUARIO}/{REPO}/blob/main'

SUITES = {
    'SR': {
        'nome': 'pytest',
        'repo': f'https://github.com/{USUARIO}/serverest-testes-api-pytest',
        'resultado': f'https://{USUARIO}.github.io/serverest-testes-api-pytest/resultado.json',
        'pagina': f'https://{USUARIO}.github.io/serverest-testes-api-pytest/',
    },
    'PN': {
        'nome': 'Newman',
        'repo': f'https://github.com/{USUARIO}/serverest-postman-newman',
        'resultado': f'https://{USUARIO}.github.io/serverest-postman-newman/resultado.json',
        'pagina': f'https://{USUARIO}.github.io/serverest-postman-newman/',
    },
}
PRIORIDADES = ['Crítica', 'Alta', 'Média', 'Baixa']


def ler_csv(nome: str) -> list[dict]:
    with open(RAIZ / 'dados' / nome, encoding='utf-8', newline='') as f:
        return list(csv.DictReader(f))


def lista(campo: str) -> list[str]:
    return [x.strip() for x in campo.split(';') if x.strip()]


def suite_de(id_auto: str) -> str:
    return id_auto.split('-')[0]


def evidencias_mais_recentes() -> tuple[str, dict]:
    pastas = sorted(p for p in (RAIZ / 'evidencias').iterdir() if p.is_dir() and (p / 'avulsos.json').exists())
    if not pastas:
        raise SystemExit('Nenhuma evidência encontrada. Rode: python evidencias/coletar.py')
    pasta = pastas[-1]
    return pasta.name, json.loads((pasta / 'avulsos.json').read_text(encoding='utf-8'))


# ---------- conferências ----------
def conferir_dados(regras, casos, bugs, avulsos) -> list[str]:
    erros = []
    ids_regras = {r['id'] for r in regras}
    ids_casos = [c['id'] for c in casos]
    if len(ids_casos) != len(set(ids_casos)):
        erros.append('há ID de caso repetido em dados/casos.csv')
    for c in casos:
        if c['regra'] not in ids_regras:
            erros.append(f'{c["id"]}: regra {c["regra"]} não existe')
        if c['prioridade'] not in PRIORIDADES:
            erros.append(f'{c["id"]}: prioridade "{c["prioridade"]}" fora de {PRIORIDADES}')
        if not lista(c['automacao']) and c['execucao'] != 'Avulso':
            erros.append(f'{c["id"]}: sem automação e sem execução avulsa')
        if c['execucao'] == 'Avulso' and c['id'] not in avulsos:
            erros.append(f'{c["id"]}: marcado como avulso, mas não está nas evidências')
        if c['bug'] and c['bug'] not in {b['id'] for b in bugs}:
            erros.append(f'{c["id"]}: bug {c["bug"]} não existe em dados/bugs.csv')
    for r in regras:
        if not any(c['regra'] == r['id'] for c in casos):
            erros.append(f'{r["id"]}: regra sem nenhum caso')
    for b in bugs:
        if not (RAIZ / 'docs' / 'bugs' / b['arquivo']).exists():
            erros.append(f'{b["id"]}: arquivo docs/bugs/{b["arquivo"]} não existe')
    auto = [a for c in casos for a in lista(c['automacao'])]
    if len(auto) != len(set(auto)):
        erros.append('algum teste automático aparece em mais de um caso')
    return erros


def conferir_rodadas(casos) -> list[str]:
    """Cada teste das rodadas publicadas precisa estar ligado a um caso, e vice-versa."""
    erros = []
    ligados = {a for c in casos for a in lista(c['automacao'])}
    for prefixo, s in SUITES.items():
        try:
            with urllib.request.urlopen(s['resultado'], timeout=20) as r:
                dados = json.load(r)
        except OSError as e:
            erros.append(f'não consegui ler a rodada do {s["nome"]}: {e}')
            continue
        publicados = {t['id'] for t in dados['testes']}
        do_prefixo = {a for a in ligados if suite_de(a) == prefixo}
        for falta in sorted(publicados - do_prefixo):
            erros.append(f'{falta} ({s["nome"]}) não está ligado a nenhum caso')
        for sobra in sorted(do_prefixo - publicados):
            erros.append(f'{sobra} está em dados/casos.csv, mas não existe na rodada publicada do {s["nome"]}')
        print(f'{s["nome"]}: {len(publicados)} testes na rodada publicada')
    return erros


# ---------- markdown ----------
def esc(t: str) -> str:
    return t.replace('|', '\\|')


def link_bug(bug_id: str, bugs_por_id: dict) -> str:
    if not bug_id:
        return ''
    return f'[{bug_id}](bugs/{bugs_por_id[bug_id]["arquivo"]})'


def md_casos(regras, casos, bugs_por_id, data_ev, avulsos) -> str:
    por_modulo: dict[str, list] = {}
    regra_mod = {r['id']: r['modulo'] for r in regras}
    for c in casos:
        por_modulo.setdefault(regra_mod[c['regra']], []).append(c)
    total = len(casos)
    conta = lambda f: sum(1 for c in casos if f(c))
    linhas = [
        '# Casos de teste',
        '',
        '> Arquivo gerado por `tools/gerar_documentos.py` a partir de `dados/casos.csv`. Edite a planilha, não este arquivo.',
        '',
        f'{total} casos para {len(regras)} regras do Swagger da ServeRest. '
        f'{conta(lambda c: lista(c["automacao"]))} estão automatizados (pytest, Newman ou os dois) e '
        f'{conta(lambda c: c["execucao"] == "Avulso")} são executados pelo roteiro de evidências '
        f'(`evidencias/coletar.py`), que guarda requisição, resposta e curl de cada passo.',
        '',
        '| Prioridade | Casos |',
        '|---|---|',
        *[f'| {p} | {conta(lambda c, p=p: c["prioridade"] == p)} |' for p in PRIORIDADES],
        '',
        'Os IDs `SR-*` são testes do [projeto pytest](' + SUITES['SR']['repo'] + ') e os `PN-*`, requisições da [coleção do Postman](' + SUITES['PN']['repo'] + ').',
    ]
    for modulo, lista_casos in por_modulo.items():
        linhas += ['', f'## {modulo}', '']
        for c in lista_casos:
            auto = lista(c['automacao'])
            if c['execucao'] == 'Avulso':
                a = avulsos[c['id']]
                execucao = f'roteiro de evidências: **{a["resultado"]}** em {data_ev} ([evidência](../evidencias/{data_ev}/avulsos.md#{c["id"].lower()}))'
            else:
                execucao = ', '.join(f'`{x}`' for x in auto)
            linhas += [
                f'### {c["id"]} · {c["titulo"]}',
                '',
                '| Campo | |',
                '|---|---|',
                f'| Regra | {c["regra"]} |',
                f'| Tipo | {c["tipo"]} |',
                f'| Prioridade | {c["prioridade"]} |',
                f'| Pré-condição | {esc(c["precondicao"])} |',
                f'| Passos | {esc(c["passos"])} |',
                f'| Resultado esperado | {esc(c["esperado"])} |',
                f'| Execução | {execucao} |',
            ]
            if c['bug']:
                linhas.append(f'| Bug | {link_bug(c["bug"], bugs_por_id)} |')
            linhas.append('')
    return '\n'.join(linhas).rstrip() + '\n'


def md_matriz(regras, casos, bugs, bugs_por_id, data_ev, avulsos) -> str:
    linhas = [
        '# Matriz de rastreabilidade',
        '',
        '> Arquivo gerado por `tools/gerar_documentos.py`. Edite as planilhas em `dados/`, não este arquivo.',
        '',
        'Cada regra do Swagger, os casos que a cobrem, onde cada caso roda e os bugs encontrados. '
        f'O resultado ao vivo das suítes automáticas está nas páginas do [pytest]({SUITES["SR"]["pagina"]}) e do [Newman]({SUITES["PN"]["pagina"]}); '
        f'a [página deste projeto](https://{USUARIO}.github.io/{REPO}/) junta tudo e diz se pode liberar.',
        '',
        '| Regra | Módulo | Casos | pytest | Newman | Roteiro de evidências | Bugs |',
        '|---|---|---|---|---|---|---|',
    ]
    for r in regras:
        cs = [c for c in casos if c['regra'] == r['id']]
        sr = [a for c in cs for a in lista(c['automacao']) if suite_de(a) == 'SR']
        pn = [a for c in cs for a in lista(c['automacao']) if suite_de(a) == 'PN']
        av = [f'{c["id"]} {"✔" if avulsos[c["id"]]["resultado"] == "Passou" else "✕"}' for c in cs if c['execucao'] == 'Avulso']
        bs = sorted({c['bug'] for c in cs if c['bug']} | {b['id'] for b in bugs if b['regra'] == r['id']})
        linhas.append(
            f'| **{r["id"]}** {esc(r["regra"])} | {r["modulo"]} | {", ".join(c["id"] for c in cs)} | '
            f'{", ".join(sr) or "—"} | {", ".join(pn) or "—"} | {", ".join(av) or "—"} | '
            f'{", ".join(link_bug(b, bugs_por_id) for b in bs) or "—"} |'
        )
    cobertas = {
        'auto': sum(1 for r in regras if any(lista(c['automacao']) for c in casos if c['regra'] == r['id'])),
        'so_avulso': [r['id'] for r in regras if not any(lista(c['automacao']) for c in casos if c['regra'] == r['id'])],
    }
    fora = [b for b in bugs if b['regra'] == '—']
    linhas += [
        '',
        '## Leitura rápida',
        '',
        f'- {len(regras)} regras, todas com pelo menos um caso.',
        f'- {cobertas["auto"]} regras têm automação. ' + (f'Só no roteiro de evidências: {", ".join(cobertas["so_avulso"])}.' if cobertas['so_avulso'] else ''),
        f'- Evidências dos casos avulsos: [{data_ev}](../evidencias/{data_ev}/avulsos.md).',
    ]
    for b in fora:
        linhas.append(f'- {link_bug(b["id"], bugs_por_id)} não tem regra no Swagger: veio da [sessão exploratória](sessao-exploratoria.md).')
    return '\n'.join(linhas).rstrip() + '\n'


# ---------- JSON da página ----------
def json_site(regras, casos, bugs, data_ev, ev) -> str:
    avulsos = {c['id']: c for c in ev['casos']}
    dados = {
        'schema': 1,
        'geradoDe': 'dados/*.csv e evidencias/',
        'evidencias': {
            'data': data_ev,
            'executadoEm': ev['executadoEm'],
            'versaoApi': ev['versaoApi'],
            'url': f'{BLOB}/evidencias/{data_ev}/avulsos.md',
        },
        'suites': {p: {k: s[k] for k in ('nome', 'resultado', 'pagina', 'repo')} for p, s in SUITES.items()},
        'regras': regras,
        'casos': [
            {
                'id': c['id'], 'regra': c['regra'], 'titulo': c['titulo'], 'tipo': c['tipo'], 'prioridade': c['prioridade'],
                'esperado': c['esperado'], 'automacao': lista(c['automacao']), 'bug': c['bug'] or None,
                'avulso': (
                    {'resultado': avulsos[c['id']]['resultado'], 'obtido': avulsos[c['id']]['obtido'],
                     'chamadas': [{k: ch[k] for k in ('metodo', 'rota', 'status', 'ms')} for ch in avulsos[c['id']]['chamadas']]}
                    if c['execucao'] == 'Avulso' else None
                ),
            }
            for c in casos
        ],
        'bugs': [{**b, 'url': f'{BLOB}/docs/bugs/{b["arquivo"]}'} for b in bugs],
        'achados': [
            {'id': c['id'], 'titulo': c['titulo'], 'obtido': c['obtido']} for c in ev['casos'] if c['id'].startswith('EXP')
        ],
    }
    return json.dumps(dados, ensure_ascii=False, indent=1) + '\n'


def main() -> int:
    sys.stdout.reconfigure(encoding='utf-8')
    ap = argparse.ArgumentParser()
    ap.add_argument('--conferir', action='store_true')
    ap.add_argument('--rodadas', action='store_true')
    args = ap.parse_args()

    regras, casos, bugs = ler_csv('regras.csv'), ler_csv('casos.csv'), ler_csv('bugs.csv')
    data_ev, ev = evidencias_mais_recentes()
    avulsos = {c['id']: c for c in ev['casos']}
    bugs_por_id = {b['id']: b for b in bugs}

    erros = conferir_dados(regras, casos, bugs, avulsos)
    if args.rodadas:
        erros += conferir_rodadas(casos)
    if erros:
        print('Problemas nas planilhas:', *erros, sep='\n  - ')
        return 1

    saidas = {
        RAIZ / 'docs' / 'casos-de-teste.md': md_casos(regras, casos, bugs_por_id, data_ev, avulsos),
        RAIZ / 'docs' / 'matriz-de-rastreabilidade.md': md_matriz(regras, casos, bugs, bugs_por_id, data_ev, avulsos),
        RAIZ / 'site' / 'dados' / 'homologacao.json': json_site(regras, casos, bugs, data_ev, ev),
    }
    desatualizados = []
    for caminho, texto in saidas.items():
        atual = caminho.read_text(encoding='utf-8') if caminho.exists() else None
        if atual == texto:
            continue
        if args.conferir:
            desatualizados.append(caminho.relative_to(RAIZ).as_posix())
        else:
            caminho.parent.mkdir(parents=True, exist_ok=True)
            caminho.write_text(texto, encoding='utf-8', newline='\n')
            print('gravado', caminho.relative_to(RAIZ).as_posix())
    if desatualizados:
        print('Desatualizado (rode python tools/gerar_documentos.py):', *desatualizados, sep='\n  - ')
        return 1
    print(f'{len(regras)} regras, {len(casos)} casos, {len(bugs)} bugs: tudo conferido.')
    return 0


if __name__ == '__main__':
    sys.exit(main())
