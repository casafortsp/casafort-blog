#!/usr/bin/env python3
"""Gera as ilustrações (SVG) dos posts do blog CASA FORT em static/img/info/.

Uso: python3 tools/ilustracoes.py   (regrava todos os SVGs)
Para um post novo, copie uma função parecida, mude textos e números, e chame-a no fim do arquivo.
"""
import os, sys
from xml.sax.saxutils import escape

OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "static", "img", "info")
os.makedirs(OUT, exist_ok=True)

NAVY, DEEP, ORANGE, CREAM, INK, MUTED = '#123765', '#081d38', '#ff9a16', '#f5f1e8', '#182033', '#566074'
LINE, WHITE, GREEN, SEA = '#d9d2c2', '#ffffff', '#2f7d4f', '#9fc6dd'
L2, L3, L10, L15, L21 = '#00965e', '#e0312d', '#0f8f9e', '#8c96a3', '#7a1f3d'
F = 'Arial, Helvetica, sans-serif'
W = 800


def t(x, y, s, size=26, w=700, fill=INK, anchor='start', extra=''):
    return (f'<text x="{x}" y="{y}" font-family="{F}" font-size="{size}" font-weight="{w}" '
            f'fill="{fill}" text-anchor="{anchor}"{extra}>{escape(s)}</text>')


def lines(x, y, rows, size=24, w=400, fill=MUTED, anchor='start', gap=None):
    gap = gap or round(size * 1.3)
    return ''.join(t(x, y + i * gap, r, size, w, fill, anchor) for i, r in enumerate(rows))


def rect(x, y, w, h, fill=WHITE, r=14, stroke=None, sw=2, extra=''):
    s = f' stroke="{stroke}" stroke-width="{sw}"' if stroke else ''
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{fill}"{s}{extra}/>'


def circle(x, y, r, fill=WHITE, stroke=None, sw=4):
    s = f' stroke="{stroke}" stroke-width="{sw}"' if stroke else ''
    return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{fill}"{s}/>'


def ln(x1, y1, x2, y2, stroke=NAVY, sw=4, dash=None, cap='round'):
    d = f' stroke-dasharray="{dash}"' if dash else ''
    return f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{stroke}" stroke-width="{sw}" stroke-linecap="{cap}"{d}/>'


def arrow(x1, y1, x2, y2, stroke=ORANGE, sw=5):
    mid = {ORANGE: 'ah', NAVY: 'ahn', '#a74c00': 'aho'}[stroke]
    return (f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{stroke}" stroke-width="{sw}" '
            f'stroke-linecap="round" marker-end="url(#{mid})"/>')


def svg(name, h, title, body, sub=None, note=None):
    """Moldura comum: fundo creme, faixa de título, rodapé com a marca."""
    head = rect(0, 0, W, h, CREAM, 0)
    head += f'<rect x="0" y="0" width="{W}" height="8" fill="{ORANGE}"/>'
    head += t(40, 66, title, 34, 900, NAVY)
    if sub:
        head += t(40, 102, sub, 22, 400, MUTED)
    foot = ln(40, h - 46, W - 40, h - 46, LINE, 2)
    foot += t(40, h - 18, 'CASA FORT Cooperativa Habitacional', 17, 800, NAVY)
    foot += t(W - 40, h - 18, note or 'blog.casafortsp.com.br', 17, 400, MUTED, 'end')
    defs = '<defs>' + ''.join(
        f'<marker id="{i}" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4" markerHeight="4" '
        f'orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="{c}"/></marker>'
        for i, c in (('ah', ORANGE), ('ahn', NAVY), ('aho', '#a74c00'))) + '</defs>'
    doc = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {h}" width="{W}" height="{h}" '
           f'role="img" aria-label="{escape(title)}"><title>{escape(title)}</title>{defs}{head}{body}{foot}</svg>\n')
    with open(os.path.join(OUT, name + '.svg'), 'w', encoding='utf-8') as fh:
        fh.write(doc)
    print(name, h)


def num_badge(x, y, n, fill=ORANGE, color=DEEP, r=24):
    return circle(x, y, r, fill) + t(x, y + 9, str(n), 26, 900, color, 'middle')


# ---------------------------------------------------------------- 1. ciclo da cooperativa
def ciclo():
    steps = [
        ('Cooperados', ['Pessoas se unem com o', 'mesmo objetivo: o imóvel']),
        ('Contribuições mensais', ['Cada sócio integraliza', 'suas quotas todo mês']),
        ('Capital da cooperativa', ['Um caixa coletivo, sem', 'objetivo de lucro']),
        ('Terreno e obra', ['A cooperativa contrata', 'a obra e negocia em grupo']),
        ('Entrega das unidades', ['Cada cooperado recebe', 'o seu apartamento']),
    ]
    b, y0, step = '', 140, 112
    for i, (h, d) in enumerate(steps):
        y = y0 + i * step
        b += rect(110, y, 650, 92, WHITE, 14, LINE)
        b += num_badge(70, y + 46, i + 1, NAVY if i < 4 else ORANGE, WHITE if i < 4 else DEEP)
        b += t(136, y + 38, h, 28, 900, NAVY)
        b += t(136, y + 72, ' '.join(d), 22, 400, MUTED)
        if i < 4:
            b += arrow(70, y + 74, 70, y + step + 18)
    svg('ciclo-cooperativa-habitacional', y0 + 5 * step + 70,
        'Como funciona a cooperativa habitacional', b,
        'O dinheiro dos sócios vira obra, e a obra vira moradia')


