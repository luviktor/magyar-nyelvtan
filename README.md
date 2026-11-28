# Betűfutam – helyesírás-kaland (POC)

Platformjáték és magyar helyesírás-gyakorló 9–10 éveseknek. Pamacs, a kis róka (vagy a beállításokban
választott másik figura) magától fut a réten.
Ha akadályhoz ér, a gép **felolvas egy szót** (a szó nem jelenik meg), a gyerek beírja, és ha
hibátlan, Pamacs átjut az akadályon. Az akadály fajtáját a soron következő szó kategóriája adja.

## Indítás

* **Dupla kattintás az `index.html`-re** – nem kell telepíteni semmit, internet sem kell
  (kivéve az Edge felhőalapú hangjait).
* Ajánlott böngésző: **Microsoft Edge** – ennek vannak a legszebb magyar hangjai
  (Noémi, Tamás – „természetes” hangok). Chrome-ban és Firefoxban a Windows magyar nyelvi
  csomagja kell (Gépház › Idő és nyelv › Nyelv és régió › Magyar › Beszéd).
* Fejlesztéshez helyi szerver is van: `node tools/serve.js` → http://127.0.0.1:8064/

## Irányítás

| Billentyű | Funkció |
|---|---|
| betűk, ékezetek | a válasz beírása (az ékezetes betűk a képernyőn lévő gombokkal is) |
| Enter | válasz beküldése / tovább |
| Tab | a szó újrahallgatása |
| Esc | szünet (menüben: vissza) |
| M | zene be/ki (amikor nem gépel a játékos) |

### Telefonon, tableten

* **Fekvő helyzetben** az első koppintás **teljes képernyőre** vált, és fekvő módba rögzíti a kijelzőt
  (a böngésző csak koppintásra enged teljes képernyőt – a „Koppints a kezdéshez!” képernyő pont ezt teszi).
  Ha valaki kilép belőle (vissza-mozdulat), a következő koppintás visszaviszi.
* **Álló telefonon** „Fordítsd el a telefont!” kérés jelenik meg (a játék szünetel); erre koppintva is
  átvált fekvő, teljes képernyős módra. Tableten álló helyzetben is elfér a kép, ott nincs ilyen kérés.
* **Kezdőképernyőre telepítve** (Chrome menü › *Hozzáadás a kezdőképernyőhöz* / *Alkalmazás telepítése*,
  a GitHub Pages-es https címről) az alkalmazás eleve teljes képernyőn, fekve indul – koppintás nélkül
  (`manifest.webmanifest`).
* **Beírás:** a telefon saját billentyűzete helyett a játék **saját, pixeles billentyűzete** csúszik be
  alulról (magyar kiosztás, minden ékezetes betű, szóköz, kötőjel, nagybetű, törlés – nyomva tartva
  ismétel –, hangszóró és *Kész*). Közben a pálya feljebb tolódik, így a feladatpanel, a figura és az
  akadály is látszik. Okok: fekve a rendszer-billentyűzet a kép felét-kétharmadát eltakarná, böngészőnként
  máshogy tologatja az oldalt, és a szójavaslataival „súgna” a helyesírásban.
  Ha valódi billentyűzetet csatlakoztatnak (és azon gépelnek), a játék magától visszavált a rejtett
  beviteli mezőre; újabb koppintásra megint a képernyő-billentyűzet jön.
* Szünet: a **II** gomb jobbra fent; a menükben **← Vissza** gomb van az Esc helyett.

## Kategóriák és akadályok

| Kategória (`tipus`) | Akadály | Jó válasz | Rossz válasz |
|---|---|---|---|
| `egybekulon` – egybe vagy külön | árok vízzel | különírt szónál átugorja; egybeírt szónál deszkákból híd épül | rövid ugrás / leszakadó híd, csobbanás |
| `jly` – j vagy ly | Pacni, a tintapaca | ráugrik, Pacni pillangóvá változik | Pacni tintával fröcsköli, Pamacs elesik |
| `hasonulas` – hasonulás | betűkocka-fal | a kockák lépcsővé rendeződnek | Pamacs nekifut a falnak |
| `dupla` – dupla mássalhangzó | dupla bokor | dupla ugrás | visszapattan a bokorról |
| `maganhangzo` – hosszú/rövid magánhangzó | cinege (repülőknél lufi vagy papírsárkány) | lehajol / leszáll, az akadály elsuhan fölötte | a madár fejbe kólintja / a lufi kidurran, a sárkány zsinórja rátekeredik |

A repülők (liba, bagoly, sárkány, robot) a cinege helyett egy szél sodorta **lufit** vagy elszabadult
**papírsárkányt** kapnak; a dupla bokron a liba, a bagoly és a sárkány **dupla szárnycsapással**,
a robot **rakétás dupla ugrással** jut át.

