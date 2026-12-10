# Guide giochi – istruzioni per Claude

Progetto: guide ai videogiochi come app web installabili, pubblicate con GitHub Pages (limiti propri, separati da altri progetti).

## Prima di lavorare
- Leggi il metodo: «Metodo guide videogiochi (leggimi prima)» sul Google Drive del proprietario (cartella «Metodo guide videogiochi»).
- Per Phantom Blade Zero leggi anche «Passaggio di consegne – Guida Phantom Blade Zero» (cartella «Guida Phantom Blade Zero – archivio»). Nella stessa cartella ci sono anche gli appunti delle ricerche: usali prima di cercare sul web.

## Regole
- Nomi del gioco solo italiani ufficiali; nei dati si scrivono in inglese tra `[[...]]` e `build.js` li sostituisce. Mai tradurre a mano.
- Non cambiare i `sid` dei passi (servono alle spunte già salvate).
- Dopo ogni modifica: `cd sorgenti/<gioco> && node src/build.js`, poi copia `out/pwa/*` nella cartella del gioco. Prova a 400 px di larghezza, tema chiaro e scuro, nessun errore.
- Niente comandi distruttivi (`rm -rf`, `git push --force`, `git reset --hard`).
- Niente dati personali, chiavi o password nei file: il sito è pubblico.
- Parla con il proprietario in italiano semplice, frasi corte; domande numerate con il tuo consiglio.
