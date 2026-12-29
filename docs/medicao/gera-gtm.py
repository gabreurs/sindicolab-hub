# -*- coding: utf-8 -*-
# Gera docs/medicao/gtm-sindicolab.json (contêiner do Tag Manager para importar). Rodar: py docs/medicao/gera-gtm.py
# Evento novo: acrescentar aqui, em public/portal-app/medicao.js (CHAVES) e na tabela do LEIA-ME.md.
import json
import os

CONTA, CONTEINER = '6404640485', '329073754'
ID_GA4 = '{{GA4 | ID de métricas}}'

# mesma lista CHAVES do medicao.js, mais o contexto da página
CHAVES = ['local', 'destino', 'arquivo', 'anunciante', 'posicao', 'peca', 'materia', 'method', 'content_type', 'item_id', 'rede', 'curso',
          'evento_nome', 'sugestao', 'escolha', 'termo', 'tipo_erro', 'pagina_url', 'pagina_titulo', 'pagina_referencia', 'tipo_pagina', 'editoria', 'autor']

LOCAL = ['local']
BANNER = ['anunciante', 'posicao', 'peca']
MATERIA = ['materia', 'autor']
# grupo -> eventos e os parâmetros de cada um (tipo_pagina e editoria vão em todos)
GRUPOS = [
    ('Contato', [('anunciar_clique', LOCAL), ('whatsapp_clique', LOCAL), ('grupo_clique', LOCAL), ('contato_clique', ['destino', 'local'])]),
    ('Conversão', [('newsletter_clique', LOCAL), ('material_baixado', ['arquivo', 'local']), ('quero_sindico_clique', LOCAL),
                   ('cadastrar_sindico_clique', LOCAL), ('curso_compra_clique', ['curso', 'local']), ('evento_inscricao_clique', ['evento_nome', 'local'])]),
    ('Publicidade', [('banner_visto', BANNER), ('banner_clique', BANNER), ('patrocinador_visto', ['anunciante']), ('patrocinador_clique', ['anunciante'])]),
    ('Leitura', [('materia_lida', MATERIA), ('materia_concluida', MATERIA), ('ouvir_materia', MATERIA)]),
    ('Navegação', [('share', ['method', 'content_type', 'item_id']), ('rede_social_clique', ['rede', 'local']), ('explorar_aberto', []),
                   ('sugestao_vista', ['sugestao']), ('sugestao_clique', ['sugestao']), ('busca_sem_resultado', ['termo']), ('pagina_404', ['tipo_erro', 'materia']),
                   ('cookies_escolha', ['escolha'])]),
]


def base(**campos):
    return dict(accountId=CONTA, containerId=CONTEINER, **campos)


def texto(chave, valor):
    return {'type': 'TEMPLATE', 'key': chave, 'value': valor}


def logico(chave, valor):
    return {'type': 'BOOLEAN', 'key': chave, 'value': valor}


def tabela(chave, pares):
    return {'type': 'LIST', 'key': chave, 'list': [{'type': 'MAP', 'map': [texto('parameter', p), texto('parameterValue', v)]} for p, v in pares]}


def dl(chave):
    return '{{DL | %s}}' % chave


variaveis = [base(variableId='30', name='GA4 | ID de métricas', type='c', parameter=[texto('value', 'G-FW118MXTN3')])]
for i, chave in enumerate(CHAVES):
    variaveis.append(base(variableId=str(31 + i), name='DL | ' + chave, type='v', parameter=[
        {'type': 'INTEGER', 'key': 'dataLayerVersion', 'value': '2'}, logico('setDefaultValue', 'false'), texto('name', chave)]))

pastas, tags, gatilhos = [], [], []


def pasta(nome):
    pastas.append(base(folderId=str(900 + len(pastas)), name=nome))
    return pastas[-1]['folderId']


def tag(tag_id, nome, tipo, parametros, gatilho, pasta_id):
    tags.append(base(tagId=str(tag_id), name=nome, type=tipo, parameter=parametros, firingTriggerId=[gatilho], parentFolderId=pasta_id,
                     tagFiringOption='ONCE_PER_EVENT', monitoringMetadata={'type': 'MAP'}, consentSettings={'consentStatus': 'NOT_SET'}))


def gatilho(evento, pasta_id):
    n = str(100 + len(gatilhos))
    gatilhos.append(base(triggerId=n, name='Evento | ' + evento, type='CUSTOM_EVENT', parentFolderId=pasta_id, customEventFilter=[
        {'type': 'EQUALS', 'parameter': [texto('arg0', '{{_event}}'), texto('arg1', evento)]}]))
    return n


def evento_ga4(nome, parametros):
    p = [logico('sendEcommerceData', 'false')]
    p.append(tabela('eventSettingsTable', parametros))
    p += [texto('eventName', nome), texto('measurementIdOverride', ID_GA4)]
    return p


base_pasta = pasta('Base')
tag(1, 'Google | Tag GA4', 'googtag',
    [texto('tagId', ID_GA4), tabela('configSettingsTable', [(c, dl(c)) for c in ('tipo_pagina', 'editoria', 'autor')] + [('page_referrer', dl('pagina_referencia'))])],
    '2147479573', base_pasta)
tag(2, 'GA4 | Página | page_view (site React)', 'gaawe',
    evento_ga4('page_view', [('page_location', dl('pagina_url')), ('page_title', dl('pagina_titulo')), ('tipo_pagina', dl('tipo_pagina'))]),
    gatilho('pagina_virtual', base_pasta), base_pasta)

n = 20
for grupo, eventos in GRUPOS:
    pid = pasta(grupo)
    for nome, proprios in eventos:
        chaves = proprios + ['tipo_pagina', 'editoria']
        tag(n, 'GA4 | %s | %s' % (grupo, nome), 'gaawe', evento_ga4(nome, [(c, dl(c)) for c in chaves]), gatilho(nome, pid), pid)
        n += 1

embutidas = [('PAGE_URL', 'Page URL'), ('PAGE_HOSTNAME', 'Page Hostname'), ('PAGE_PATH', 'Page Path'), ('REFERRER', 'Referrer'), ('EVENT', 'Event')]
saida = {
    'exportFormatVersion': 2,
    'exportTime': '2026-12-29 12:00:00',
    'containerVersion': {
        'accountId': CONTA, 'containerId': CONTEINER, 'containerVersionId': '0',
        'container': base(name='sindicolab.com', publicId='GTM-NTVMM7D5', usageContext=['WEB']),
        'tag': tags, 'trigger': gatilhos, 'variable': variaveis, 'folder': pastas,
        'builtInVariable': [base(type=t, name=nome) for t, nome in embutidas],
    },
}

destino = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'gtm-sindicolab.json')
with open(destino, 'w', encoding='utf-8', newline='\n') as f:
    json.dump(saida, f, ensure_ascii=False, indent=1)
    f.write('\n')
print('%d tags, %d gatilhos, %d variáveis' % (len(tags), len(gatilhos), len(variaveis)))
