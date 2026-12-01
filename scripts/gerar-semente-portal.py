"""Gera public/_portal/app/semente.json (carga inicial do banco do portal) a partir da cópia do Supabase
que o portal antigo usava (scripts/dados/supabase-2026-11-27.js, backup de 27/11/2026: portal_posts + site_articles,
mais as 2 notícias de eventos que estavam no código). As capas do storage já estão em public/_portal/acervo/.

Uso (na raiz do repositório): py -I scripts/gerar-semente-portal.py
"""
import json, re, sys, unicodedata
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")
RAIZ = Path(__file__).resolve().parent.parent
FB = RAIZ / "scripts/dados/supabase-2026-11-27.js"
SAIDA = RAIZ / "public/_portal/app/semente.json"
ACERVO = RAIZ / "public/_portal/acervo"

s = FB.read_text(encoding="utf-8")
fb = json.loads(s[s.index("{"): s.rindex("}") + 1])

def slug(t):
    t = unicodedata.normalize("NFD", t).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "-", t).strip("-")

# categorias: as 6 do portal e as 11 dos artigos, com os mesmos endereços que já estão no ar
cats = []
for c in sorted(fb["categories"], key=lambda c: (c["id"].startswith("pcat"), c["sort_order"])):
    nome = c["name"].strip().replace("condoiminial", "condominial")
    cats.append({"slug": c["slug"], "nome": nome, "cor": c["color"], "_id": c["id"]})
cat_por_id = {c["_id"]: c["slug"] for c in cats}

# Matérias que vieram de conteúdo de exemplo do Lovable (seed com data em série e visualizações inventadas):
# ficam publicadas como estão no ar, marcadas para o Rafael decidir no painel.
def origem(p):
    if re.search(r"T17:21:58|T20:18:52", p.get("published_at") or ""):
        return "exemplo"
    return "site" if p["id"].startswith("ppost-") else "banco"

autores, artigos = {}, []
for p in fb["posts"] + fb["offline"]:
    nome = (p.get("author_name") or "").strip()
    if not nome:
        a = next((x for x in fb["authors"] + fb["extraAuthors"] if x["id"] == p.get("author_id")), None)
        nome = a["name"] if a else "Redação SíndicoLab"
    if nome == "Redação":
        nome = "Redação SíndicoLab"
    autores.setdefault(slug(nome), {"slug": slug(nome), "nome": nome})
    capa = p.get("cover_image") or ""
    if capa.startswith("/portal-app/media/"):
        arq = capa.rsplit("/", 1)[1]
        assert (ACERVO / arq).is_file(), f"capa ausente em _portal/acervo: {arq}"
        capa = "/_portal/acervo/" + arq
    artigos.append({
        "slug": p["slug"],
        "titulo": p["title"].strip(),
        "resumo": (p.get("excerpt") or "").strip(),
        "html": p.get("content") or "",
        "capa": capa or None,
        "capa_alt": (p.get("cover_alt") or "").strip(),
        "categoria": cat_por_id.get(p.get("category_id") or "", "noticias"),
        "autor": slug(nome),
        "publicado_em": p.get("published_at"),
        "seo_titulo": (p.get("seo_title") or "").strip() or None,
        "seo_desc": (p.get("meta_description") or "").strip() or None,
        "origem": origem(p),
        # o portal no ar abre com a matéria da Focus Media em destaque (pedido de 24/11)
        "destaque": 1 if re.search(r"focus[\s-]+media", f'{p["title"]} {p["slug"]}', re.I) else 0,
        "views_importadas": int(p.get("view_count") or 0),
    })

for c in cats:
    c.pop("_id")
semente = {"gerado_de": "scripts/dados/supabase-2026-11-27.js (backup Supabase 27/11/2026)", "categorias": cats,
           "autores": list(autores.values()), "artigos": sorted(artigos, key=lambda a: a["publicado_em"] or "", reverse=True)}
SAIDA.parent.mkdir(parents=True, exist_ok=True)
SAIDA.write_text(json.dumps(semente, ensure_ascii=False, indent=1), encoding="utf-8")
print(f"{len(cats)} categorias, {len(autores)} autores, {len(artigos)} matérias "
      f"({sum(a['origem'] == 'exemplo' for a in artigos)} de exemplo) -> {SAIDA.relative_to(RAIZ)}")
