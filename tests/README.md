# Tester (Playwright)

Starta en webbserver i repots rot (`python3 -m http.server 8811`) och för onlinetester en PeerJS-server på port 9000. Kör sedan:

- `node tests/rules.js` – regeltester för alla spel (kända lägen och kantfall)
- `node tests/fuzz.js c4,fia,hjarter,...` – hela partier med datorspelare blandat med ogiltiga drag; kontrollerar att tillståndet alltid är giltigt och att dolda kort aldrig syns hos gäster
- `node tests/gfx.js` – skärmbilder och automatiska layoutkontroller på fem skärmstorlekar
- `node tests/multi.js fia 4` – onlinespel med flera mobiler, avhopp och återkomst, returmatch
- `TOK=… node tests/echo.js` – ekokompisen via den egna servern: chatt-eko, ping, samtal med ljud och bild, uppläst citat
- `UA=… TA=… UB=… TB=… UC=… TC=… node tests/dir.js` – användarlistan: vanliga användare ser varandra (inte admin), meddelanden utan kontaktförfrågan och samtal
- `UA=… TA=… UB=… TB=… node tests/push.js` – notiser: registrering med falsk push-tjänst (https-mock på 9443, servern med `NODE_EXTRA_CA_CERTS`), push för meddelande och "din tur", bara kategorin skickas
- `TOK=… node tests/today.js` – Idag: hälsning och dagsform (även dold), lugnt läge, dagens kod, akvariet, ljudlandskap, säkerhetskopia till servern och återställning på ny enhet
- `node tests/ghost.js` – spökbil i Sommarvägen: första åket sparas, andra åket kör mot det
- `node tests/style.js` – utseende: världar, accentfärg, dekor, rörelse, textstorlek, ikonstil, och att varje spelruta behåller sin färg och får egen ikon
- `node tests/spelbakgrund.js` – bakgrunden i spelen (dämpad, spelbord, hela världen), läsbar text även i den ljusa världen, att korten och bräden får plats på mobil, platta och dator, och att spelet ligger still under partiet
- `node tests/backar.js` – slalombackarna följer de uppmätta backarna: höjder, lutning, läge på kartan, styrning rakt fram, portarnas vridning, och samma bana när höjdfilen saknas
- `node tests/fjallkarta.js` – 3D-pistkartan i slalom: uppmätta höjder mot publicerade, pisternas ordning och lutning, jämn kamera som aldrig går i marken, flygturen före start (hoppa över, av-läge, utan höjddata, lämna spelet) och kartan i menyn. Andra tester får ingen flygtur; sätt `window.__fkIntro=1` för att slå på den
- `node tests/kortbord.js` – kortbordet i Vändtia, Finns i sjön och Hjärter: hela partier spelas och efter varje drag jämförs korten på skärmen med spelets läge (inga dubbletter, inga osynliga kort, inget som hänger kvar i luften)
- `node tests/aquarium.js` – akvariet: delfinen simmar i mjuka bågar, fastnar inte på botten, hämtar mat och stiger igen
- `node tests/boot.js` – start utan blink: färgerna sätts innan något ritas, gamla hälsningen och vanliga spelrutor syns aldrig
- `node tests/compat.js [mapp]` – kompatibilitet med iPadOS 15/Safari 15: syntax, reguljära uttryck, funktioner och CSS (körs utan webbläsare; kräver acorn)
- `node tests/stability.js` – fel fångas och sparas, trasig del tar inte ner startsidan, vänligt felkort, felrapport utan personuppgifter, lugnare utseende på äldre enheter
- `node tests/quickster.js` – Quickster: teman, import, utskrift med fram- och baksida mitt för varandra, läsbar QR-kod, skanning med kamera och trasig sparad data
- `node tests/quickspel.js` – Quickster digitalt: reglerna och ett helt parti på samma enhet. `node tests/quickspel.js online 3` spelar online (PeerJS-server på port 9001)
- `node tests/gammalsida.js` – uppdatering medan startsidan laddas långsamt: gammal startsida med nya skript laddas om en gång, men aldrig när sidan öppnades med en länk (kräver ingen server)
- `node tests/welcome.js` – guidad start: visas för nya, inte för befintliga eller mitt i en inbjudan; namn, värld och delfinnamn sparas
- `UA=… TA=… UB=… TB=… node tests/multidev.js` – samma konto på två enheter: en person i kontakterna, meddelanden till båda enheterna, svar i samma konversation, synk av egna meddelanden, samtal till enheten som är online