# ---------------------------------------------------------------- 2. cooperativa x consórcio
def consorcio():
    b = ''
    cols = [
        (40, 'Cooperativa habitacional', NAVY, WHITE, [
            'O grupo é dono do', 'empreendimento', '',
            'Compra o terreno e', 'contrata a obra', '',
            'Entrega o apartamento', 'construído pelo grupo', '',
            'Sem objetivo de lucro', '(Lei 5.764/71)']),
        (410, 'Consórcio', WHITE, NAVY, [
            'Uma administradora', 'organiza o grupo', '',
            'Participantes recebem', 'carta de crédito', '',
            'O imóvel é adquirido', 'no mercado', '',
            'Contemplação por', 'sorteio ou lance']),
    ]
    for x, head, bg, fg, rows in cols:
        b += rect(x, 130, 350, 470, bg, 16, NAVY)
        b += t(x + 175, 182, head, 27, 900, ORANGE if bg == NAVY else NAVY, 'middle')
        b += ln(x + 30, 204, x + 320, 204, ORANGE, 3)
        b += lines(x + 175, 250, rows, 23, 700 if bg == NAVY else 400, fg, 'middle', 32)
    svg('cooperativa-x-consorcio', 680, 'Cooperativa não é consórcio', b,
        'Os dois modelos lado a lado')


# ---------------------------------------------------------------- 3. governança
def governanca():
    b = ''
    # cooperados
    b += rect(40, 130, 720, 110, NAVY, 16)
    b += t(400, 176, 'Sócios cooperados', 30, 900, WHITE, 'middle')
    b += t(400, 212, 'Cada pessoa tem 1 voto, não importa quanto já pagou', 22, 400, '#dfe7f2', 'middle')
    for i in range(9):
        cx = 92 + i * 77
        b += circle(cx, 290, 14, ORANGE) + f'<path d="M{cx-22} 330 a22 22 0 0 1 44 0 z" fill="{ORANGE}"/>'
    b += arrow(400, 340, 400, 382)
    b += rect(150, 392, 500, 110, ORANGE, 16)
    b += t(400, 440, 'Assembleia Geral', 32, 900, DEEP, 'middle')
    b += t(400, 476, 'Órgão máximo: vota as contas todo ano', 22, 700, DEEP, 'middle')
    b += arrow(300, 504, 220, 556) + arrow(500, 504, 580, 556)
    b += rect(40, 566, 340, 130, WHITE, 16, NAVY)
    b += t(210, 610, 'Administração', 28, 900, NAVY, 'middle')
    b += lines(210, 646, ['Conduz o programa e', 'presta contas à assembleia'], 21, 400, MUTED, 'middle', 28)
    b += rect(420, 566, 340, 130, WHITE, 16, NAVY)
    b += t(590, 610, 'Conselho Fiscal', 28, 900, NAVY, 'middle')
    b += lines(590, 646, ['Formado por associados,', 'fiscaliza a gestão'], 21, 400, MUTED, 'middle', 28)
    svg('quem-decide-na-cooperativa', 770, 'Quem decide na cooperativa', b,
        'Estrutura prevista na Lei 5.764/71', 'Fonte: Lei nº 5.764/1971')


# ---------------------------------------------------------------- 4. preço de custo
def preco():
    b = ''
    base = 600
    # barra mercado
    segs_m = [('Terreno, projeto e obra', 210, NAVY), ('Venda e publicidade', 70, '#5d7fa8'),
              ('Lucro da incorporadora', 90, ORANGE), ('Juros do banco (se financiado)', 80, '#c96a00')]
    segs_c = [('Terreno, projeto e obra', 210, NAVY), ('Administração', 50, '#5d7fa8')]
    for x, label, segs in ((70, 'Imóvel no mercado', segs_m), (450, 'Cooperativa', segs_c)):
        y = base
        for name, hgt, col in segs:
            y -= hgt
            b += f'<rect x="{x}" y="{y}" width="280" height="{hgt}" fill="{col}" stroke="{CREAM}" stroke-width="3"/>'
            lab = name.split(' (')
            fc = DEEP if col in (ORANGE,) else WHITE
            if len(lab) > 1:
                b += t(x + 140, y + hgt / 2 - 2, lab[0], 22, 800, fc, 'middle')
                b += t(x + 140, y + hgt / 2 + 22, '(' + lab[1], 18, 400, fc, 'middle')
            else:
                b += t(x + 140, y + hgt / 2 + 8, lab[0], 22, 800, fc, 'middle')
        b += t(x + 140, base + 40, label, 26, 900, NAVY, 'middle')
    b += ln(60, base, 740, base, INK, 2)
    svg('preco-de-custo-cooperativa', 700, 'Por que a cooperativa custa menos', b,
        'Camadas que formam o preço de um imóvel', 'Ilustração sem escala')


