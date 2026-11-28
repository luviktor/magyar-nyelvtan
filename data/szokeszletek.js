/* =====================================================================
   BETŰFUTAM – HETI SZÓKÉSZLETEK
   =====================================================================
   Új hét felvétele: másold le az egyik blokkot (HT_SZOKESZLETEK.push(...)),
   írd át az azonosítót, a címet, a dátumokat és a szavakat.

   A játék automatikusan azt a készletet választja, amelyiknek a
   kezdet–vég tartományába a mai nap esik. A korábbi hetek szavaiból
   kb. 20% ismétlésként bekerül (főleg az elrontottak).

   Egy szó mezői:
     szo     – a helyes írásmód (ezt kell beírni; a gép ezt olvassa fel)
     tipus   – a kategória, ez határozza meg az akadályt:
                 'jly'          j vagy ly            → Pacni, a tintapaca
                 'hasonulas'    hasonulás            → betűkocka-fal
                 'dupla'        dupla mássalhangzó   → dupla bokor
                 'egybekulon'   egybe vagy külön     → árok (szóközzel = külön)
                 'maganhangzo'  hosszú/rövid magánh. → cinege
     mondat  – (nem kötelező) példamondat, a szó után ezt is felolvassa.
               Az azonos hangzású szavaknál (pl. folyt / fojt) fontos!
     tipp    – (nem kötelező) magyarázat, amit hiba után mutat.
     audio   – (nem kötelező) saját hangfájl, pl. 'hang/golya.mp3'
               (ha meg van adva, a gépi felolvasás helyett ezt játssza le)
   ===================================================================== */
window.HT_SZOKESZLETEK = window.HT_SZOKESZLETEK || [];

HT_SZOKESZLETEK.push({
  id: '2026-47',
  cim: '47. hét – Őszi séta',
  kezdet: '2026-11-16',
  veg: '2026-11-22',
  szavak: [
    { szo: 'gólya', tipus: 'jly', mondat: 'A gólya ősszel délre repül.' },
    { szo: 'folyó', tipus: 'jly', mondat: 'A folyó partján sétáltunk.', tipp: 'Rokon szava a folyik – mindkettő ly-nal.' },
    { szo: 'király', tipus: 'jly', mondat: 'A király aranykoronát visel.' },
    { szo: 'tojás', tipus: 'jly', mondat: 'A tojás héja fehér.' },
    { szo: 'lyuk', tipus: 'jly', mondat: 'A zoknim sarkán egy lyuk van.' },
    { szo: 'papagáj', tipus: 'jly', mondat: 'A papagáj szépen beszél.' },

    { szo: 'népdal', tipus: 'hasonulas', mondat: 'Ez a népdal nagyon régi.', tipp: 'nép + dal. Kiejtve [nébdal], de a nép szót nem változtatjuk meg.' },
    { szo: 'kútba', tipus: 'hasonulas', mondat: 'A vödör beleesett a kútba.', tipp: 'kút + -ba. Kiejtve [kúdba], írásban megmarad a t.' },
    { szo: 'dobta', tipus: 'hasonulas', mondat: 'Peti messzire dobta a labdát.', tipp: 'dob + -ta. Kiejtve [dopta], de a dob szó b-vel marad.' },
    { szo: 'színpad', tipus: 'hasonulas', mondat: 'A színpad tele volt virággal.', tipp: 'szín + pad. Kiejtve [szímpad], írásban n marad.' },
    { szo: 'egészség', tipus: 'hasonulas', mondat: 'Az egészség a legfontosabb.', tipp: 'egész + -ség. Kiejtve [egésség], de írásban megmarad az egész.' },

    { szo: 'állat', tipus: 'dupla', mondat: 'A kedvenc állatom a mókus.' },
    { szo: 'hattyú', tipus: 'dupla', mondat: 'A hattyú a tavon úszik.', tipp: 'Hosszú ty: tty. Kétjegyű betűnél csak az első jegyet kettőzzük.' },
    { szo: 'otthon', tipus: 'dupla', mondat: 'Ma otthon maradunk.' },
    { szo: 'toll', tipus: 'dupla', mondat: 'Ez a toll nem fog.' },
    { szo: 'reggel', tipus: 'dupla', mondat: 'Reggel korán keltem.' },

    { szo: 'hóember', tipus: 'egybekulon', mondat: 'A hóember orra egy répa.', tipp: 'Összetett szó (hó + ember): egy dolgot nevez meg, ezért egybeírjuk.' },
    { szo: 'vasút', tipus: 'egybekulon', mondat: 'A vasút mellett lakunk.', tipp: 'Összetett szó (vas + út): egybeírjuk.' },
    { szo: 'piros alma', tipus: 'egybekulon', mondat: 'A tálban egy piros alma van.', tipp: 'Milyen alma? Piros. A tulajdonságot jelölő szót külön írjuk.' },
    { szo: 'napraforgó', tipus: 'egybekulon', mondat: 'A napraforgó a nap felé fordul.', tipp: 'Növény neve, egy szóba írjuk.' },
    { szo: 'magas fa', tipus: 'egybekulon', mondat: 'A kertben áll egy magas fa.', tipp: 'Milyen fa? Magas. Külön írjuk.' },

    { szo: 'tűz', tipus: 'maganhangzo', mondat: 'A kandallóban ég a tűz.' },
    { szo: 'erdő', tipus: 'maganhangzo', mondat: 'Az erdő tele van gombával.' },
    { szo: 'szúnyog', tipus: 'maganhangzo', mondat: 'Egy szúnyog zümmög a fülem mellett.' },
    { szo: 'csütörtök', tipus: 'maganhangzo', mondat: 'Ma csütörtök van.', tipp: 'Mindhárom magánhangzó rövid: cs-ü-t-ö-r-t-ö-k.' },
    { szo: 'hűvös', tipus: 'maganhangzo', mondat: 'Hűvös szél fúj.' }
  ]
});