Új kategória felvétele: egy sor a `js/words.js` `CATS` táblájában (név, magyarázat, melyik akadály).

## Játékmenet

* Egy kör = *X* véletlenszerűen kiválasztott szó (alapból 8, a beállításokban 5–15).
  Kb. 80% az aktuális heti készletből, kb. 20% ismétlés a korábbi hetekből (főleg az elrontottak).
  A még nem begyakorolt és a gyakran elrontott szavak gyakrabban jönnek elő.
* **Hiba esetén** megjelenik, mit írt a gyerek és mi a helyes alak (eltérő betűk kiemelve,
  a hiányzó/fölösleges szóköz `␣` jellel), mellette rövid szabály/tipp. A helyes alakot le kell írni
  (kikapcsolható), majd a kör **újrakevert paklival** indul újra – az elrontott szó biztosan benne lesz.
* A pálya végén Pamacs a célkapu alatt ujjong, tűzijáték és konfetti jár.

### Gamifikáció

* pontok (gyorsasági bónusz, „újrahallgatás nélkül” bónusz, sorozat-szorzó ×1,1 … ×2,0)
* csillagok, XP és szintek (Betűpalánta → Szócsiszoló → Betűvadász → … → Betűfutam-legenda)
* körönként 1–3 csillagos értékelés, rekord pontszám készletenként
* 15 kitüntetés (pl. Hídépítő, Pacni-szelídítő, Lángoló toll, A hét mestere, Egész héten át)
* napi sorozat (hány egymást követő napon játszott)
* heti haladás: egy szó akkor „begyakorolt”, ha 3-szor egymás után hibátlanul írta be

Minden adat a böngésző `localStorage`-ában van (böngészőnként/gépenként külön).

## Figurák

A **Beállítások › Karakter** sorban választható (←/→ lapoz, Enter: figuraválasztó rácsos képernyő,
élő bemutatóval). A választás mentődik, a menük mögött futó figura és a súgó szövege is követi.

**Egyelőre csak Pamacs, a róka választható** – a többi figura meglepetés: a választóban kérdőjeles
kártya, se kép, se név. Felfedési szabály még nincs; a kódban `HT.Chars.unlock('cat')` nyit meg egy
figurát (a játékos mentésében marad, a „Haladás törlése” újra elrejti), az indulók listája
`HT.Chars.STARTERS`. A fejlesztői laborok (`dev/*.html`) továbbra is mindet mutatják.

| Figura | Név | Mozgás |
|---|---|---|
| róka | Pamacs | fut (türkiz sállal – az eredeti hős) |
| macska | Cirmi | fut, csilingelő csengővel |
| farkas | Vadóc | fut |
| sün | Tüske | fut, tüskés háttal |
| liba | Lúdmilla | **repül** |
| mókus | Mogyoró | fut, óriási kunkori farokkal |
| panda | Bambusz | fut |
| bagoly | Huhu | **repül** |
| hód | Forgács | fut, lapátfarokkal |
| tigris | Csíkos | fut |
| polip | Tapi | csápokon tipeg |
| vidra | Csobi | fut |
| T-Rex | Rexi | fut (és nem tudja magasra emelni a kezét) |
| robot | Csavar | rakétával **lebeg** |
| sárkány | Parázs | **repül**, ujjongáskor tüzet fúj |

A repülők a föld fölött lebegnek (árnyékkal), csapkodnak, ugrásnál erősebben, eséskor siklanak;
lehajláskor leszállnak és összecsukják a szárnyukat. A pálya mindenkinél ugyanaz, az akadályok
(a kategória szerint) is – de a repülők a cinege helyett lufit vagy papírsárkányt kapnak (lásd fent).

### Figuránként saját akadályjelenetek