# ---------------------------------------------------------------- 5. programa em números
def programa():
    cards = [('6.000', 'cooperados no programa'), ('2', 'núcleos: Leste SP e Peruíbe'),
             ('180', 'meses de programa'), ('R$ 600', 'mensais no Núcleo Peruíbe')]
    b = ''
    for i, (big, small) in enumerate(cards):
        x, y = 40 + (i % 2) * 370, 140 + (i // 2) * 190
        b += rect(x, y, 350, 170, NAVY if i % 3 == 0 else WHITE, 16, NAVY)
        fg = WHITE if i % 3 == 0 else NAVY
        b += t(x + 30, y + 82, big, 58, 900, ORANGE if i % 3 == 0 else NAVY)
        if big.startswith('R$'):
            b += t(x + 30, y + 30, 'A PARTIR DE', 16, 900, WHITE)
        words = small.split(' ')
        row1, row2 = [], []
        for wd in words:
            (row1 if len(' '.join(row1 + [wd])) <= 24 and not row2 else row2).append(wd)
        b += lines(x + 30, y + 120, [' '.join(row1), ' '.join(row2)], 21, 700, fg if i % 3 == 0 else MUTED, 'start', 26)
    svg('programa-casa-fort-em-numeros', 580, 'Programa Habitacional CASA FORT', b,
        'Os números do programa da cooperativa', 'Fonte: CASA FORT')


# ---------------------------------------------------------------- 6. checklist
def checklist():
    items = [('Registro na Junta Comercial', 'Estatuto e ata registrados (em SP, na JUCESP)'),
             ('CNPJ ativo', 'Razão social igual à de quem atende você'),
             ('Quem administra', 'Diretoria, Assembleia e Conselho Fiscal'),
             ('Histórico', 'Obras feitas, reputação e atendimento presencial'),
             ('Estatuto e Regimento', 'Regras de valores, prazos, entrega e saída'),
             ('Seus direitos como sócio', '1 voto, prestação de contas e fiscalização')]
    b, y0 = '', 136
    for i, (h, d) in enumerate(items):
        y = y0 + i * 92
        b += rect(40, y, 720, 78, WHITE, 14, LINE)
        b += rect(62, y + 19, 40, 40, ORANGE, 8)
        b += f'<path d="M71 {y+40} l9 9 l15 -19" fill="none" stroke="{DEEP}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>'
        b += t(122, y + 35, f'{i+1}. {h}', 25, 900, NAVY)
        b += t(122, y + 63, d, 20, 400, MUTED)
    svg('checklist-cooperativa-segura', y0 + 6 * 92 + 70, '6 pontos para checar antes de aderir', b,
        'Checklist da cooperativa habitacional segura', 'Base: orientações do Procon-GO')


# ---------------------------------------------------------------- 7. cooperativa x financiamento
def financiamento():
    b = ''

    def flow(y, label, color, boxes, note):
        s = t(40, y, label, 27, 900, color)
        xs = [40, 290, 540]
        for i, (h, d) in enumerate(boxes):
            x = xs[i]
            s += rect(x, y + 20, 200, 116, WHITE if i else color, 14, color)
            s += t(x + 100, y + 66, h, 24, 900, WHITE if i == 0 else color, 'middle')
            s += lines(x + 100, y + 98, d, 18, 400, '#e8eef7' if i == 0 else MUTED, 'middle', 22)
            if i < 2:
                s += arrow(x + 208, y + 78, x + 240, y + 78, color)
        s += t(40, y + 170, note, 21, 700, INK)
        return s

    b += flow(150, 'Financiamento bancário', NAVY,
              [('Você', ['análise de crédito', 'e entrada']), ('Banco', ['empresta com', 'juros e encargos']),
               ('Vendedor', ['recebe o preço', 'de mercado'])],
              'Imóvel fica alienado ao banco até a quitação.')
    b += ln(40, 350, 760, 350, LINE, 2, '8 8')
    b += flow(400, 'Cooperativa habitacional', '#a74c00',
              [('Cooperados', ['contribuições', 'mensais']), ('Cooperativa', ['sem objetivo', 'de lucro']),
               ('Obra', ['construída pelo', 'custo real'])],
              'Unidades entregues aos próprios sócios.')
    svg('cooperativa-x-financiamento-bancario', 670, 'Dois caminhos para o imóvel', b,
        'Por onde passa o dinheiro em cada modelo')


# ---------------------------------------------------------------- 8. mapa litoral sul
def mapa_litoral():
    b = ''
    # mar
    b += f'<path d="M0 470 C120 450 200 420 300 400 C380 384 450 350 520 320 C600 285 680 250 800 220 L800 760 L0 760 z" fill="{SEA}"/>'
    b += t(640, 560, 'Oceano Atlântico', 24, 700, '#2c6a8e', 'middle', ' font-style="italic"')
    # serra / mata
    b += f'<path d="M0 470 C60 462 120 450 170 440 L150 360 C110 350 60 352 0 360 z" fill="#8fbf8f" opacity=".8"/>'
    b += t(30, 400, 'Juréia-Itatins', 20, 800, '#1f5c35')
    b += t(30, 424, '(Mata Atlântica)', 17, 400, '#1f5c35')
    # rodovia
    b += f'<path d="M640 160 C600 210 580 240 560 300 C500 330 420 360 330 385 C270 400 220 410 200 420" fill="none" stroke="{NAVY}" stroke-width="4" stroke-dasharray="10 8"/>'
    cities = [(640, 160, 'São Paulo (capital)', 'end', -18, NAVY, 12),
              (560, 300, 'Santos', 'start', 22, NAVY, 9), (500, 328, 'São Vicente', 'start', 30, NAVY, 7),
              (430, 352, 'Praia Grande', 'end', -16, NAVY, 7), (360, 377, 'Mongaguá', 'end', -16, NAVY, 7),
              (290, 395, 'Itanhaém', 'end', -16, NAVY, 7), (200, 420, 'Peruíbe', 'start', 0, ORANGE, 14)]
    for x, y, name, anc, dy, col, r in cities:
        b += circle(x, y, r, col, WHITE, 3)
        if name == 'Peruíbe':
            b += rect(150, 470, 340, 74, NAVY, 12)
            b += t(170, 502, 'Peruíbe', 26, 900, ORANGE)
            b += t(170, 532, 'Condomínio CASA FORT Peruíbe I', 18, 700, WHITE)
            b += ln(200, 434, 200, 470, NAVY, 3)
        elif name == 'Santos':
            b += t(x + 18, y + 28, name, 21, 800, col)
        elif name.startswith('São Paulo'):
            b += t(x - 18, y + 8, name, 21, 800, col, 'end')
        else:
            b += t(x + 8, y - 16, name, 20, 800, col, 'start', f' transform="rotate(-60 {x+8} {y-16})"')
    b += t(40, 600, 'Litoral sul de São Paulo, depois de Santos', 22, 700, INK)
    svg('mapa-peruibe-litoral-sul-sp', 690, 'Onde fica Peruíbe', b,
        'Mapa esquemático, fora de escala', 'Mapa esquemático')


# ---------------------------------------------------------------- 9. Peruíbe em números
def peruibe_numeros():
    cards = [('68.352', 'habitantes (Censo 2022)'), ('32 km', 'de praias'),
             ('326 km²', 'de área'), ('1959', 'ano de criação do município')]
    b = ''
    for i, (big, small) in enumerate(cards):
        x, y = 40 + (i % 2) * 370, 140 + (i // 2) * 170
        dark = i in (0, 3)
        b += rect(x, y, 350, 150, NAVY if dark else WHITE, 16, NAVY)
        b += t(x + 30, y + 78, big, 56, 900, ORANGE if dark else NAVY)
        b += t(x + 30, y + 118, small, 21, 700, WHITE if dark else MUTED)
    svg('peruibe-em-numeros', 550, 'Peruíbe em números', b, 'Estância balneária do litoral sul paulista',
        'Fonte: IBGE (Censo 2022)')


# ---------------------------------------------------------------- 10. trem Santos–Cajati
def trem():
    st = ['Santos', 'São Vicente', 'Praia Grande', 'Mongaguá', 'Itanhaém', 'Peruíbe', 'Itariri',
          'Pedro de Toledo', 'Miracatu', 'Juquiá', 'Registro', 'Jacupiranga', 'Cajati']
    b, x, y0, gap = '', 110, 150, 48
    b += ln(x, y0, x, y0 + gap * 5, NAVY, 10, cap='butt')
    b += ln(x, y0 + gap * 5, x, y0 + gap * 12, '#7c93b3', 10, cap='butt')
    for i, s in enumerate(st):
        y = y0 + i * gap
        if s == 'Peruíbe':
            b += circle(x, y, 15, ORANGE, NAVY, 4)
            b += rect(x + 30, y - 22, 150, 40, ORANGE, 10)
            b += t(x + 46, y + 7, s, 24, 900, DEEP)
        else:
            b += circle(x, y, 10, WHITE, NAVY, 4)
            b += t(x + 30, y + 8, s, 22, 700, INK)
    b += t(x - 76, y0 + gap * 2.5 + 8, 'Baixada', 16, 800, NAVY, 'middle', f' transform="rotate(-90 {x-60} {y0+gap*2.5})"')
    b += t(x - 76, y0 + gap * 9 + 8, 'Vale do Ribeira', 16, 800, '#4e6a8f', 'middle', f' transform="rotate(-90 {x-60} {y0+gap*9})"')
    bx = 430
    for i, (big, small) in enumerate([('48 min', 'Santos–Peruíbe (parador)'), ('2h20', 'Santos–Cajati (expresso)'),
                                      ('223,6 km', 'de ferrovia'), ('13', 'estações previstas')]):
        y = 140 + i * 140
        b += rect(bx, y, 330, 120, NAVY if i == 0 else WHITE, 14, NAVY)
        b += t(bx + 26, y + 62, big, 46, 900, ORANGE if i == 0 else NAVY)
        b += t(bx + 26, y + 96, small, 20, 700, WHITE if i == 0 else MUTED)
    svg('trem-santos-peruibe-cajati-estacoes', y0 + gap * 12 + 100, 'Trem Santos–Cajati: estações previstas', b,
        'Projeto em estudo pela CPTM', 'Fontes: CPTM e imprensa')


# ---------------------------------------------------------------- 11. agenda Peruíbe
def agenda():
    ev = [('12 a 15/11', 'Festival de Aves Costeiras', '6ª edição'),
          ('Novembro', 'Motofest e final do surfe', 'Parque Turístico e circuito municipal'),
          ('4 a 6/12', 'Aloha Motorhome Friends', '2ª edição, Parque Turístico Municipal'),
          ('Em obras', 'Espaço Chico Latim', 'Reta final; shows, teatro e exposições')]
    b, y0, gap = '', 150, 118
    b += ln(70, y0, 70, y0 + gap * 3, NAVY, 5)
    for i, (d, h, s) in enumerate(ev):
        y = y0 + i * gap
        hot = i == 2
        b += circle(70, y, 16, ORANGE if hot else WHITE, NAVY, 4)
        b += rect(110, y - 40, 650, 92, NAVY if hot else WHITE, 14, NAVY if hot else LINE)
        b += t(134, y - 6, d.upper(), 19, 900, ORANGE if hot else '#a74c00')
        b += t(300, y - 6, h, 25, 900, WHITE if hot else NAVY)
        b += t(300, y + 28, s, 19, 400, '#dfe7f2' if hot else MUTED)
    svg('agenda-peruibe-fim-de-2026', y0 + gap * 3 + 130, 'Agenda de Peruíbe no fim de 2026', b,
        'Eventos de novembro e dezembro na cidade', 'Fonte: Prefeitura de Peruíbe')


# ---------------------------------------------------------------- 12. praias de Peruíbe
def praias():
    groups = [('Urbanas', 'Para caminhar e levar as crianças', ['Centro', 'Oásis', 'Arpoador', 'Flórida', 'Stella Maris'], NAVY),
              ('Paisagem', 'Mirantes, costão e bica natural', ['Costão', 'Prainha', 'Guaraú'], '#2c6a8e'),
              ('Dentro da Juréia', 'Praias quase desertas', ['Desertinha', 'Juquiazinho', 'Caramborê', 'Barra do Una'], GREEN)]
    b, y = '', 136
    for h, d, names, col in groups:
        hh = 92 + ((len(names) + 2) // 3) * 52
        b += rect(40, y, 720, hh, WHITE, 16, col)
        b += f'<rect x="40" y="{y}" width="12" height="{hh}" rx="6" fill="{col}"/>'
        b += t(72, y + 40, h, 27, 900, col)
        b += t(72, y + 70, d, 20, 400, MUTED)
        for j, n in enumerate(names):
            cx, cy = 72 + (j % 3) * 228, y + 92 + (j // 3) * 52
            b += rect(cx, cy, 212, 40, CREAM, 20)
            b += t(cx + 106, cy + 27, n, 20, 800, INK, 'middle')
        y += hh + 20
    svg('praias-de-peruibe-por-estilo', y + 60, 'Praias de Peruíbe para cada estilo', b,
        'Cerca de 32 km de orla, do centro à Juréia')


# ---------------------------------------------------------------- 13. Linha 2-Verde
def linha2():
    st = [('Vila Prudente', 'atual fim da linha', 'old'), ('Orfanato', '', ''), ('Santa Clara', '', ''),
          ('Anália Franco', '', ''), ('Vila Formosa', '', ''), ('Santa Isabel', '', ''),
          ('Guilherme Giorgi', '', ''), ('Aricanduva', 'estação prevista', 'hot'),
          ('Penha', 'conexão com a Linha 3-Vermelha', 'end')]
    b, x, y0, gap = '', 90, 140, 62
    b += ln(x, y0, x, y0 + gap * 8, L2, 12, cap='butt')
    b += ln(x, y0 + gap * 8, x, y0 + gap * 8 + 50, L2, 12, '4 10', 'butt')
    b += t(x + 30, y0 + gap * 8 + 64, 'segue para Guarulhos (trecho Penha–Dutra)', 18, 400, MUTED)
    for i, (s, note, kind) in enumerate(st):
        y = y0 + i * gap
        if kind == 'hot':
            b += circle(x, y, 17, ORANGE, DEEP, 4)
            b += rect(x + 32, y - 24, 210, 44, ORANGE, 10)
            b += t(x + 48, y + 7, s, 25, 900, DEEP)
            b += t(x + 260, y + 7, note, 18, 700, '#a74c00')
        else:
            b += circle(x, y, 11, WHITE if kind != 'old' else '#cfd5dc', L2, 5)
            b += t(x + 32, y + 8, s, 23, 800 if kind else 700, INK)
            if note:
                b += t(x + 32 + len(s) * 13 + 16, y + 8, note, 18, 400, MUTED)
    # números
    bx, by = 520, 230
    for i, (big, small) in enumerate([('8', 'estações novas'), ('8,4 km', 'a mais de linha'), ('320 mil', 'passageiros por dia útil')]):
        y = by + i * 118
        b += rect(bx, y, 240, 100, NAVY if i == 0 else WHITE, 14, NAVY)
        b += t(bx + 22, y + 52, big, 40, 900, ORANGE if i == 0 else NAVY)
        b += t(bx + 22, y + 82, small, 18, 700, WHITE if i == 0 else MUTED)
    svg('linha-2-verde-expansao-estacoes', y0 + gap * 8 + 140, 'Expansão da Linha 2-Verde', b,
        'Vila Prudente–Penha: as 8 estações novas', 'Fonte: Metrô de SP · esquemático')


def linha2_obra():
    cards = [('55 m', 'de profundidade'), ('20 mil m²', 'de área construída'),
             ('6.825 m³', 'de concreto na laje de fundo'), ('884 t', 'de aço')]
    b = ''
    for i, (big, small) in enumerate(cards):
        x, y = 40 + (i % 2) * 370, 140 + (i // 2) * 170
        dark = i in (0, 3)
        b += rect(x, y, 350, 150, NAVY if dark else WHITE, 16, NAVY)
        b += t(x + 30, y + 78, big, 54, 900, ORANGE if dark else NAVY)
        b += t(x + 30, y + 118, small, 21, 700, WHITE if dark else MUTED)
    svg('estacao-penha-de-franca-em-numeros', 550, 'Estação Penha de França em números', b,
        'Poço principal concluído em dezembro de 2026', 'Fonte: Consbem Construções')


# ---------------------------------------------------------------- 14. BRT Radial Leste
def brt():
    b = ''
    y = 300
    b += ln(130, y, 670, y, NAVY, 16)
    b += ln(130, y, 670, y, ORANGE, 4, '18 14')
    b += circle(130, y, 20, WHITE, NAVY, 6) + circle(670, y, 20, WHITE, NAVY, 6)
    b += lines(130, y - 60, ['Terminal Parque', 'Dom Pedro II'], 22, 900, NAVY, 'middle', 26)
    b += t(130, y + 60, 'Centro', 20, 400, MUTED, 'middle')
    b += lines(670, y - 60, ['Rua Professor', 'Miguel Russiano'], 22, 900, NAVY, 'middle', 26)
    b += t(670, y + 60, 'Zona Leste', 20, 400, MUTED, 'middle')
    # canteiro lote 3
    cx = 330
    b += f'<path d="M{cx} {y-24} l-18 -34 h36 z" fill="{ORANGE}"/>'
    b += rect(cx - 150, y + 40, 300, 96, WHITE, 14, ORANGE, 3)
    b += t(cx, y + 74, 'Canteiro do lote 3', 22, 900, NAVY, 'middle')
    b += lines(cx, y + 102, ['Viaduto Carlos Ferraci,', 'Rua Melo Freire (290 m²)'], 18, 400, MUTED, 'middle', 22)
    for i, (big, small) in enumerate([('R$ 300 mi', 'contratos dos lotes 2 e 3'), ('R$ 135,4 mi', 'proposta vencedora do lote 3')]):
        x = 40 + i * 370
        b += rect(x, 480, 350, 120, NAVY if i == 0 else WHITE, 14, NAVY)
        b += t(x + 26, 542, big, 44, 900, ORANGE if i == 0 else NAVY)
        b += t(x + 26, 578, small, 20, 700, WHITE if i == 0 else MUTED)
    svg('brt-radial-leste-trajeto', 690, 'BRT Radial Leste: o trajeto', b,
        'Faixas exclusivas para ônibus do centro à Zona Leste', 'Fontes: Prefeitura e imprensa · esquemático')


# ---------------------------------------------------------------- 15. Linha 15-Prata
def linha15():
    b, y = '', 280
    pts = [(110, 'Ipiranga', 'Linha 10-Turquesa', 'plan'), (270, 'Vila Prudente', 'Linha 2-Verde', 'op'),
           (470, 'Jardim Colonial', 'fim atual', 'op'), (590, 'Boa Esperança', '', 'plan'), (700, 'Jacu-Pêssego', '', 'plan')]
    b += ln(110, y, 270, y, L15, 12, '14 10', 'butt')
    b += ln(270, y, 470, y, L15, 14, cap='butt')
    b += ln(470, y, 700, y, L15, 12, '14 10', 'butt')
    for i, (x, name, sub, kind) in enumerate(pts):
        b += circle(x, y, 14, WHITE if kind == 'plan' else NAVY, NAVY, 5)
        up = i % 2 == 0
        ty = y - 56 if up else y + 50
        b += t(x, ty, name, 21, 900, NAVY, 'middle')
        if sub:
            b += t(x, ty + 24, sub, 17, 400, MUTED, 'middle')
    # legenda
    b += ln(40, 420, 100, 420, L15, 12, cap='butt') + t(116, 428, 'Em operação (desde 2014)', 20, 700, INK)
    b += ln(380, 420, 440, 420, L15, 12, '14 10', 'butt') + t(456, 428, 'Extensões previstas', 20, 700, INK)
    rows = [('Ipiranga e Jacu-Pêssego', 'podem ficar para 2029 (imprensa, maio/2026)'),
            ('Cidade Tiradentes', 'expectativa de conclusão em 2036')]
    for i, (h, d) in enumerate(rows):
        yy = 470 + i * 86
        b += rect(40, yy, 720, 72, WHITE, 14, LINE)
        b += t(64, yy + 30, h, 22, 900, NAVY)
        b += t(64, yy + 58, d, 19, 400, MUTED)
    svg('linha-15-prata-extensoes', 690, 'Linha 15-Prata: extensões do monotrilho', b,
        'Previsões divulgadas podem mudar', 'Fontes: Prefeitura e imprensa · esquemático')


# ---------------------------------------------------------------- 16. Linha 21-Vinho
def linha21():
    b = ''
    pts = [(110, 560, 'Diadema'), (250, 500, 'São Bernardo do Campo'), (400, 450, 'Santo André'),
           (470, 360, 'São Caetano do Sul'), (660, 240, 'Parque do Carmo')]
    d = 'M' + ' L'.join(f'{x} {y}' for x, y, _ in pts)
    b += f'<path d="{d}" fill="none" stroke="{L21}" stroke-width="12" stroke-dasharray="16 10" stroke-linejoin="round"/>'
    for i, (x, y, n) in enumerate(pts):
        last = i == len(pts) - 1
        b += circle(x, y, 16 if last else 12, ORANGE if last else WHITE, L21, 5)
        if last:
            b += t(x + 20, y - 50, n, 24, 900, NAVY, 'end')
            b += t(x + 20, y - 26, 'Zona Leste de SP', 18, 400, MUTED, 'end')
        elif i == 0:
            b += t(x, y + 42, n, 21, 800, INK, 'middle')
        else:
            b += t(x + 24, y + 8, n, 21, 800, INK)
    b += rect(40, 140, 340, 200, WHITE, 14, L21)
    b += t(64, 186, 'Traçado preliminar', 24, 900, L21)
    b += lines(64, 222, ['cerca de 23 km e 21 estações;', 'local das estações ainda', 'não definido'], 19, 400, MUTED, 'start', 26)
    b += t(64, 318, 'Licitação: 4/2/2027', 20, 900, NAVY)
    svg('linha-21-vinho-tracado-preliminar', 680, 'Linha 21-Vinho: do ABC à Zona Leste', b,
        'Ligação prevista entre Diadema e o Parque do Carmo', 'Fontes: Metrô e Consórcio ABC · esquemático')


# ---------------------------------------------------------------- 17. moradia ZL
def moradia():
    b = ''
    bars = [('Guaianases', 'Residenciais Bauru e Lajeado · 31/3', 968), ('São Mateus', 'Residencial Forte do Rio Branco · 13/10', 298)]
    maxw = 520
    for i, (n, d, v) in enumerate(bars):
        y = 150 + i * 130
        b += t(40, y, n, 26, 900, NAVY)
        b += t(40, y + 28, d, 19, 400, MUTED)
        w = round(maxw * v / 968)
        b += rect(40, y + 44, w, 44, ORANGE if i == 0 else NAVY, 8)
        b += t(40 + w + 14, y + 76, f'{v} aptos', 26, 900, INK)
    b += rect(40, 430, 350, 140, NAVY, 16)
    b += t(64, 494, '1.266', 52, 900, ORANGE)
    b += t(64, 534, 'apartamentos nas 2 entregas', 20, 700, WHITE)
    b += rect(410, 430, 350, 140, WHITE, 16, NAVY)
    b += t(434, 494, '23.606', 52, 900, NAVY)
    b += t(434, 534, 'moradias na cidade desde 2021', 20, 700, MUTED)
    svg('moradia-zona-leste-entregas-2026-grafico', 650, 'Entregas de moradia na Zona Leste em 2026', b,
        'Apartamentos entregues pela Prefeitura de São Paulo', 'Fonte: Prefeitura de SP')


# ---------------------------------------------------------------- 18. obras de transporte ZL
def obras():
    b = ''
    # posições esquemáticas
    P = {'centro': (120, 300), 'vp': (330, 420), 'penha': (430, 220), 'aric': (420, 300), 'ipir': (230, 470),
         'jc': (560, 450), 'jp': (680, 430), 'carmo': (660, 300), 'abc': (300, 580), 'brt_end': (560, 330)}
    b += t(60, 160, 'Rio Tietê', 18, 400, '#2c6a8e', 'start', ' font-style="italic"')
    b += f'<path d="M40 180 C200 190 380 170 760 150" fill="none" stroke="{SEA}" stroke-width="10"/>'
    # BRT
    b += f'<path d="M{P["centro"][0]} {P["centro"][1]} L600 250" stroke="{ORANGE}" stroke-width="9" stroke-dasharray="14 8" fill="none"/>'
    # L2
    b += f'<path d="M{P["vp"][0]} {P["vp"][1]} C380 380 430 340 {P["aric"][0]} {P["aric"][1]} L{P["penha"][0]} {P["penha"][1]}" stroke="{L2}" stroke-width="9" fill="none"/>'
    # L15
    b += f'<path d="M{P["ipir"][0]} {P["ipir"][1]} L{P["vp"][0]} {P["vp"][1]} L{P["jc"][0]} {P["jc"][1]} L{P["jp"][0]} {P["jp"][1]}" stroke="{L15}" stroke-width="9" fill="none" stroke-linejoin="round"/>'
    # L21
    b += f'<path d="M{P["abc"][0]} {P["abc"][1]} C420 560 560 520 600 420 C620 370 640 330 {P["carmo"][0]} {P["carmo"][1]}" stroke="{L21}" stroke-width="9" stroke-dasharray="4 10" stroke-linecap="round" fill="none"/>'
    labels = [('centro', 'Centro (Pq. Dom Pedro II)', 38, 'start', -20), ('vp', 'Vila Prudente', 30, 'end', -14),
              ('penha', 'Penha', -22, 'middle', 0), ('aric', 'Aricanduva', 30, 'end', -14), ('ipir', 'Ipiranga', 34, 'end', 0),
              ('jp', 'Jacu-Pêssego', 36, 'middle', 0), ('carmo', 'Parque do Carmo', -24, 'middle', 0), ('abc', 'ABC', 38, 'middle', 0)]
    for k, n, dy, anc, dx in labels:
        x, y = P[k]
        b += circle(x, y, 10 if k != 'aric' else 13, ORANGE if k == 'aric' else WHITE, NAVY, 4)
        b += t(x + dx, y + dy, n, 19, 800, INK, anc)
    # legenda
    leg = [(L2, None, 'Linha 2-Verde (obras)'), (L15, None, 'Linha 15-Prata (extensões)'),
           (ORANGE, '14 8', 'BRT Radial Leste (obras)'), (L21, '4 10', 'Linha 21-Vinho (projeto)')]
    for i, (c, dash, n) in enumerate(leg):
        x, y = 40 + (i % 2) * 370, 640 + (i // 2) * 40
        b += ln(x, y, x + 50, y, c, 9, dash) + t(x + 64, y + 7, n, 19, 700, INK)
    svg('mapa-obras-transporte-zona-leste', 770, 'Obras de transporte na Zona Leste', b,
        'Mapa esquemático, fora de escala', 'Mapa esquemático')


# ---------------------------------------------------------------- 19. lazer ZL
def lazer_zl():
    b = ''
    b += f'<path d="M40 190 C220 200 420 175 760 160" fill="none" stroke="{SEA}" stroke-width="12"/>'
    b += t(700, 148, 'Rio Tietê', 18, 400, '#2c6a8e', 'end', ' font-style="italic"')
    pts = [(250, 230, 'Parque Ecológico do Tietê', 'trenzinho, pedalinho e Museu do Tietê', GREEN),
           (330, 400, 'Shopping Aricanduva', 'cinema com 13 salas', NAVY),
           (600, 330, 'Neo Química Arena', 'Itaquera · cerca de 49 mil lugares', '#a74c00'),
           (560, 500, 'Parque do Carmo', 'cerejeiras e planetário gratuito', GREEN)]
    for x, y, n, d, c in pts:
        b += f'<path d="M{x} {y} c-16 -22 -22 -32 -22 -42 a22 22 0 0 1 44 0 c0 10 -6 20 -22 42 z" fill="{c}"/>'
        b += circle(x, y - 42, 8, WHITE)
        anchor = 'middle'
        b += t(x, y + 30, n, 22, 900, NAVY, anchor)
        b += t(x, y + 56, d, 18, 400, MUTED, anchor)
    svg('mapa-lazer-zona-leste', 650, 'Lazer na Zona Leste: onde fica cada passeio', b,
        'Mapa esquemático, fora de escala', 'Mapa esquemático')


for fn in (ciclo, consorcio, governanca, preco, programa, checklist, financiamento, mapa_litoral, peruibe_numeros,
           trem, agenda, praias, linha2, linha2_obra, brt, linha15, linha21, moradia, obras, lazer_zl):
    fn()
