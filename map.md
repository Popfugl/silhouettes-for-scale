# PhysCAD-Silhouettes (offentligt: Popfugl/silhouettes-for-scale)

PhysCAD-plugin, der indsætter PSVG's størrelsessilhuetter som skitser.

- `src/`: pluginnets kilder (plugin.json, main.js uden data, band.html/js = det svævende skala-panel, icon.svg)
- `tools/build.js`: læser `tools/items.json` + SVG'erne i `~/dev/psvg-silhouettes/final-s` og skriver `plugin/` (main.js med data foran) og `dist/silhouettes-for-scale.physcadplugin`
- `plugin/`: genereret; det er den mappe, man peger "Developer: load from folder…" på
- Byg: `node tools/build.js`
- `test/band-test.html` + `test/serve.js`: skala-panelet med et falsk PhysCAD-kamera og en zoom-skyder (launch.json: `physcad-band-test`)

- `feature-request/`: text (`request.md`) and picture (`now-vs-wanted.png`, built by `make.py` from two PhysCAD captures) for PhysCAD's feature requests, 13/12-2026
- 0.3.1: `panelOpened`/`panelClosed` keep `bandOpen` right when the panel is closed with its X
- Deling (17/12): README.md, CREDITS.md (genereret fra items.json), LICENSE (MIT for koden), docs/now-vs-wanted.png. Git lokalt; offentligt repo + release kun efter Lausts ja.
- 0.3.3 (30/12-2026): ny mariehøne (tegnet af Claude) og giraf (Matthew Speight, spejlet), så alle 27 er CC0. `tools/items.json` skal være magen til `~/dev/psvg-silhouettes/items.json`: pluginnet og PSVG 0.330.2 bruger samme sæt
- 0.3.4 (1/1-2027): butiksbeskrivelse, `homepage` og `license` i plugin.json (beskrivelse højst 600 tegn; de første ca. 3 linjer ses i fliserne). `store/screenshot.png` (1600 × 680) er et ægte PhysCAD-billede med en neutral fuglehus-model i et 897 px højt vindue, hvor pluginnets gæt på visningens højde passer. Kategori: Utilities
- 0.3.5 (1/1-2027): nyt butiksbillede; fuglehusets hul er 66 mm, så spurven ser ud til at passe i det