| Figura | Akadály | Jelenet |
|---|---|---|
| hód | árok (egybeírás) | maga rágja ki a deszkákat egy farönkből, és a helyükre röpíti őket (különírásnál a rönkről rugaszkodik el) |
| sün | dupla bokor | golyóvá gömbölyödve átgurul rajta (hibánál beleakad, és kipottyan) |
| sárkány | betűkocka-fal | tűzzel megolvasztja: a kockák izzanak, összeroskadnak, a betűk elszállnak, a tócsa elpárolog (hibánál csak füst jön ki) |
| robot | dupla bokor | rakétával ugrik duplát (hibánál a rakéta csak pöfög) |
| polip | Pacni | a tinta lepereg róla, inkább összebarátkoznak: szívecskék, pacsi, aztán Pacni pillangó lesz (hibánál a saját tintafelhőjébe gabalyodik) |
| vidra | árok (különírás) | beugrik, átússza, kimászik és megrázza magát |
| panda | árok | bambuszhidat épít; különírásnál bambuszrúddal ugrik át |
| mókus | dupla bokor | két szökkenéssel a bokor tetejére ugrik, onnan a farkán ülve, mint egy szánkón, lecsúszik a bokor oldalán |
| T-Rex | betűkocka-fal | nagyot dobbant (DÜBB!), a kockák megugranak, és lépcsővé rendeződnek |
| farkas | betűkocka-fal | felüvölt, a hanghullámoktól a kockák lépcsővé rendeződnek |
| tigris | árok (különírás) | lelapul, morog, és bukfencet vetve ugrik át |
| macska | Pacni / cinege | lelapul, lecsap, és még a pillangónak is utánakap; lehajláskor csilingel a csengője |
| liba, bagoly | cinege, dupla bokor | lufi / papírsárkány elől leszáll; a bokron dupla szárnycsapással jut át |

A jelenetek a `js/obstacles.js`-ben vannak (akadályonként egy `success` és egy `fail` forgatókönyv, a figura
azonosítója szerint ágazva; a rövid leírásuk a `HT.Obstacles.SPECIAL` táblában, ezt a súgó és a főmenü
futószövege is mutatja). A figurák különleges mozdulatait a hős `act` mezője kapcsolja
(`'gnaw'`, `'fire'`, `'howl'`, `'wave'`, `'boost'`, `'slide'` …), a sün golyóját a `drawBall`, a vidra úszását a `'swim'` mód,
a bukfencet és a lejtőn megdőlést a `spin` (forgatás a `spinY` magasságú pont körül).

A **jelenet-labor** (`dev/scenes.html`) bármelyik figura × akadály × jó/rossz válasz jelenetét lejátssza
(`?c=beaver&o=gap-join&ok=1&sp=0.5`), vagy egy képre kirakja a képkockáit (`&strip=1&n=12&dt=0.15`;
repülőknél `&kind=kite` vagy `&kind=balloon`). Nem ír a mentésbe, nem beszél és nem szól.

**Új figura:** egy új fájl a `js/chars/` mappában (`HT.Chars.add({...})` – a legegyszerűbb minta a
`fox.js`), és egy `<script>` sor az `index.html`-ben (meg a `dev/lab.html`-ben és a `dev/scenes.html`-ben). Elég a fejet és a
színeket megadni; a farok, a test, a szárny, a láb és a teljes rajzolás is felülírható.

## Heti szókészlet szerkesztése

A szavak a [`data/szokeszletek.js`](data/szokeszletek.js) fájlban vannak, hetente egy blokk:

```js
HT_SZOKESZLETEK.push({
  id: '2026-48',
  cim: '48. hét – Advent előtt',
  kezdet: '2026-11-23',
  veg: '2026-11-29',
  szavak: [
    { szo: 'bagoly', tipus: 'jly', mondat: 'A bagoly éjjel vadászik.' },
    { szo: 'kézzel', tipus: 'hasonulas', mondat: 'Kézzel írtam a levelet.',
      tipp: 'kéz + -vel → kézzel. A -vel v-je hasonul: zz lesz belőle.' },
    { szo: 'meleg tea', tipus: 'egybekulon', mondat: 'A meleg tea jólesik télen.' }
  ]
});
```

* `szo` – a helyes alak (a szóköz jelzi a különírást)
* `tipus` – kategória (lásd fent)
* `mondat` – nem kötelező, a szó után felolvassa (azonos hangzású szavaknál fontos: *folyt / fojt*)
* `tipp` – nem kötelező, hiba után ezt mutatja (különben a kategória általános magyarázatát)
* `audio` – nem kötelező saját hangfelvétel (pl. `'hang/bagoly.mp3'`), ilyenkor nem a gépi hang olvas

A játék magától azt a készletet választja, amelyiknek a dátumtartományába a mai nap esik
(a menüben kézzel is választható). A mintában a 47., 48. és 49. hét szerepel.

## Felépítés

Vanilla JavaScript, nincs külső függőség, nincs build. 320×180-as belső (játék-)felbontás (C64-hangulat),
egész szorzós, pixelpontos nagyítás, kikapcsolható képcső-effekttel.

A vászon a képernyő *fizikai* felbontásán rajzol (`js/main.js`), a játékkód mégis végig 320×180-as
koordinátákkal dolgozik (a rajzolás előtt beállított nagyítással). A pixel-art így pixelpontos marad
(a játékpixel egész számú képernyőpixel), a szövegek viszont éles, sima, vektoros betűkkel
rajzolódnak. A sima betűk a Beállításokban kikapcsolhatók („Sima betűk”) – ilyenkor a régi,
pixeles betűk jelennek meg. Az indítóképernyő, a logó és a pályán lévő feliratok (RAJT, CÉL)
mindig pixelesek.

