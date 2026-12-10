# Guide giochi

Guide complete ai videogiochi, da usare sul telefono come app installabile (funzionano anche senza internet).

- Pagina iniziale: https://kur0chanx.github.io/guide-giochi/
- Phantom Blade Zero: https://kur0chanx.github.io/guide-giochi/pbz/

## Come è fatto

- `pbz/` → l'app pubblicata di Phantom Blade Zero (pagina, dati `guide.json`, icone, `manifest.webmanifest`, `sw.js` per l'uso offline).
- `sorgenti/pbz/` → i sorgenti per ricostruirla:
  - `data/` dati della guida (storia, missioni, boss, equipaggiamento, voti, nomi italiani ufficiali);
  - `src/build.js` monta tutto, `src/template.html` è la pagina, `src/mkicon.js` crea le icone.

## Aggiornare l'app

```
cd sorgenti/pbz
node src/build.js          # crea out/artifact, out/pwa e il file offline
cp out/pwa/* ../../pbz/    # copia l'app aggiornata nella cartella pubblicata
```

Poi caricare le modifiche: GitHub Pages ripubblica da solo in un paio di minuti.

## Guide nuove

Ogni gioco ha la sua cartella (es. `onimusha/`) e i suoi sorgenti in `sorgenti/<gioco>/`. Il metodo da seguire è nel documento «Metodo guide videogiochi (leggimi prima)» sul Google Drive di Mario (05 Giochi e hobby › Metodo guide videogiochi).
