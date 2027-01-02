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

## Merge efter riskklass

En merge till `main` publiceras direkt via GitHub Pages, både roten och `/dev/`. Inga tester körs automatiskt, så kör dem före merge.
Servern ser nya versioner i `main` men installerar först när en admin har godkänt dem.

| Klass | Vad | Vem säger ja |
|---|---|---|
| Grön | `tests/`, `tools/`, `shots/`, README-filer och omskrivningar i `dev/` som inte märks | ingen, när granskningen är godkänd |
| Gul | allt som märks i `dev/`: spel, utseende, ljud och texter | användaren före varje merge, efter bilder före och efter |
| Röd | se listan nedan | alltid användaren |

Rött är:

- release till roten, och `apk/`
- `server/`
- chatt, samtal, säkerhetskopia, inloggning, notiser (`pushSync`) och uppkoppling mellan enheter (bland annat `chat.js`, `call.js`, `gcall.js`, `backup.js` och de delarna av `app.js`)
- signeringsnycklar och utvecklarbehörighet i `fr.js` (Önskelistan)
- kontrollen av data från andra enheter: `parseMsg`, `validState`, `guestMayUpdate` och `esc` i `app.js`, och befintlig `valid` och kontroll av motspelarens drag i spelen. Ett helt nytt spel med egen `valid` är gult.
- separationen mellan dev och release (`DEV`, `LSP`, `PREFIX`, `CPREFIX`, `DIRENV`, `ENV` och prefixet i `boot.js`), och namn eller format på data som redan är sparad på enheterna
- Content-Security-Policy i `index.html`, skyddet mot inramning överst i `app.js` och logiken i `sw.js`. Att bara räkna upp versionen eller lägga till en fil i `FILES` räknas inte.
- tredjepartskod, byggflöden (`.github/`), `CLAUDE.md` och `RELEASE.md`

Regler:

- Är du osäker, välj den högre klassen. En PR med flera klasser får den högsta.
- Gul får sänkas till grön när granskaren har kontrollerat att inget märks. Röd sänks aldrig.
- Varje PR granskas av en annan tråd än den som skrev den. Ett ja gäller bara den version som visades.
- Bilder för förhandsvisning har alltid påhittade data.

## Övrigt

- `server/` innehåller den egna spelservern (PeerJS, coturn, TOTP-inloggning, brevlåda). Den driftsätts separat. Se server/README.md.
- `apk/` innehåller färdiga APK:er för release och dev.
- Den säkra chatten håller på att brytas ut till en egen produkt (kodnamn "flint"). Fråga innan större ändringar i chatten görs här.

## Hur du jobbar med användaren

- Ställ frågor när ett vägval påverkar spelupplevelsen och ge 2–3 alternativ.
- Gör små steg och committa efter varje steg som fungerar.
- Egna arbetsgrenar (`claude/…`) får pushas för att öppna en PR. Pusha aldrig direkt till `main`, och fråga före push till andra grenar (några startar byggen direkt) eller om ändringen rör `.github/`. Merge följer riskklasserna ovan.
- Fråga alltid före en release.
