# Ki kicsoda? – Kutyás kiadás

Kitalálós társasjáték kutyafajtákkal, két játékosnak, két telefonon. Az app csak a táblát adja: a kérdéseket szóban teszitek fel egymásnak.

* 24 kutyafajta szabad licencű fotókkal (Wikimedia Commons)
* minden kártyán „?” gomb: adatlap (méret, származás, jellem, érdekesség …)
* titkos kutya választása kézzel vagy sorsolással
* offline is működik, telepíthető (PWA)

## Fejlesztés

```bash
npm install
npm run dev            # fejlesztői szerver
npm test               # motor és tartalom tesztjei
npm run typecheck
npm run build          # kész PWA: apps/web/dist
npm run validate:packs # tartalomcsomagok ellenőrzése
```

A felépítést és az új állatcsomagok hozzáadását lásd: [docs/architecture.md](docs/architecture.md).

## Telefonon való futtatás (GitHub Pages)

A `main` ágra érkező minden változás után a `.github/workflows/pages.yml` felépíti és kiteszi az appot. Egyszeri beállítás: a repóban **Settings → Pages → Build and deployment → Source: GitHub Actions**. A cím: `https://<felhasznalo>.github.io/kutyas-ki-kicsoda/`. Telefonon nyisd meg a címet, majd a böngésző menüjéből „Hozzáadás a főképernyőhöz” / „Telepítés”; az első betöltés után offline is megy.

Helyi próba ugyanazon a wifin: `npm run build -w apps/web && npm run preview -w apps/web -- --host`.
