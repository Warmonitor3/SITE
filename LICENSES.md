# Third-party material

This site uses three things that War Monitor did not make.

## Archivo typeface

- Files: `assets/fonts/archivo-latin.woff2`, and the fixed-weight copies in `tools/fonts/` that are used only to make the media kit PDF
- Copyright 2020 The Archivo Project Authors (https://github.com/Omnibus-Type/Archivo)
- Licence: SIL Open Font License 1.1. The full text is in `assets/fonts/OFL.txt` and `tools/fonts/OFL.txt`.

## Newsreader typeface

- Files: `assets/fonts/newsreader-latin-*.woff2`
- Copyright 2020 The Newsreader Project Authors (https://github.com/productiontype/Newsreader)
- Licence: SIL Open Font License 1.1. The full text is in `assets/fonts/OFL-newsreader.txt`.

## Map data

- Files: `_includes/theatre-map.html`, `assets/img/map.svg`
- Source: Natural Earth, 1:50m land and countries (https://www.naturalearthdata.com). Public domain.
- The locator maps beside the example reports (`_includes/locator-*.svg`) use Natural Earth 1:10m countries, drawn by `tools/make-locators.mjs`.
- The shapes were simplified and redrawn by `tools/make-map.mjs`. No national borders are drawn. Crimea is drawn as part of Ukraine.

No theme, starter or component library was used. All layout code and the logo were written for this site.
