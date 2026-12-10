# Architektúra

A játék négy, egymásra épülő rétegből áll. A szabály: **minden réteg csak az alatta lévő publikus API-ját használja**, a motor semmit nem tud a megjelenítésről, a felület pedig semmit nem tud a szabályokról.

```
┌──────────────────────────────────────────────┐
│ apps/web  – PWA héj (manifest, service worker, offline)
│           – UI (React): képernyők, kártyák, adatlap
│           – i18n (src/i18n/*.json), téma (src/theme/theme.css)
├──────────────────────────────────────────────┤
│ packages/content – pack-loader (sémavalidálás, kereszthivatkozások)
│                  – packs/<állat>/ tartalomcsomagok (csak JSON + képek)
├──────────────────────────────────────────────┤
│ packages/core – tiszta TypeScript játékmotor (nincs DOM)
└──────────────────────────────────────────────┘
```

## Mappaszerkezet

```
packages/
  core/                 játékmotor + unit tesztek
    src/types.ts        GameState, Command, GameMode, hibakódok
    src/engine.ts       createEngine(), dispatch()
    src/modes.ts        játékmódok (classic)
    src/selectors.ts    remainingCards(), isGameState() …
    src/rng.ts          determinisztikus, szerializálható véletlen
  content/
    src/loader.ts       loadPack(): validálás és betöltés
    packs/
      pack.schema.json  minden csomag manifestjének sémája
      dogs/
        pack.json       manifest: azonosító, cím, kártyák sorrendje, adatlap-mezők
        schema.json     egy kártya (fajta) JSON-sémája
        entries/*.json  kártyánként egy fájl
        images/*        fotók
    scripts/
      image-sources.json   melyik kép honnan jön
      fetch-images.mjs     szabad licencű fotók letöltése a Wikimedia Commonsról
apps/
  web/                  React + Vite + vite-plugin-pwa
docs/architecture.md
```

## 1. Játékmotor (`packages/core`)

* Tiszta függvény: `engine.dispatch(state, command) → { ok, state, error? }`. A bemenő állapotot soha nem módosítja.
* Az állapot (`GameState`) sima JSON: elmenthető `localStorage`-ba, és visszatöltve ugyanúgy folytatható. A véletlenszám-generátor állapota is benne van (`rngState`), így a sorsolás is reprodukálható.
* Parancsok: `startGame`, `chooseSecret`, `randomSecret`, `toggleCard`, `reset`.
* Fázisok: `setup → choosingSecret → playing`, a `reset` visszavisz `setup`-ba.
* A motor csak kártya-azonosítókat ismer, a tartalomról (kutya, név, kép) semmit.

### Játékmódok

A szabályok egy `GameMode` objektumban vannak, nem a kódban:

```ts
{
  id: 'classic',
  boardSize: 24,               // vagy 'all'
  shuffleBoard: false,          // classic: csomagsorrend → a két telefonon ugyanaz a tábla
  secretSelection: { manual: true, random: true },
  allowEliminatingSecret: true,
}
```

Új mód hozzáadása: új `GameMode` a `modes.ts`-ben (vagy `createEngine({ modes: [...] })`). A UI a mód kapcsolóit olvassa (pl. csak akkor mutatja a „Véletlen kutya” gombot, ha `secretSelection.random`), így a felülethez nem kell nyúlni.

## 2. Tartalomcsomagok (`packages/content/packs`)

Új állat (pl. macskák) hozzáadása **kód nélkül**:

1. Hozz létre egy `packs/cats/` mappát.
2. `pack.json`: `id`, `title`, `entries` (azonosítók sorrendben), `factFields` (az adatlap mezői és magyar címkéi; `type: "text"` vagy `"list"`).
3. `schema.json`: egy kártya sémája (a kutyásat érdemes lemásolni és a `facts` részt átírni).
4. `entries/<id>.json` minden kártyához, `images/<id>.jpg` a fotókhoz (vagy töltsd ki a `scripts/image-sources.json`-t és futtasd: `npm run fetch-images -w packages/content -- cats`).
5. `npm run validate:packs` ellenőrzi az egészet.

A web app `import.meta.glob`-bal automatikusan felveszi az összes mappát; ha több csomag van, a kezdőképernyőn választani lehet.

### Validálás (`loadPack`)

* JSON Schema (Ajv) a manifestre és minden kártyára,
* a `pack.json` listája és a kártyafájlok egyeznek-e,
* minden `factFields` mező megvan-e a megfelelő típussal,
* létezik-e minden képfájl.

Hibánál `PackValidationError` jön az összes probléma listájával. Ugyanez fut le a teszteknél (`packs.test.ts`) és a böngészőben betöltéskor.

### Fotók és licencek

Minden kártya `image` mezője tartalmazza a szerzőt, a licencet, a licenc URL-jét és a forrásoldalt. A `fetch-images.mjs` csak CC0, Public Domain, CC BY és CC BY-SA licencű képet fogad el. A licenceket az app „Képek forrásai” oldala és minden adatlap alja is mutatja (a CC BY/BY-SA ezt megköveteli).

## 3. Felület (`apps/web`)

* React; csak a `@kikicsoda/core` és `@kikicsoda/content` publikus exportjait használja.
* `src/game/useGame.ts` az egyetlen kapocs a motorhoz: parancsokat küld, állapotot kap vissza, és minden változás után ment.
* Szövegek: `src/i18n/hu.json` (új nyelv = új JSON fájl). A csomagok szövegei `{ "hu": "…" }` alakúak, így ezek is fordíthatók.
* Téma: `src/theme/theme.css` CSS-változói (színek, lekerekítés, oszlopszám); sötét mód automatikusan.

## 4. PWA

`vite-plugin-pwa` (Workbox `generateSW`): az app héja **és az összes fotó** előtöltődik a gyorsítótárba, így az első megnyitás után a játék teljesen offline működik, és telepíthető a kezdőképernyőre. `base: './'`, így bármilyen almappából kiszolgálható (pl. GitHub Pages).

## Két telefon szinkron nélkül

A classic mód nem keveri a táblát: mindkét telefonon ugyanaz a 24 kártya ugyanabban a sorrendben jelenik meg, így a játékosok könnyen egyeztetnek. Ha egyszer egy csomagban 24-nél több kártya lesz, egy közös „játékkód” (seed) módot lehet hozzáadni, amely mindkét telefonon ugyanazt a véletlen táblát adja – ehhez a motor már most determinisztikus.
