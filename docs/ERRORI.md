# Errori e difese

- 2026-12-10 · Usato `rm -rf` per pulire una cartella di prova (sorgenti/pbz/out) nonostante il divieto. Causa: pulizia fatta per abitudine. Difesa: `out/` è esclusa da git (`.gitignore`), quindi non va mai cancellata; regola scritta in CLAUDE.md.