HT_SZOKESZLETEK.push({
  id: '2026-48',
  cim: '48. hét – Advent előtt',
  kezdet: '2026-11-23',
  veg: '2026-11-29',
  szavak: [
    { szo: 'bagoly', tipus: 'jly', mondat: 'A bagoly éjjel vadászik.' },
    { szo: 'hely', tipus: 'jly', mondat: 'Ez a hely nagyon kényelmes.' },
    { szo: 'pálya', tipus: 'jly', mondat: 'A pálya végén vár a cél.' },
    { szo: 'osztály', tipus: 'jly', mondat: 'Az osztály kirándulni megy.' },
    { szo: 'fejsze', tipus: 'jly', mondat: 'A fejsze nyele fából van.' },
    { szo: 'muszáj', tipus: 'jly', mondat: 'Most muszáj sietnünk.' },
    { szo: 'pehely', tipus: 'jly', mondat: 'Egy pehely hullott az orromra.' },

    { szo: 'kézzel', tipus: 'hasonulas', mondat: 'Kézzel írtam a levelet.', tipp: 'kéz + -vel → kézzel. A -vel v-je hasonul: zz lesz belőle.' },
    { szo: 'vonattal', tipus: 'hasonulas', mondat: 'Vonattal utazunk a nagymamához.', tipp: 'vonat + -val → vonattal. A v hasonul a t-hez.' },
    { szo: 'zöldség', tipus: 'hasonulas', mondat: 'A zöldség egészséges.', tipp: 'zöld + -ség. Kiejtve [zöltség], de a zöld d-vel marad.' },
    { szo: 'különböző', tipus: 'hasonulas', mondat: 'Különböző színű ceruzáim vannak.', tipp: 'Kiejtve [külömböző], de írásban n-nel: különböző.' },
    { szo: 'kulccsal', tipus: 'hasonulas', mondat: 'Kulccsal nyitom ki az ajtót.', tipp: 'kulcs + -val → kulccsal. A cs-t úgy kettőzzük, hogy csak a c-t írjuk kétszer: ccs.' },

    { szo: 'hosszú', tipus: 'dupla', mondat: 'Hosszú volt az út hazáig.', tipp: 'Hosszú sz: ssz.' },
    { szo: 'könnyű', tipus: 'dupla', mondat: 'Ez a feladat könnyű.', tipp: 'Hosszú ny: nny.' },
    { szo: 'meggy', tipus: 'dupla', mondat: 'A meggy savanykás.', tipp: 'Hosszú gy: ggy.' },
    { szo: 'csillag', tipus: 'dupla', mondat: 'Fényes csillag ragyog az égen.' },
    { szo: 'mennyi', tipus: 'dupla', mondat: 'Mennyi alma van a kosárban?', tipp: 'Hosszú ny: nny.' },

    { szo: 'feketerigó', tipus: 'egybekulon', mondat: 'A feketerigó a kertben énekel.', tipp: 'Egy madárfaj neve, ezért egybeírjuk.' },
    { szo: 'hóesés', tipus: 'egybekulon', mondat: 'Egész éjjel tartott a hóesés.', tipp: 'Összetett szó (hó + esés): egybeírjuk.' },
    { szo: 'iskolatáska', tipus: 'egybekulon', mondat: 'Az iskolatáska nagyon nehéz.', tipp: 'Összetett szó (iskola + táska): egybeírjuk.' },
    { szo: 'meleg tea', tipus: 'egybekulon', mondat: 'A meleg tea jólesik télen.', tipp: 'Milyen tea? Meleg. Külön írjuk.' },
    { szo: 'puha párna', tipus: 'egybekulon', mondat: 'Puha párna van az ágyamon.', tipp: 'Milyen párna? Puha. Külön írjuk.' },
    { szo: 'sárgarépa', tipus: 'egybekulon', mondat: 'A sárgarépa narancssárga.', tipp: 'Növény neve, egybeírjuk.' },

    { szo: 'tükör', tipus: 'maganhangzo', mondat: 'A tükör a falon lóg.', tipp: 'Mindkét magánhangzó rövid: tükör.' },
    { szo: 'cipő', tipus: 'maganhangzo', mondat: 'Az új cipő kicsit szorít.' },
    { szo: 'gyűrű', tipus: 'maganhangzo', mondat: 'Ez a gyűrű aranyból van.', tipp: 'Mindkét ű hosszú: gyűrű.' },
    { szo: 'tündér', tipus: 'maganhangzo', mondat: 'A tündér varázspálcát lenget.' },
    { szo: 'szünet', tipus: 'maganhangzo', mondat: 'Most szünet van.', tipp: 'Rövid ü: szünet.' }
  ]
});

