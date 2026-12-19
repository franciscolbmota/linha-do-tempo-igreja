# Linha do tempo da história da igreja

Site estático com a linha do tempo da história da igreja, da criação aos dias atuais, em seis períodos. Cada evento abre um resumo, uma lista do que acontecia no mundo em datas próximas e as referências bibliográficas.

O site é publicado pelo GitHub Pages a partir da branch `main`. Este repositório também é o backup de todo o conteúdo e guarda o histórico de cada correção.

## Estrutura

| Arquivo | O que tem |
| --- | --- |
| `index.html` | A página |
| `assets/style.css` | O visual, inspirado no site IPB: História e Identidade |
| `assets/app.js` | Monta o diagrama, o painel e a lista de revisão a partir dos dados |
| `dados/eventos.json` | Todo o conteúdo: períodos, eventos, fontes e estado de revisão |
| `dados/icones.json` | Os ícones das caixas (traços SVG) |

## Como corrigir um evento

Todo o conteúdo fica em `dados/eventos.json`. Cada evento tem esta forma:

```json
{
  "id": "concilio-de-niceia",
  "data": "325",
  "titulo": "Concílio de Niceia",
  "icone": "council",
  "resumo": "…",
  "mundo": ["Fundação de Constantinopla (330)."],
  "referencias": ["ipb-linha-do-tempo"],
  "referenciasMundo": ["thomas-giulliano"],
  "ascensaoIgrejaRomana": true,
  "revisao": {
    "data": "nao_revisado",
    "resumo": "nao_revisado",
    "icone": "nao_revisado",
    "mundo": "nao_revisado",
    "referencias": "nao_revisado"
  },
  "notasRevisao": ""
}
```

- As referências apontam para as chaves de `fontes`, no início do arquivo. Cada fonte tem `texto` (a referência no formato ABNT) e `url` (o link). Para citar um trecho, use `chave:trecho`, como `biblia-ara:Gênesis 1–2`: o site cria o link direto para o capítulo na ARA.
- Artigos da Wikipédia não entram como referência (decidido em 19/12/2026). Ficam só as obras que eles citam (chaves `wp-N`, `wpa-N`, `wps-N`, `wpc-N`); obras impressas sem link têm `"impresso": true`.
- Fontes da web com data de acesso: o link é testado; se abre, a data é atualizada; se não abre, a fonte sai.
- Depois de estudar e confirmar um item, troque `nao_revisado` por `revisado`. A caixa e a lista de revisão do site se atualizam sozinhas.
- Um evento sem nenhuma referência aparece com borda tracejada, porque a fonte ainda não foi localizada.

## Fontes aceitas

Site IPB: História e Identidade, Bíblia (Almeida Revista e Atualizada), Confissões de Westminster e materiais públicos de autores como Adauto Lourenço, Marcos Eberlin e Augustus Nicodemus. Para os eventos do mundo, também são aceitas fontes externas, principalmente o historiador Thomas Giulliano. Todo conteúdo começa marcado como "Não revisado".

## Testar no computador

O site carrega os dados com `fetch`, então precisa de um servidor local:

```sh
python3 -m http.server 8000
```

Depois, abra http://localhost:8000.
