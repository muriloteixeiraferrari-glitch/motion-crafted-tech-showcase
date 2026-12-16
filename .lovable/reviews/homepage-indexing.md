# Investigação da indexação da página inicial

Consulta em 16/12/2026. Apontamento: `agent_content:growth_opportunity`.

## Resultado preservado do Search Console

Propriedade retornada por Google: `https://unnixa.com.br/`, acesso `siteOwner`.
Inspeção da versão rastreada, não teste ao vivo nem solicitação de indexação:

```json
{
  "inspectionResult": {
    "inspectionResultLink": "https://search.google.com/search-console/inspect?resource_id=https://unnixa.com.br/&id=yin1MGilnC2sdKGpNFO08w&utm_medium=link&utm_source=api",
    "indexStatusResult": {
      "verdict": "NEUTRAL",
      "coverageState": "Rastreada, mas não indexada no momento",
      "robotsTxtState": "ALLOWED",
      "indexingState": "INDEXING_STATE_UNSPECIFIED",
      "lastCrawlTime": "2026-12-16T22:12:21Z",
      "pageFetchState": "SUCCESSFUL",
      "sitemap": ["https://unnixa.com.br/sitemap.xml"],
      "crawledAs": "MOBILE"
    },
    "mobileUsabilityResult": { "verdict": "VERDICT_UNSPECIFIED" }
  }
}
```

## Verificações atuais

- A página publicada respondeu HTTP 200 com HTML contendo título, descrição, produto, preço, benefícios, apresentação da loja e contatos, sem depender de JavaScript para entregar esse texto.
- Há um único canonical no HTML publicado: `https://unnixa.com.br/`. O `og:url` aponta para a mesma página e o idioma é `pt-BR`.
- Não há meta robots/googlebot com noindex no HTML publicado nem X-Robots-Tag nos cabeçalhos da resposta examinada.
- robots.txt permite os buscadores e informa o sitemap no domínio principal.
- A inspeção do Google reconhece o sitemap. O envio anterior nesta conversa foi processado com cinco URLs e nenhum erro ou aviso.
- A fonte atual confirma SSR da página, canonical próprio e inclusão no sitemap. Reveal usa `initial={false}`, sem esconder o conteúdo inicialmente.
- No navegador da prévia, conteúdo e canonical passaram com JavaScript desligado e ligado em 1280×1800 e ligado em 390×844.

## Conclusão e limite

Não foi identificado um bloqueio técnico nem uma causa comprovada para a decisão de não indexar. O resultado da API não informa canonical escolhido pelo Google nem explica a decisão. Ausência desses campos não prova um conflito de canonical, penalidade ou baixa qualidade.

Nenhuma correção de causa foi feita: alterar conteúdo ou domínio sem evidência não resolveria comprovadamente este apontamento. O domínio principal foi preservado. O apontamento permanece pendente.

Próxima verificação: abrir o link da inspeção acima na conta proprietária, executar o teste ao vivo e, se elegível, solicitar indexação. Esses comandos não são oferecidos pela API de inspeção. Uma nova inspeção posterior deverá confirmar se o Google selecionou a página para indexação.