# FrauLeins game board (repo: stjarndelfin-yatzy)

Spelsamling som PWA för en 12-åring: Yatzy, kortspel, Ordfajt, slalom, chatt, samtal med mera.
Publiceras via GitHub Pages: https://dadcoo1.github.io/stjarndelfin-yatzy/
Allt i appen och i commit-meddelandena skrivs på svenska.

## Stil och målgrupp

- Rymd, hav, delfiner och blått som grund, med inslag av rosa och leopard.
- Lekfullt men tydligt. Ska fungera på mobil, platta och dator samt på äldre iPad (iPadOS 15/Safari 15).
- Typsnittet är Fredoka (finns lokalt i `fonts/`).

## Arbetsgång: dev först, alltid

- Bygg och ändra **bara i `dev/`**. Rör aldrig rotens filer utom vid en release.
- Release sker först när användaren uttryckligen säger att dev är godkänd. Se RELEASE.md.
  - Kopiera alla filer från `dev/` till roten **utom** `dev/manifest.webmanifest` och `dev/icon-*.png`.
  - Sätt `APP_VERSION` i `app.js` och `?v=` på skripten i `index.html` till dev-versionen utan `-dev`.
  - Räkna upp `CACHE` i rotens `sw.js` ett steg från förra releasen. Release och dev har egna räknare.
  - Committa som "Release <version>: <kort beskrivning>".
- Vid varje ändring i dev: räkna upp `APP_VERSION` i `dev/app.js` (format `ÅÅÅÅ.MM.DD.N-dev`), `?v=` i `dev/index.html` och `CACHE` i `dev/sw.js`, annars får telefonerna inte den nya versionen.
- En ny `.js`-fil eller resurs måste läggas till i `FILES` i `sw.js`, annars fungerar den inte offline.
- Testversionen skiljs automatiskt från release via sökvägen `/dev/`: prefixet `dev:` i lagringen, egna spelkoder och egen cache. Bryt aldrig den separationen.

## Säkerhet (måste följas)

- Content-Security-Policy i `index.html`: **inga inline-skript**, varken `<script>…</script>` eller `onclick=`. All kod ligger i `.js`-filer.
- Allt som kommer från andra enheter (spel, chatt) valideras strikt och skrivs ut via `esc()`.
- Tredjepartskod (`peerjs.min.js`, `qr.js`) är oförändrade npm-kopior. Ändra dem inte. Byt bara version efter `npm audit`.
- Testkrokar (till exempel `CHAT.__test`) får bara finnas när `DEV` är sann.
- Lägg aldrig hemligheter, tokens eller lösenord i repot.

## Tester

Playwright-tester ligger i `tests/`. Se tests/README.md.

- Starta `python3 -m http.server 8811` i repots rot. Onlinetester kräver dessutom en PeerJS-server på port 9000.
- Kör tester för det du har ändrat. Kör alltid `node tests/rules.js` vid ändrade spelregler och `node tests/compat.js dev` före en release.
- Nya spel och funktioner får egna tester i samma stil.

## Övrigt

- `server/` innehåller den egna spelservern (PeerJS, coturn, TOTP-inloggning, brevlåda). Den driftsätts separat. Se server/README.md.
- `apk/` innehåller färdiga APK:er för release och dev.
- Den säkra chatten håller på att brytas ut till en egen produkt (kodnamn "flint"). Fråga innan större ändringar i chatten görs här.

## Hur du jobbar med användaren

- Ställ frågor när ett vägval påverkar spelupplevelsen och ge 2–3 alternativ.
- Gör små steg och committa efter varje steg som fungerar.
- Fråga innan du pushar eller gör en release.