HT_SZOKESZLETEK.push({
  id: '2026-49',
  cim: '49. hét – Télapó hete',
  kezdet: '2026-11-30',
  veg: '2026-12-06',
  szavak: [
    { szo: 'golyó', tipus: 'jly', mondat: 'A golyó végiggurult a padlón.' },
    { szo: 'karvaly', tipus: 'jly', mondat: 'A karvaly gyors ragadozó madár.' },
    { szo: 'sajt', tipus: 'jly', mondat: 'A sajt lyukas és finom.' },
    { szo: 'gereblye', tipus: 'jly', mondat: 'A gereblye a fészerben van.' },
    { szo: 'kályha', tipus: 'jly', mondat: 'A kályha melegen duruzsol.' },
    { szo: 'ajándék', tipus: 'jly', mondat: 'Ez az ajándék neked szól.' },

    { szo: 'vízpart', tipus: 'hasonulas', mondat: 'A vízpart tele van kaviccsal.', tipp: 'víz + part. Kiejtve [víszpart], de a víz z-vel marad.' },
    { szo: 'rakd', tipus: 'hasonulas', mondat: 'Rakd a cipődet az ablakba!', tipp: 'rak + -d. Kiejtve [ragd], de a rak k-val marad.' },
    { szo: 'busszal', tipus: 'hasonulas', mondat: 'Busszal megyünk iskolába.', tipp: 'busz + -val → busszal. A v hasonul, az sz-ből ssz lesz.' },
    { szo: 'jéggé', tipus: 'hasonulas', mondat: 'A víz jéggé fagyott.', tipp: 'jég + -vé → jéggé.' },
    { szo: 'község', tipus: 'hasonulas', mondat: 'A község közepén áll a templom.', tipp: 'köz + -ség. Kiejtve [kösség], de a köz z-vel marad.' },

    { szo: 'szappan', tipus: 'dupla', mondat: 'A szappan habzik a kezemen.' },
    { szo: 'puttony', tipus: 'dupla', mondat: 'A puttony tele van ajándékkal.' },
    { szo: 'pillangó', tipus: 'dupla', mondat: 'Egy pillangó szállt a virágra.' },
    { szo: 'kakukk', tipus: 'dupla', mondat: 'A kakukk az erdőben szól.', tipp: 'A közepén rövid k, a végén hosszú: kakukk.' },
    { szo: 'füttyent', tipus: 'dupla', mondat: 'Kati vidáman füttyent egyet.', tipp: 'Hosszú ty: tty.' },

    { szo: 'jégcsap', tipus: 'egybekulon', mondat: 'Jégcsap lóg az ereszről.', tipp: 'Összetett szó (jég + csap): egybeírjuk.' },
    { szo: 'fenyőfa', tipus: 'egybekulon', mondat: 'A fenyőfa télen is zöld.', tipp: 'Összetett szó (fenyő + fa): egybeírjuk.' },
    { szo: 'hideg szél', tipus: 'egybekulon', mondat: 'Hideg szél fúj kint.', tipp: 'Milyen szél? Hideg. Külön írjuk.' },
    { szo: 'kék sapka', tipus: 'egybekulon', mondat: 'Kék sapka van a fejemen.', tipp: 'Milyen sapka? Kék. Külön írjuk.' },
    { szo: 'napsugár', tipus: 'egybekulon', mondat: 'Egy napsugár bekukucskált az ablakon.', tipp: 'Összetett szó (nap + sugár): egybeírjuk.' },

    { szo: 'tűzhely', tipus: 'maganhangzo', mondat: 'A tűzhely még meleg.' },
    { szo: 'őszibarack', tipus: 'maganhangzo', mondat: 'Az őszibarack édes és lédús.' },
    { szo: 'kesztyű', tipus: 'maganhangzo', mondat: 'A kesztyű a zsebemben van.' },
    { szo: 'hűtő', tipus: 'maganhangzo', mondat: 'A hűtő tele van finomsággal.' },
    { szo: 'bőrönd', tipus: 'maganhangzo', mondat: 'A bőrönd nagyon nehéz.' }
  ]
});
