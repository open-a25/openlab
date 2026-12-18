# Lizenzen

OpenLab liefert diese freien Bibliotheken mit (Ordner `vendor/`). Sie werden nicht von fremden Servern geladen.

| Bibliothek | Fassung | Lizenz | Lizenztext |
|---|---|---|---|
| PDF.js (Mozilla) | 3.11.174, „legacy“-Build | Apache-2.0 | `vendor/pdfjs/LICENSE` |
| JSZip | 3.10.1 | MIT oder GPLv3 (OpenLab nutzt sie unter MIT) | `vendor/jszip/LICENSE.md` |
| Tesseract.js | 5.1.1 | Apache-2.0 | `vendor/tesseract/LICENSE.md` |
| tesseract.js-core | 5.1.1 | Apache-2.0 | `vendor/tesseract/core/LICENSE` |
| Tesseract-Sprachdaten (tessdata, 4.0.0_best_int) | deu, eng, fra, spa, ita, lat, tur, por, nld, pol, rus, ukr, ell, ara | Apache-2.0 | aus `@tesseract.js-data/*` 1.0.0 |
| KaTeX | 0.19.1 (JS, CSS, WOFF2-Schriften) | MIT | `vendor/katex/LICENSE` |
| sql.js | 1.17.0 (`sql-wasm-browser`) | MIT (SQLite selbst: gemeinfrei) | `vendor/sqljs/LICENSE` |
| fzstd | 0.1.1 | MIT | `vendor/fzstd/LICENSE` |

Herkunft: npm-Registry (`pdfjs-dist`, `jszip`, `tesseract.js`, `tesseract.js-core`, `katex`, `sql.js`, `fzstd`) und `@tesseract.js-data/<sprache>` über jsDelivr.

Schriften: OpenLab nutzt die Systemschrift des Geräts. Symbole, App-Symbol und Animationen sind für OpenLab selbst gezeichnet.
