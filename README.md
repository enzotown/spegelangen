# Spegelängen — gör andra sidan likadan

Kotten står vid spegeldammen med en tavla. Bara ena halvan av bilden är färdig; den andra
sidan är tom och väntar på att bli spegelvänd. Barnet drar färgbrickor till de tomma rutorna,
och när båda sidorna är lika vaknar bilden och en stjärna flyger upp till hyllan.

## Vad spelet tränar

- **Spegelsymmetri (reflektion)** — att en bild kan vikas längs en linje och bli likadan på båda sidor.
- **Rumslig karta** — att hitta rutan som ligger lika långt från spegellinjen, fast på andra sidan.
- **Färgmatchning och finmotorik** — dra rätt bricka till rätt ruta, med stora ytor och ingen tidspress.
- **Uthållighet** — fyra bilder till en fest, utan poäng som kan dras ifrån.

## Så spelar man

1. Tryck BÖRJA. Tavlan visar en halv bild till vänster om den streckade spegellinjen.
2. Dra en färgbricka från brickraden till en av de svaga konturerna på höger sida — eller tryck
   på brickan och sedan på rutan.
3. Rätt färg låser rutan med ett pling. Fel färg studsar tillbaka, låter mjukt, och efter två
   försök lyser rätt bricka i brickraden.
4. När alla rutor är fyllda blir bilden hel: en stjärna flyger till hyllan och nästa bild kommer.
5. Efter fjärilen, stjärnan, fisken och blomman kommer festen där varje bild kan tryckas på och
   höras igen. Den runda knappen startar om från början.

## Bilderna

| Bild | Färger | Rutor på höger sida |
| --- | --- | --- |
| Fjärilen | röd, grön | 5 |
| Stjärnan | gul, orange | 6 |
| Fisken | blå, gul | 6 |
| Blomman | rosa, gul, grön | 8 |

Fjärilen har en ritad kropp med antenner på spegellinjen, fisken har ett öga på varje sida och
blomman en stjälk med två blad — allt spegelvänt, så att figuren först blir en hel bild.

## Teknik

En sida, `index.html` + `app.js`, ingen byggen och inga beroenden. Canvas ritas om varje bild­
ruta och räknar layouten från `innerWidth`/`innerHeight`, så porträtt, landskap och rotation
fungerar utan omladdning. Ljudet är WebAudio (startar på första pekningen) och rösten är
förinspelade MP3-filer från Shipholms TTS (`ljud/`), med webbläsarens talsyntes som reserv.
Service workern precachar sidan så att andra besöket fungerar offline.

## Bra att veta

- Ingen förlust, inga minuspoäng, ingen tidsgräns, inga konton och ingen reklam.
- Innehållet (bilderna, texterna och röstrad­erna) är AI-skrivet när spelet byggdes. Inget skickas
  till AI när barnet spelar, inget barns data lämnar enheten och barnet kan inte få ett oväntat svar.
- Testkrok för genomspelning: `window.__sp` med `state()`, `alla()`, `ratt(c,r)`, `fel(c,r)`,
  `nasta()`, `fest()` och `errs()`.