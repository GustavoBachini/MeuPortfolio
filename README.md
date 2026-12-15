# Portfólio — Luiz Gustavo

Site estático (HTML, CSS e JavaScript puro, sem build) para o GitHub Pages:
https://gustavobachini.github.io/MeuPortfolio/

## Cenas ligadas ao scroll

| Seção        | O que acontece ao rolar                                        |
| ------------ | -------------------------------------------------------------- |
| Hero         | "Luiz" e "Gustavo" se afastam para os lados; o retrato recua   |
| Sobre        | as palavras acendem uma a uma                                  |
| Habilidades  | o scroll vertical move o trilho de cartões na horizontal       |
| Jornada      | a linha do tempo se preenche e acende cada marco; o ano grande acompanha |
| Projetos     | lista tipográfica; a prévia do projeto segue o cursor          |
| Certificados | chegam espalhados como um monte e se alinham                   |
| Contato      | "Vamos" e "conversar?" vêm de lados opostos e se encontram     |

A navegação é uma **hotbar de ícones** fixa embaixo da tela (os ícones perto do
cursor crescem, como o dock do macOS). O scroll da roda do mouse é suavizado com [Lenis](https://github.com/darkroomengineering/lenis)
(MIT, copiado em `assets/vendor/`).

**Acessibilidade:** se o sistema estiver com "reduzir movimento" ativo (no Windows:
*Configurações → Acessibilidade → Efeitos visuais → Efeitos de animação* desligado),
as cenas são desativadas e o site vira uma página estática. Para visualizar as cenas
mesmo assim, abra com `?motion` no endereço, por exemplo `index.html?motion`.

## Onde editar os textos

Os textos ficam no `index.html`: "Sobre" na seção `2. SOBRE` e os cartões de habilidades (com nível Avançado · Base · Iniciando) na seção `3. HABILIDADES`.

## Estrutura

```
index.html              conteúdo de todas as seções
favicon.svg
assets/
  css/style.css         paleta, layout e animações
  js/main.js            motor de scroll, navegação, lightbox, copiar e-mail
  vendor/lenis.min.js   scroll suave
  img/                  imagens em WebP
  certificados/         PDFs dos certificados
```

## Paleta

| Token       | Cor       |
| ----------- | --------- |
| `--ink`     | `#0D0D0D` |
| `--surface` | `#192618` |
| `--forest`  | `#1E401D` |
| `--leaf`    | `#4D8C30` |
| `--paper`   | `#F2F2F2` |

## Rodar localmente

```
python -m http.server 8000
```