| Fájl | Tartalom |
|---|---|
| `js/palette.js` | paletta, segédfüggvények |
| `js/pixel.js` | pixel-puffer: sprite-ok rajzolása pixelenként, automatikus körvonal, dithering |
| `js/font.js` | betűkészlet: sima (vektoros: a játékhoz csomagolt Nunito, tartaléknak Verdana) és saját bitmap betűkészlet magyar ékezetekkel (ő/ű is) |
| `fonts/` | a Nunito betűtípus (`Nunito-Variable.ttf`) és licence (`OFL.txt`, SIL Open Font License 1.1) |
| `js/audio.js` | szintetizált chiptune effektek és háttérzene (Web Audio) |
| `js/speech.js` | felolvasás (Web Speech API, magyar hang választása; hangfájl támogatás) |
| `js/storage.js` | mentés, szintek, kitüntetések |
| `js/words.js` | kategóriák, pakli összeállítása, válasz-ellenőrzés, eltérés-kiemelés |
| `js/world.js` | parallaxos háttér, talaj, árok, díszletek, részecskék, célkapu |
| `js/hero.js` | a hős közös „csontváza”: pózok, fizika, lebegés/szárnycsapás, rajzoló segédek (`HT.Draw`), figura-nyilvántartás (`HT.Chars`) |
| `js/chars/*.js` | a 15 választható figura kinézete (fej, farok, test, színek, szárnyak) – fájlonként egy |
| `js/obstacles.js` | az akadályok rajza és sikeres/hibás „jelenetei” (a repülők lufija/papírsárkánya és a figuránkénti különleges jelenetek is) |
| `js/ui.js` | panelek, gombok, beviteli mező, ikonok; egér/érintés állapota (`UI.mouse`, több ujj: `UI.pointers`, `UI.taps`) |
| `js/keyboard.js` | képernyő-billentyűzet érintőképernyőhöz (magyar kiosztás, lenyomásra reagál, több ujjal is) |
| `js/game.js` | a játékmenet állapotgépe, HUD, feladat- és visszajelző panel, eredmények |
| `js/scenes.js` | indítóképernyő, főmenü, szókészlet-választó, kitüntetések, beállítások, súgó |
| `js/main.js` | méretezés, fő ciklus, bemenetek, érintéses mód (`HT.touchUI`), teljes képernyő fekve, „fordítsd el” kérés |
| `manifest.webmanifest`, `icons/` | telepíthető webalkalmazás: teljes képernyő, fekvő mód, ikon |
| `dev/lab.html` | „sprite-labor”: a figurák összes póza nagyítva (`?c=owl,fox&m=idle,run&z=3&t=1.2`) |
| `dev/scenes.html` | „jelenet-labor”: egy figura egy akadálynál, jó vagy rossz válasszal, élőben vagy filmszalagként |
| `dev/icons.html` | az alkalmazás-ikon (`icons/icon-192.png`, `icon-512.png`) előállítása a játék saját rajzolójával |

Minden grafika kódból készül (nincs kép- vagy hangfájl, nincs emoji), így a karakterek
szabadon animálhatók és színezhetők. Kivétel a telepítéshez kellő két PNG ikon – ezeket is a játék
rajzolója készíti (`dev/icons.html`).

## Bővítési lehetőségek

* **Témák:** a `World.THEMES` egyetlen adatobjektum (égbolt-, hegy-, fű-, fa- és virágszínek).
  Egy téli vagy karácsonyi változathoz elég egy új téma (+ hóesés-részecske), és a dátum vagy
  a szint alapján választani.
* **Nehezedő pályák:** a `Game.startRound` állítja össze a pályát – a körszámtól függően
  sűríthetők az akadályok, gyorsítható a futás, bekerülhetnek kombinált akadályok.
* **Több játékos-profil**, tanári összesítő (melyik szót ki rontja), szókészlet importálása
  szövegfájlból, saját hangfelvételek.

## Ismert korlátok (POC)

* A felolvasás minősége a böngésző/rendszer magyar hangján múlik. Magyar hang nélkül a játék
  figyelmeztet; teszteléshez a beállításokban bekapcsolható a „Szó felvillantása” (alapból KI).
* A teljes képernyő böngészőben csak koppintásra kapcsolhat be (biztonsági szabály); igazán automatikusan
  a kezdőképernyőre telepített változat indul teljes képernyőn. iPhone-on a Safari nem enged teljes
  képernyőt weboldalnak – ott a telepített (kezdőképernyős) változat a megoldás.
* Egyetlen helyi játékosprofil.
