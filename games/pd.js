/* ================ PLAATS DELICT (games/pdsrc, gebouwd door games/pdbuild.py) ================
   Moordmysteries op een plattegrond: één persoon per rij en kolom, aanwijzingen over ruimtes en voorwerpen, en de dader is wie
   alleen met het slachtoffer was. 80 vaste zaken, een zaak van de dag en losse zaken; alles is zonder gokken op te lossen. */
const PlaatsDelict = (() => {
  const CASES = [[3148849937,3417264677,4151861361,3192270090,1471496057,3168326965,2694043551,261451214,1160688216,1809747846],[324803982,598163689,1898913647,3375300468,1041374508,637605983,1412145704,1303098031,99698611,2913213241],[1597018117,2993743734,2107211371,3858435772,2852224571,3795171617,3007852189,2337016862,2704702286,3780028436],[4142066361,799743172,2971844899,3467603974,2985804408,4175353655,3374338043,2667292448,3169312159,213301096],[3170391699,571269573,383044325,2077790189,2766585348,790523192,1572567326,361164675,2810209005,817310391],[433713069,486023542,694908864,3006143250,3940939052,1478157890,1927861327,317989296,1716185250,771498521],[1109617814,2491464392,427745505,1043838277,814063788,1757531433,2521496943,297723246,1019572038,2174107856],[1814534588,238390092,4000930775,2711652719,2605973214,584821428,1094885218,1730620684,630199349,3347864114]];
  /* ================= voorwerpen =================
     a: met lidwoord, on: wat iemand erop doet (dan mag er iemand staan), w: breedte in vakjes */
  const OBJ = {
    stoel: { a: 'een stoel', on: 'zat op een stoel' }, bank: { a: 'een bank', on: 'zat op een bank', w: 2 }, bed: { a: 'een bed', on: 'lag op een bed', w: 2 },
    kleed: { a: 'een kleed', on: 'stond op een kleed' }, ligstoel: { a: 'een ligstoel', on: 'lag in een ligstoel' }, troon: { a: 'een troon', on: 'zat op een troon' },
    plas: { a: 'een plas water', on: 'stond in een plas water' }, kussen: { a: 'een kussen', on: 'zat op een kussen' },
    tafel: { a: 'een tafel' }, eettafel: { a: 'een lange tafel', w: 2 }, plant: { a: 'een plant' }, boekenkast: { a: 'een boekenkast' }, kast: { a: 'een kast' }, fornuis: { a: 'een fornuis' },
    koelkast: { a: 'een koelkast' }, lamp: { a: 'een lamp' }, piano: { a: 'een piano', w: 2 }, schilderij: { a: 'een schildersezel' }, beeld: { a: 'een standbeeld' }, vitrine: { a: 'een vitrine' },
    boom: { a: 'een boom' }, den: { a: 'een dennenboom' }, struik: { a: 'een struik' }, tent: { a: 'een tent', w: 2 }, vuur: { a: 'een vuurkorf' }, kano: { a: 'een kano', w: 2 }, auto: { a: 'een auto', w: 2 },
    harnas: { a: 'een harnas' }, ton: { a: 'een ton' }, kist: { a: 'een kist' }, fontein: { a: 'een fontein' }, sneeuwpop: { a: 'een sneeuwpop' }, hooi: { a: 'een hooibaal' }, tractor: { a: 'een tractor', w: 2 },
    koe: { a: 'een koe', w: 2 }, kip: { a: 'een kip' }, spiegel: { a: 'een spiegel' }, camera: { a: 'een camera' }, sarcofaag: { a: 'een mummiekist' }, dino: { a: 'een dinoskelet', w: 2 }, kapstok: { a: 'een kapstok' },
    stuurwiel: { a: 'een stuurwiel' }, boei: { a: 'een reddingsboei' }, ketel: { a: 'een ketel' }, skis: { a: 'een paar ski’s' }, automaat: { a: 'een gokkast' }, trommel: { a: 'een trommel' }, pop: { a: 'een paspop' },
  };

  /* ================= acht locaties =================
     een ruimte: naam, plaatsbepaling, vloer, kleur van de vloer, voorwerpen die er passen */
  const R = (n, l, f, c, o) => ({ n, l, f, c, o: o.split(' ') });
  const SCENES = [
    { id: 'gracht', name: 'Het grachtenpand', c: ['#c98b5e', '#6b3a2c'], rooms: [
      R('Keuken', 'in de keuken', 'tegel', '#dfe6e4', 'fornuis koelkast tafel stoel plant kast'), R('Salon', 'in de salon', 'plank', '#d9a877', 'bank piano lamp kleed plant tafel'),
      R('Bibliotheek', 'in de bibliotheek', 'plank', '#b98a68', 'boekenkast stoel lamp tafel kleed'), R('Slaapkamer', 'in de slaapkamer', 'tapijt', '#b9a6d4', 'bed kast spiegel lamp kleed'),
      R('Serre', 'in de serre', 'tegel', '#cfe3c0', 'plant stoel tafel struik fontein'), R('Hal', 'in de hal', 'steen', '#c9c4bd', 'kapstok spiegel kleed plant beeld'),
      R('Atelier', 'in het atelier', 'plank', '#e3c89a', 'schilderij stoel kast lamp tafel'), R('Binnentuin', 'in de binnentuin', 'gras', '#a5c97b', 'boom struik fontein stoel beeld')],
      cases: [['Thee voor vijf', 'De thee was nog warm toen {V} werd gevonden. Eén gast had iets te veel suiker in het verhaal.'], ['Het laatste hoofdstuk', '{V} zou vanavond voorlezen uit een geheim dagboek. Iemand wilde het einde niet horen.'], ['Een valse noot', 'Midden in het pianostuk werd het stil. {V} speelde nooit meer verder.'], ['De erfenis', 'De notaris kwam om drie uur. Om vijf voor drie was {V} er niet meer.'], ['Stroomstoring', 'Eén minuut was het donker in huis. Lang genoeg voor de dader.'],
        ['Het lege lijstje', 'Een klein schilderij verdween en {V} had gezien wie het meenam.'], ['Souterrain te huur', '{V} wilde het pand verkopen. Niet elke huurder vond dat een goed plan.'], ['Dertien aan tafel', 'Er was voor één gast te veel gedekt. Na het toetje klopte het aantal weer.'], ['De verkeerde sleutel', 'Alle deuren zaten op slot en toch kwam er iemand binnen bij {V}.'], ['Het geheim van de gracht', 'Onder de vloer lag een oude brief. {V} las hem als eerste, en als laatste.']] },
    { id: 'camping', name: 'Camping Zilverden', c: ['#7fb069', '#2f5d3a'], rooms: [
      R('Tentenveld', 'op het tentenveld', 'gras', '#a9cf7c', 'tent stoel vuur boom ligstoel'), R('Bos', 'in het bos', 'gras', '#7dab68', 'den boom struik den'), R('Strandje', 'op het strandje', 'zand', '#f0d9a0', 'kano ligstoel boei plas'),
      R('Receptie', 'in de receptie', 'plank', '#dcb383', 'tafel stoel plant kast kapstok'), R('Kantine', 'in de kantine', 'tegel', '#e8dccb', 'eettafel stoel koelkast automaat plant'), R('Parkeerplaats', 'op de parkeerplaats', 'asfalt', '#a3a8b0', 'auto lamp ton plas'),
      R('Kampvuurplek', 'bij de kampvuurplek', 'zand', '#d9bd8c', 'vuur kussen stoel ton trommel'), R('Speelweide', 'op de speelweide', 'gras', '#c0db85', 'boom struik kussen plas')],
      cases: [['Haring te veel', '{V} struikelde niet over een scheerlijn. Daar had iemand bij geholpen.'], ['Rust na tienen', 'Om tien uur moest het stil zijn. Bij {V} werd het wel heel stil.'], ['Marshmallows', 'Het vuur was uit, de zak was leeg en {V} stond niet meer op.'], ['De zoekgeraakte peddel', 'Wie de peddel heeft, was als laatste bij {V}.'], ['Regen op het doek', 'Niemand hoorde iets, want het regende te hard.'],
        ['Plek 113', 'Twee gezinnen, één plek. {V} had de reserveringen gedaan.'], ['Bingoavond', '{V} riep de nummers om. Eén speler wachtte nog op de 22.'], ['Nachtwandeling', 'Alle zaklampen gingen het bos in. Eén kwam er niet meer uit.'], ['De campingbaas', '{V} ging met pensioen. Iemand kon niet wachten op de sleutels.'], ['Het verdwenen zilver', 'Er zou zilver onder de dennen liggen. {V} wist precies onder welke.']] },
    { id: 'museum', name: 'Het museum', c: ['#8f9bb8', '#3c4666'], rooms: [
      R('Dinozaal', 'in de dinozaal', 'steen', '#d8cfbe', 'dino vitrine lamp plant'), R('Egypte', 'in de zaal Egypte', 'zand', '#ecd19a', 'sarcofaag vitrine beeld kist'), R('Schilderijen', 'in de schilderijenzaal', 'plank', '#cf9f74', 'schilderij bank beeld lamp'),
      R('Beeldentuin', 'in de beeldentuin', 'gras', '#a9cb8a', 'beeld fontein struik boom'), R('Museumcafé', 'in het museumcafé', 'tegel', '#eadfcf', 'tafel stoel koelkast plant'), R('Depot', 'in het depot', 'beton', '#bcc0c4', 'kist kast ton pop'),
      R('Garderobe', 'in de garderobe', 'tapijt', '#c78a92', 'kapstok spiegel stoel kast'), R('Ridderzaal', 'in de ridderzaal', 'steen', '#c2c5cf', 'harnas kleed vitrine troon')],
      cases: [['Na sluitingstijd', 'De deuren gingen dicht, het licht ging uit en {V} was nog binnen.'], ['Niet aanraken', 'Er zat een vingerafdruk op het glas. {V} wist van wie.'], ['Het vervalste doek', '{V} had ontdekt dat het beroemdste schilderij nog nat was.'], ['Een bot te weinig', 'De dino miste een teen en het museum miste {V}.'], ['De vloek', 'Volgens het bordje rust er een vloek op de kist. Volgens de politie was het een mens.'],
        ['Rondleiding van vier uur', 'Bij het begin telde de gids iedereen. Bij het eind lag {V} op de grond.'], ['Stille alarmen', 'Het alarm stond uit. Dat kan alleen iemand met een pasje.'], ['De nieuwe directeur', '{V} wilde alles anders doen. Eén collega wilde alles laten zoals het was.'], ['Nacht van het museum', 'Muziek in elke zaal en niemand die iets hoorde.'], ['De ontbrekende kroon', 'De kroon is terug. {V}, die hem bewaakte, vertelt niets meer.']] },
    { id: 'schip', name: 'Cruiseschip Aurora', c: ['#6fb7d6', '#1d4a74'], rooms: [
      R('Zonnedek', 'op het zonnedek', 'plank', '#e6c795', 'ligstoel boei plant tafel'), R('Restaurant', 'in het restaurant', 'tapijt', '#cf8f86', 'eettafel stoel plant lamp'), R('Casino', 'in het casino', 'tapijt', '#8fb39b', 'automaat tafel stoel lamp'),
      R('Machinekamer', 'in de machinekamer', 'beton', '#b3b8bd', 'ketel ton kist plas'), R('Brug', 'op de brug', 'plank', '#c4a27c', 'stuurwiel stoel kast lamp'), R('Hut 7', 'in hut 7', 'tapijt', '#a9b7dc', 'bed kast spiegel stoel'),
      R('Theater', 'in het theater', 'plank', '#b98074', 'piano kussen lamp trommel'), R('Kombuis', 'in de kombuis', 'tegel', '#dfe7ea', 'fornuis koelkast tafel ton')],
      cases: [['Man overboord?', 'Iedereen riep dat {V} overboord was. {V} lag gewoon binnen.'], ['Kapiteinsdiner', 'De stoel naast de kapitein bleef leeg na het voorgerecht.'], ['Alles op rood', '{V} won die avond alles en verloor daarna nog meer.'], ['Zeeziek', 'De golven waren hoog. Toch lag het daar niet aan.'], ['De verstekeling', '{V} vond onderin het schip iemand die er niet hoorde te zijn.'],
        ['Mist op zee', 'Vier uur lang zag niemand iets. Eén passagier rekende daarop.'], ['Laatste toegift', 'Het applaus stopte. {V} boog niet.'], ['Zoute soep', 'De kok kreeg de schuld, maar de kok had een alibi.'], ['Koers noord', 'Iemand had de koers veranderd. {V} merkte het als enige op tijd.'], ['De parel van de Aurora', 'De parel zat nog in de kluis. Het briefje van {V} niet.']] },
    { id: 'boerderij', name: 'Boerderij De Haan', c: ['#e0a458', '#8a4f24'], rooms: [
      R('Stal', 'in de stal', 'plank', '#c89a68', 'koe hooi ton plas'), R('Erf', 'op het erf', 'steen', '#d3c7b4', 'tractor kip ton plas lamp'), R('Boomgaard', 'in de boomgaard', 'gras', '#a8cc79', 'boom ligstoel kist boom'),
      R('Woonkeuken', 'in de woonkeuken', 'tegel', '#ecdcc4', 'fornuis eettafel stoel kast'), R('Hooizolder', 'op de hooizolder', 'plank', '#e2bf7c', 'hooi kist kussen lamp'), R('Kas', 'in de kas', 'tegel', '#d5e8d2', 'plant struik tafel plas'),
      R('Weiland', 'in het weiland', 'gras', '#bfd98a', 'koe kip boom plas'), R('Slaapkamer', 'in de slaapkamer', 'tapijt', '#d8a9a0', 'bed kast stoel spiegel')],
      cases: [['Eieren tellen', '{V} telde elke ochtend de eieren. Vanochtend kwam er niemand tellen.'], ['De grootste pompoen', 'De prijs was al bijna van {V}. Bijna.'], ['Hooi in de haren', 'Iemand kwam van de zolder met hooi in het haar en een slecht verhaal.'], ['Melken om zes uur', 'De koeien waren onrustig. Ze hadden alles gezien.'], ['Open dag', 'Vijftig bezoekers, een handvol verdachten en één gast minder.'],
        ['Het hek stond open', 'De koeien liepen op straat en {V} deed er niets aan.'], ['Appels en peren', 'Een ruzie over een boom kan lang duren. Deze is voorbij.'], ['De dorpsveiling', 'Het laatste bod kwam van {V}. Daarna bood niemand meer.'], ['Laarzen in de modder', 'Bij de deur stond een rij laarzen. Eén paar bleef die avond staan.'], ['Haan kraait niet', 'De haan zweeg die ochtend. Dat doet hij alleen als er iets mis is.']] },
    { id: 'ski', name: 'Het skidorp', c: ['#a8d4ec', '#4a6fa5'], rooms: [
      R('Piste', 'op de piste', 'sneeuw', '#eef4fa', 'den sneeuwpop skis den'), R('Berghut', 'in de berghut', 'plank', '#c7936a', 'bank vuur stoel tafel kleed'), R('IJsbaan', 'op de ijsbaan', 'ijs', '#cfe8f5', 'plas boei sneeuwpop lamp'),
      R('Sauna', 'in de sauna', 'plank', '#e3b98c', 'ketel ton kussen plas'), R('Skiverhuur', 'in de skiverhuur', 'beton', '#c5c9d2', 'skis kast spiegel stoel'), R('Terras', 'op het terras', 'steen', '#d6d3d0', 'ligstoel tafel vuur plant'),
      R('Hotelkamer', 'in de hotelkamer', 'tapijt', '#b7c0df', 'bed kast lamp spiegel'), R('Dennenbos', 'in het dennenbos', 'sneeuw', '#dfece6', 'den struik den kist')],
      cases: [['Verse sneeuw', 'Er liep maar één spoor naar {V} toe, en geen enkel spoor terug.'], ['Warme chocomel', 'De slagroom was nog niet gesmolten. Het was dus net gebeurd.'], ['De zwarte piste', '{V} was de beste skiër van het dorp. Tot vandaag.'], ['Sauna op slot', 'De sleutel van de sauna was weg. {V} had er net naar gevraagd.'], ['Lawinegevaar', 'Alle wegen zijn dicht. De dader is dus nog in het dorp.'],
        ['Het gouden startnummer', 'Startnummer 1 hing aan de haak. {V} zou ermee starten.'], ['Après-ski', 'Om middernacht stopte de muziek en telde iemand de gasten.'], ['Gestolen sokken', 'Het begon met een paar sokken. Het eindigde bij {V}.'], ['De oude gids', '{V} kende elke berg en elk geheim van het dorp.'], ['IJskoud alibi', 'Iedereen zegt op het ijs te zijn geweest. Dat kan niet kloppen.']] },
    { id: 'studio', name: 'Filmstudio Zuid', c: ['#d47fa6', '#5a2a5c'], rooms: [
      R('Studio 1', 'in studio 1', 'beton', '#bfb9cc', 'camera lamp stoel kist'), R('Kleedkamer', 'in de kleedkamer', 'tapijt', '#d9a3b8', 'spiegel stoel pop kapstok'), R('Decorstad', 'in de decorstad', 'steen', '#cdbfae', 'auto lamp fontein plas'),
      R('Kostuums', 'bij de kostuums', 'plank', '#c9a27f', 'pop kapstok kast spiegel'), R('Regiekamer', 'in de regiekamer', 'tapijt', '#9fa8c9', 'tafel stoel kast lamp'), R('Kantine', 'in de kantine', 'tegel', '#ebe1d2', 'eettafel stoel koelkast plant'),
      R('Kasteeldecor', 'in het kasteeldecor', 'steen', '#b8bcc6', 'troon harnas kleed kist'), R('Jungledecor', 'in het jungledecor', 'gras', '#8fbf83', 'plant boom struik camera')],
      cases: [['En… actie!', '{V} speelde een lijk. Na “cut” bleef {V} liggen.'], ['De dubbelganger', 'Er liepen twee mensen met dezelfde hoed rond. Eén daarvan loog.'], ['Scène 13', 'Scène 13 stond niet in het script. Iemand speelde hem toch.'], ['Zonder stuntman', '{V} deed altijd alle stunts zelf. Deze was niet gepland.'], ['Het verkeerde decor', 'Het bloed was ketchup. Bijna al het bloed.'],
        ['De hoofdrol', 'Er was maar één hoofdrol en {V} had hem.'], ['Slechte kritieken', '{V} schreef een recensie met één ster. Het bleef bij die ene.'], ['Lampenkoorts', 'Een lamp valt niet vanzelf precies op {V}.'], ['Laatste draaidag', 'Morgen zou alles worden opgeruimd, ook de sporen.'], ['Première', 'De rode loper lag klaar. {V} haalde hem niet.']] },
    { id: 'kasteel', name: 'Kasteel Ravenstein', c: ['#9a8fb5', '#3b3358'], rooms: [
      R('Troonzaal', 'in de troonzaal', 'tapijt', '#b56b74', 'troon harnas beeld lamp'), R('Kerker', 'in de kerker', 'steen', '#a7a9b3', 'kist ton plas kussen'), R('Wapenkamer', 'in de wapenkamer', 'steen', '#c3c0b9', 'harnas kist kast lamp'),
      R('Kasteeltuin', 'in de kasteeltuin', 'gras', '#a3c680', 'fontein struik beeld boom'), R('Kapel', 'in de kapel', 'tegel', '#d8d3e0', 'bank lamp beeld kleed'), R('Wijnkelder', 'in de wijnkelder', 'steen', '#b79f8e', 'ton ton kist tafel'),
      R('Torenkamer', 'in de torenkamer', 'plank', '#b98f6d', 'bed boekenkast spiegel stoel'), R('Eetzaal', 'in de eetzaal', 'plank', '#cda075', 'eettafel stoel vuur kleed')],
      cases: [['Het spook van de toren', 'Om twaalf uur liep er een wit laken door de gang. Eronder zat een mens.'], ['De lege troon', 'Op de troon lag een handschoen. Hij paste maar bij één gast.'], ['Harnas nummer zeven', 'Gisteren stonden er zes harnassen in de zaal. Nu zijn het er zeven.'], ['Wijn uit 1712', '{V} proefde als eerste. Niemand wilde als tweede.'], ['De ophaalbrug', 'De brug was omhoog, dus niemand kon weg. Ook de dader niet.'],
        ['Een graaf te veel', 'Twee mensen zeiden dat het kasteel van hen was. Nu nog één.'], ['Het gemaskerde bal', 'Iedereen droeg een masker. Eén gast had daar een heel goede reden voor.'], ['Kraaien boven het dak', 'De kraaien vlogen op. Precies toen viel {V}.'], ['De geheime gang', '{V} vond een gang achter de kast. Iemand kende hem al.'], ['De laatste Ravenstein', '{V} was de laatste van de familie. Volgens de papieren tenminste.']] },
  ];

  /* ================= wie er meedoen =================
     h: haar (vorm), k: haarkleur, s: huid, t: kleding, x: extra (bril, baard, snor, hoed …) */
  const C = (n, j, s, h, k, t, x = '') => ({ n, j, s, h, k, t, x: x.split(' ').filter(Boolean) });
  const CAST = {
    A: [C('Anna', 'pianiste', 1, 'lang', '#7a3f22', '#c44f5a', 'oorbel'), C('Arjen', 'postbode', 0, 'kort', '#d9a441', '#d97b2b', 'pet'), C('Aisha', 'arts', 3, 'doek', '#2f7f86', '#eef2f5', '')],
    B: [C('Bram', 'timmerman', 1, 'kort', '#4a2d1b', '#5b7f4a', 'baard'), C('Bo', 'danser', 4, 'krul', '#20161a', '#e0b13c', ''), C('Berta', 'bakker', 0, 'knot', '#b9b4b0', '#d98ba2', 'bril')],
    C: [C('Cor', 'visser', 2, 'kaal', '#8a8a8a', '#2f5f8a', 'snor'), C('Chloë', 'journalist', 1, 'bob', '#1f1f27', '#8c5bb0', 'bril'), C('Casper', 'goochelaar', 0, 'kort', '#22222a', '#2b2b38', 'hogehoed')],
    D: [C('Dirk', 'tuinman', 2, 'kort', '#8c5a2b', '#4f8a5b', 'strohoed baard'), C('Djamila', 'advocaat', 3, 'lang', '#1c1518', '#34406b', 'oorbel'), C('Daan', 'student', 1, 'krul', '#a5622c', '#49a0b5', '')],
    E: [C('Els', 'boekhouder', 1, 'bob', '#c9c4bf', '#5c6f8a', 'bril'), C('Emre', 'kapper', 2, 'kuif', '#1f1a1a', '#b5484f', 'snor'), C('Eva', 'piloot', 0, 'staart', '#e2b54e', '#2d4f7c', '')],
    F: [C('Fleur', 'bloemist', 0, 'staart', '#c4552d', '#7fb069', 'bloem'), C('Frits', 'antiquair', 1, 'kaal', '#b8b2aa', '#7a5a44', 'bril snor'), C('Faye', 'zangeres', 4, 'krul', '#3a1d2b', '#d95f8d', 'oorbel')],
    G: [C('Gijs', 'kok', 1, 'kort', '#6b4423', '#f3f3f0', 'koksmuts snor'), C('Gloria', 'actrice', 2, 'lang', '#d8b25a', '#a03c78', 'zonnebril'), C('Guus', 'conciërge', 0, 'kort', '#a7a29c', '#6f7c5c', 'muts baard')],
    H: [C('Hugo', 'dirigent', 1, 'kuif', '#c8c4c0', '#23232e', 'strik'), C('Hanna', 'agent', 3, 'knot', '#231a1a', '#2f4a86', ''), C('Hein', 'schipper', 0, 'kort', '#e8e3dc', '#24405f', 'kapitein baard')],
    V: [C('Victor', 'verzamelaar', 1, 'kuif', '#8d8781', '#7d6a9c', 'snor'), C('Vera', 'erfgename', 0, 'knot', '#a33b2b', '#4f9a94', 'oorbel'), C('Valentijn', 'dichter', 2, 'lang', '#3b2519', '#b0596a', 'strik'), C('Vivian', 'makelaar', 3, 'bob', '#2a1c18', '#c98a3a', 'bril'), C('Vincent', 'fotograaf', 4, 'kort', '#1b1618', '#5f8f6d', 'pet'), C('Violet', 'waarzegster', 1, 'krul', '#6d4a86', '#6d4a86', 'oorbel')],
  };
  const MOTIVES = ['een oude schuld van zevenhonderd gulden', 'een gestolen recept voor appeltaart', 'jaloezie op de mooiste snor van het dorp', 'een brief die nooit gelezen had mogen worden', 'een erfenis die de verkeerde kant op ging', 'een potje kaarten waarbij vals werd gespeeld',
    'een geheim van twintig jaar oud', 'een promotie die naar het slachtoffer ging', 'een geleend boek dat nooit terugkwam', 'een valse handtekening onder een contract', 'een verbroken belofte', 'een lachbui op het verkeerde moment', 'een verzekering met te kleine lettertjes', 'een foto die alles bewees',
    'een ruzie over de heg', 'een schatkaart met een scheur erin', 'een nachtelijk concert op trompet', 'een weddenschap die uit de hand liep'];
  /* ================= de puzzel: maken, oplossen, uitleggen (zonder scherm; draait ook in Node) =================
     P = { v, n, sc, no, lv, seed, rooms:[vakje -> ruimte], rn:[ruimte -> nummer in SCENES[sc].rooms], objs:[{t,c}], who:[nummer in CAST], sol:[persoon -> vakje], clues:[persoon -> onderdelen] }
     Persoon n-1 is het slachtoffer. In elke rij en elke kolom is precies één persoon. De dader is de enige die bij het slachtoffer in de ruimte is.
     Een puzzel wordt pas goedgekeurd als solve() hem met alleen logische stappen oplost. Daarmee is er altijd precies één oplossing en is gokken nooit nodig. */
  const CORE_V = 1, LETTERS = 'ABCDEFGH';
  const LEVELS = [
    { id: 'mk', name: 'Makkelijk', desc: '5 of 6 personen', n: [5, 6], tech: 2, min: 0, max: 9 },
    { id: 'nm', name: 'Normaal', desc: '6 of 7 personen', n: [6, 7], tech: 2, min: 5, max: 16 },
    { id: 'ml', name: 'Moeilijk', desc: '8 personen', n: [8, 8], tech: 3, min: 11, max: 40 },
    { id: 'ex', name: 'Expert', desc: '9 personen', n: [9, 9], tech: 3, min: 18, max: 99, hall: 1 },
  ];
  const CASE_LV = [0, 0, 1, 1, 1, 2, 2, 2, 3, 3], CASE_N = [5, 6, 6, 7, 7, 8, 8, 8, 9, 9], ROOMS_N = { 5: 4, 6: 5, 7: 5, 8: 7, 9: 8 };
  function rng(seed) { let a = seed >>> 0; const f = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; f.int = k => Math.floor(f() * k); f.pick = l => l[f.int(l.length)]; f.mix = l => { l = l.slice(); for (let i = l.length - 1; i > 0; i--) { const j = f.int(i + 1); [l[i], l[j]] = [l[j], l[i]]; } return l; }; return f; }
  const hashStr = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
  const nb4 = (n, c) => { const r = Math.floor(c / n), k = c % n, o = []; if (r) o.push(c - n); if (r < n - 1) o.push(c + n); if (k) o.push(c - 1); if (k < n - 1) o.push(c + 1); return o; };

  /* ---------- plattegrond ---------- */
  function connected(n, rooms, r) {
    const cells = []; for (let c = 0; c < n * n; c++) if (rooms[c] === r) cells.push(c);
    if (!cells.length) return false; const seen = new Set([cells[0]]), q = [cells[0]];
    while (q.length) for (const d of nb4(n, q.pop())) if (rooms[d] === r && !seen.has(d)) { seen.add(d); q.push(d); }
    return seen.size === cells.length;
  }
  function floorplan(R, n, k) {
    let rects = [[0, 0, n, n]];                                     // rij, kolom, hoogte, breedte
    while (rects.length < k) {
      rects.sort((a, b) => b[2] * b[3] - a[2] * a[3]);
      const i = R() < .75 ? 0 : Math.min(1, rects.length - 1), [r, c, h, w] = rects[i], ver = w > h ? true : h > w ? false : R() < .5, len = ver ? w : h;
      if (len < 4) { if (rects.every(q => Math.max(q[2], q[3]) < 4)) return null; rects.push(rects.shift()); const j = rects.findIndex(q => Math.max(q[2], q[3]) >= 4); rects.unshift(rects.splice(j, 1)[0]); if (Math.max(rects[0][2], rects[0][3]) < 4) return null; const [r2, c2, h2, w2] = rects.shift(), v2 = w2 >= h2, s2 = 2 + R.int((v2 ? w2 : h2) - 3); rects.push(v2 ? [r2, c2, h2, s2] : [r2, c2, s2, w2], v2 ? [r2, c2 + s2, h2, w2 - s2] : [r2 + s2, c2, h2 - s2, w2]); continue; }
      const s = 2 + R.int(len - 3); rects.splice(i, 1);
      rects.push(ver ? [r, c, h, s] : [r, c, s, w], ver ? [r, c + s, h, w - s] : [r + s, c, h - s, w]);
    }
    const rooms = new Array(n * n).fill(0); rects.forEach(([r, c, h, w], i) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) rooms[(r + y) * n + c + x] = i; });
    // een paar nissen: een hoekje van een ruimte gaat naar de buurruimte
    const size = i => rooms.filter(x => x === i).length;
    for (let t = 0, done = 0; t < 40 && done < 1 + n / 3; t++) {
      const c = R.int(n * n), a = rooms[c], b = R.pick(nb4(n, c).map(d => rooms[d]).filter(x => x !== a).concat([-1])); if (b < 0) continue;
      const row = Math.floor(c / n), col = c % n, w = 1 + R.int(2), h = w === 1 ? 2 : 1 + R.int(2), cells = [];
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (row + y < n && col + x < n && rooms[(row + y) * n + col + x] === a) cells.push((row + y) * n + col + x);
      if (cells.length < 2 || size(a) - cells.length < 5) continue;
      const old = rooms.slice(); cells.forEach(x => { rooms[x] = b; });
      const thin = [a, b].some(i => { for (let x = 0; x < n * n; x++) if (rooms[x] === i && nb4(n, x).filter(d => rooms[d] === i).length < 2) return true; return false; });
      if (!connected(n, rooms, a) || !connected(n, rooms, b) || thin) { for (let x = 0; x < n * n; x++) rooms[x] = old[x]; } else done++;
    }
    return rooms;
  }

  /* ---------- aanwijzingen ----------
     over één persoon:   room r · either r r2 · on t · by t · has t (ruimte met t) · row/col i · rim · alone
     over twee personen: same q · dy q d / dx q d (precies d rijen of kolommen verschil) · up/down/left/right q */
  const REL = { same: 1, dy: 1, dx: 1, up: 1, down: 1, left: 1, right: 1 };
  function ctx(P) {
    const n = P.n, N = n * n, on = new Array(N).fill(null), block = new Uint8Array(N), by = Array.from({ length: N }, () => new Set()), has = P.rn.map(() => new Set());
    for (const o of P.objs) for (const c of o.c) { if (OBJ[o.t].on) on[c] = o.t; else block[c] = 1; has[P.rooms[c]].add(o.t); for (const d of nb4(n, c)) if (P.rooms[d] === P.rooms[c] && !o.c.includes(d)) by[d].add(o.t); }
    return { n, N, on, block, by, has, rooms: P.rooms, nr: P.rn.length, row: c => Math.floor(c / n), col: c => c % n };
  }
  function unary(X, k, c) {
    const r = X.rooms[c];
    switch (k.t) {
      case 'room': return r === k.r; case 'either': return r === k.r || r === k.r2; case 'on': return X.on[c] === k.o; case 'by': return X.by[c].has(k.o); case 'has': return X.has[r].has(k.o);
      case 'row': return X.row(c) === k.i; case 'col': return X.col(c) === k.i; case 'rim': return X.row(c) === 0 || X.col(c) === 0 || X.row(c) === X.n - 1 || X.col(c) === X.n - 1;
    } return true;
  }
  function pair(X, k, c, d) {                                       // c: de persoon van de aanwijzing, d: de ander
    switch (k.t) {
      case 'same': return X.rooms[c] === X.rooms[d]; case 'dy': return X.row(d) - X.row(c) === k.d; case 'dx': return X.col(d) - X.col(c) === k.d;
      case 'up': return X.row(c) < X.row(d); case 'down': return X.row(c) > X.row(d); case 'left': return X.col(c) < X.col(d); case 'right': return X.col(c) > X.col(d);
    } return true;
  }
  // klopt een hele opstelling (persoon -> vakje)? geeft de personen terug bij wie iets niet klopt
  function wrongOnes(P, at, X = ctx(P)) {
    const bad = new Set(), n = P.n;
    for (let p = 0; p < n; p++) {
      const c = at[p]; if (c == null || c < 0) { bad.add(p); continue; } if (X.block[c]) bad.add(p);
      for (let q = 0; q < p; q++) if (at[q] >= 0 && (X.row(at[q]) === X.row(c) || X.col(at[q]) === X.col(c))) { bad.add(p); bad.add(q); }
      for (const k of P.clues[p] || []) { if (REL[k.t] ? !(at[k.q] >= 0 && pair(X, k, c, at[k.q])) : k.t === 'alone' ? at.some((d, q) => q !== p && d >= 0 && X.rooms[d] === X.rooms[c]) : !unary(X, k, c)) bad.add(p); }
    }
    const v = at[n - 1]; if (v >= 0 && at.filter((d, q) => q !== n - 1 && d >= 0 && X.rooms[d] === X.rooms[v]).length !== 1) bad.add(n - 1);
    return [...bad].sort((a, b) => a - b);
  }
  const killerOf = P => P.sol.findIndex((c, p) => p !== P.n - 1 && P.rooms[c] === P.rooms[P.sol[P.n - 1]]);

  /* ---------- oplossen zoals een mens ----------
     start: al geplaatste personen. trace: elke stap met { p, cells, why } voor de uitleg bij een hint. */
  function solve(P, { start = [], tech = 3, stopAt = 0, X = ctx(P) } = {}) {
    const { n, N } = X, V = n - 1, all = [...Array(n).keys()], dom = [], at = new Array(n).fill(-1), trace = [], use = { rel: 0, room: 0, line: 0, hall: 0 };
    for (const p of all) { const d = new Uint8Array(N); for (let c = 0; c < N; c++) d[c] = !X.block[c] && (P.clues[p] || []).every(k => REL[k.t] || k.t === 'alone' || unary(X, k, c)) ? 1 : 0; dom.push(d); }
    const cellsOf = p => { const o = []; for (let c = 0; c < N; c++) if (dom[p][c]) o.push(c); return o; };
    const cut = (p, f, why) => { const out = []; for (let c = 0; c < N; c++) if (dom[p][c] && f(c)) { dom[p][c] = 0; out.push(c); } if (out.length) trace.push({ p, cells: out, why }); return out.length > 0; };
    const put = (p, c) => { at[p] = c; for (let d = 0; d < N; d++) if (d !== c) dom[p][d] = 0; dom[p][c] = 1; for (const q of all) if (q !== p && at[q] < 0) cut(q, d => X.row(d) === X.row(c) || X.col(d) === X.col(c), { k: 'line', q: p }); };
    start.forEach((c, p) => { if (c >= 0) { at[p] = -2; } });
    start.forEach((c, p) => { if (c >= 0) put(p, c); });
    let placed = 0, dead = false;
    const aloneP = all.filter(p => (P.clues[p] || []).some(k => k.t === 'alone'));
    const subsets = (l, k) => { const o = []; const go = (i, s) => { if (s.length === k) { o.push(s); return; } for (let j = i; j < l.length; j++) go(j + 1, [...s, l[j]]); }; go(0, []); return o; };
    function step() {
      const cs = all.map(cellsOf); if (cs.some(l => !l.length)) { dead = true; return false; }
      for (const p of all) if (at[p] < 0 && cs[p].length === 1) { trace.push({ p, put: cs[p][0] }); put(p, cs[p][0]); placed++; return true; }
      // iemand die een ander noemt
      for (const p of all) for (const k of P.clues[p] || []) if (REL[k.t]) {
        const q = k.q, a = cs[p], b = cs[q], ok = (c, d) => X.row(c) !== X.row(d) && X.col(c) !== X.col(d) && pair(X, k, c, d);
        if (cut(p, c => !b.some(d => ok(c, d)), { k: 'rel', a: p, q, c: k }) || cut(q, d => !a.some(c => ok(c, d)), { k: 'rel', a: p, q, c: k })) { use.rel++; return true; }
      }
      // wie in welke ruimte kan zijn
      const rs = cs.map(l => new Set(l.map(c => X.rooms[c]))), only = (p, r) => rs[p].size === 1 && rs[p].has(r), hit = () => { use.room++; return true; };
      for (const p of aloneP) for (const r of rs[p]) {
        const q = all.find(q => q !== p && only(q, r)); if (q !== undefined) { if (cut(p, c => X.rooms[c] === r, { k: 'alone', a: p, q, r })) return hit(); }
        if (only(p, r)) for (const o of all) if (o !== p && cut(o, c => X.rooms[c] === r, { k: 'alone', a: p, r })) return hit();
      }
      for (const r of rs[V]) {
        const others = all.filter(q => q !== V), fix = others.filter(q => only(q, r)), can = others.filter(q => rs[q].has(r) && !aloneP.includes(q));
        if ((fix.length > 1 || !can.length) && cut(V, c => X.rooms[c] === r, { k: 'vic', r, m: fix.length > 1 ? 'vol' : 'leeg' })) return hit();
        if (only(V, r)) {
          if (fix.length === 1) for (const o of others) if (o !== fix[0] && cut(o, c => X.rooms[c] === r, { k: 'vic', r, m: 'bezet', q: fix[0] })) return hit();
          if (can.length === 1 && cut(can[0], c => X.rooms[c] !== r, { k: 'vic', r, m: 'enige' })) return hit();
        }
      }
      // een rij of kolom waar nog maar één persoon kan
      for (const [ax, nm] of [[X.row, 'rij'], [X.col, 'kolom']]) {
        const ln = cs.map(l => new Set(l.map(ax)));
        for (let i = 0; i < n; i++) { const can = all.filter(p => ln[p].has(i)); if (!can.length) { dead = true; return false; } if (can.length === 1 && cut(can[0], c => ax(c) !== i, { k: 'last', nm, i })) { use.line++; return true; } }
        for (const p of all) if (at[p] < 0 && ln[p].size === 1) { const i = [...ln[p]][0]; for (const o of all) if (o !== p && cut(o, c => ax(c) === i, { k: 'claim', nm, i, q: p })) { use.line++; return true; } }
      }
      if (tech < 3) return false;
      const free = all.filter(p => at[p] < 0);
      for (const k of [2, 3]) for (const [ax, nm] of [[X.row, 'rijen'], [X.col, 'kolommen']]) {
        const ln = cs.map(l => new Set(l.map(ax)));
        for (const s of subsets(free.filter(p => ln[p].size <= k), k)) { const u = new Set(s.flatMap(p => [...ln[p]])); if (u.size < k) { dead = true; return false; } if (u.size === k) for (const o of free) if (!s.includes(o) && cut(o, c => u.has(ax(c)), { k: 'hall', nm, s, i: [...u].sort((a, b) => a - b) })) { use.hall++; return true; } }
      }
      return false;
    }
    let g = 0; while (!(stopAt && placed >= stopAt) && at.some(c => c < 0) && g++ < 2000 && step()) { /* volgende stap */ }
    const ok = !dead && at.every(c => c >= 0) && !wrongOnes(P, at, X).length;
    return { ok, at, dom, trace, use, dead, score: use.rel + use.room + use.line + use.hall * 2 };
  }

  /* ---------- een puzzel maken ---------- */
  function scene(R, n, sc, sceneRooms) {
    const rooms = floorplan(R, n, ROOMS_N[n]); if (!rooms) return null;
    const nr = ROOMS_N[n], cellsIn = r => { const o = []; for (let c = 0; c < n * n; c++) if (rooms[c] === r) o.push(c); return o; };
    // wie waar staat: overal één per rij en kolom, en één ruimte met precies twee personen
    let sol = null;
    for (let t = 0; t < 30 && !sol; t++) {
      const perm = R.mix([...Array(n).keys()]), cells = perm.map((c, r) => r * n + c), cnt = new Array(nr).fill(0); cells.forEach(c => cnt[rooms[c]]++);
      const two = cnt.map((k, i) => k === 2 ? i : -1).filter(i => i >= 0); if (!two.length || cnt.filter(k => k).length < nr - 2) continue;
      const m = R.pick(two), duo = R.mix(cells.filter(c => rooms[c] === m)), rest = R.mix(cells.filter(c => rooms[c] !== m).concat([duo[0]])); sol = [...rest, duo[1]];
    }
    if (!sol) return null;
    const rn = R.mix(sceneRooms.map((_, i) => i)).slice(0, nr), objs = [], used = new Set(), S = new Set(sol);
    for (let r = 0; r < nr; r++) {
      const cells = cellsIn(r), pool = [...new Set(sceneRooms[rn[r]].o)], want = Math.max(2, Math.round(cells.length * .36)); let k = 0, seats = 0; const cnt = {};
      for (let t = 0; t < 60 && k < want; t++) {
        const o = R.pick(pool), d = OBJ[o], w = d.w || 1; if ((cnt[o] || 0) >= (w > 1 || cells.length < 9 && pool.length > 4 ? 1 : 2) || (d.on && seats > 1)) continue;
        let c = R.pick(cells); if (d.on && w === 1 && R() < .55) { const h = cells.filter(x => S.has(x)); if (h.length) c = R.pick(h); }
        const cs = w === 2 ? [c, c + 1] : [c]; if (w === 2 && (c % n === n - 1 || rooms[c + 1] !== r)) continue;
        if (cs.some(x => used.has(x) || (!d.on && S.has(x)))) continue;
        cs.forEach(x => used.add(x)); objs.push({ t: o, c: cs }); cnt[o] = (cnt[o] || 0) + 1; k += w; if (d.on) seats++;
      }
    }
    return { rooms, rn, objs, sol };
  }
  function factsOf(P, X, p) {                                       // alles wat waar is over persoon p en gezegd mag worden
    const c = P.sol[p], r = X.rooms[c], n = P.n, V = n - 1, K = killerOf(P), o = [], add = (t, w, x = {}) => o.push(Object.assign({ t }, x, { w }));
    add('room', 3, { r }); if (X.on[c]) add('on', 9, { o: X.on[c] }); for (const t of X.by[c]) add('by', 8, { o: t });
    for (const t of X.has[r]) if (P.rn.filter((_, i) => X.has[i].has(t)).length > 1) add('has', 1.5, { o: t });
    if (X.row(c) === 0 || X.row(c) === n - 1) add('row', 2.5, { i: X.row(c) }); if (X.col(c) === 0 || X.col(c) === n - 1) add('col', 2.5, { i: X.col(c) });
    if (X.row(c) === 0 || X.col(c) === 0 || X.row(c) === n - 1 || X.col(c) === n - 1) add('rim', 1);
    P.rn.forEach((_, i) => { if (i !== r) add('either', 1.6 / P.rn.length * 2, { r: Math.min(r, i), r2: Math.max(r, i) }); });
    if (!P.sol.some((d, q) => q !== p && X.rooms[d] === r)) add('alone', 6);
    for (let q = 0; q < n; q++) if (q !== p) {
      const d = P.sol[q], y = X.row(d) - X.row(c), x = X.col(d) - X.col(c);
      if (X.rooms[d] === r && q !== V && p !== K && q !== K) add('same', 7, { q });
      add('dy', Math.abs(y) < 3 ? 1.5 : .6, { q, d: y }); add('dx', Math.abs(x) < 3 ? 1.5 : .6, { q, d: x }); add(y > 0 ? 'up' : 'down', .5, { q }); add(x > 0 ? 'left' : 'right', .5, { q });
    }
    return o;
  }
  const STRONG = { mk: 1.7, nm: 1.1, ml: .8, ex: .65 };
  function generate(lv, seed, { n = 0, sc = -1, no = -1, tries = 400 } = {}) {
    const L = LEVELS[lv], R = rng(seed); if (sc < 0) sc = R.int(SCENES.length); if (!n) n = R.pick(L.n);
    for (let t = 0; t < tries; t++) {
      const S = scene(R, n, sc, SCENES[sc].rooms); if (!S) continue;
      const P = { v: CORE_V, n, sc, no, lv, seed, rooms: S.rooms, rn: S.rn, objs: S.objs, who: [], sol: S.sol, clues: [] };
      const X = ctx(P), F = []; for (let p = 0; p < n - 1; p++) F.push(factsOf(P, X, p));
      const usedT = {}, pickFact = (p, have) => {
        const l = F[p].filter(f => !have.some(h => h.t === f.t || (h.t === 'room' && ['either', 'has', 'same'].includes(f.t)) || (f.t === 'room' && ['either', 'has', 'same'].includes(h.t)) || (['on', 'by'].includes(h.t) && f.t === 'has') || (f.t === 'rim' && ['row', 'col'].includes(h.t)) || (h.t === 'rim' && ['row', 'col'].includes(f.t)) || (REL[h.t] && REL[f.t] && h.q === f.q && (h.t + f.t).match(/dyup|updy|dydown|downdy|dxleft|leftdx|dxright|rightdx/)))
          && !(REL[f.t] && (P.clues[f.q] || []).some(k => REL[k.t] && k.q === p)));
        let s = 0; const ws = l.map(f => { let w = f.w * (REL[f.t] ? 1 / STRONG[L.id] * (lv ? 1 : .4) : STRONG[L.id]); w /= 1 + (usedT[f.t + (f.o || '')] || 0) * .8 + (usedT[f.t] || 0) * .25; s += w; return w; });
        let x = R() * s; for (let i = 0; i < l.length; i++) { x -= ws[i]; if (x <= 0) { const f = l[i]; usedT[f.t] = (usedT[f.t] || 0) + 1; usedT[f.t + (f.o || '')] = (usedT[f.t + (f.o || '')] || 0) + 1; const g = Object.assign({}, f); delete g.w; return g; } } return null;
      };
      for (let p = 0; p < n - 1; p++) P.clues[p] = [pickFact(p, [])];
      P.clues[n - 1] = [];
      let s = solve(P, { tech: L.tech, X });
      for (let g = 0; g < 26 && !s.ok; g++) {                       // nog niet op te lossen: iemand die vastzit vertelt meer
        const open = [...Array(n - 1).keys()].filter(p => s.at[p] < 0), l = open.filter(p => P.clues[p].length < 2), p = R.pick(l.length ? l : open.length ? open : [R.int(n - 1)]);
        if (P.clues[p].length < 2) { const f = pickFact(p, P.clues[p]); if (f) P.clues[p].push(f); } else { P.clues[p] = [pickFact(p, [])]; const f = pickFact(p, P.clues[p]); if (f) P.clues[p].push(f); }
        s = solve(P, { tech: L.tech, X });
      }
      if (!s.ok) continue;
      for (const p of R.mix([...Array(n - 1).keys()])) if (P.clues[p].length > 1) for (const i of R.mix([0, 1])) {   // niet meer vertellen dan nodig
        const old = P.clues[p]; P.clues[p] = [old[1 - i]]; const q = solve(P, { tech: L.tech, X }); if (q.ok) { s = q; break; } P.clues[p] = old;
      }
      if (s.score < L.min || s.score > L.max || (L.hall && !s.use.hall)) continue;
      const two = P.clues.filter(k => k.length > 1).length; if (two > Math.ceil(n * .6)) continue;
      const ORD = { room: 0, either: 0, has: 1, on: 1, by: 2 }; P.clues.forEach(k => k.sort((a, b) => (ORD[a.t] ?? 5) - (ORD[b.t] ?? 5)));
      for (let p = 0; p < n - 1; p++) P.who.push(R.int(CAST[LETTERS[p]].length)); P.who.push(R.int(CAST.V.length));
      P.score = s.score; P.tries = t; return P;
    }
    return null;
  }
  // is dit een hele, eerlijke puzzel? (voor bewaarde spellen en tests)
  function verify(P) {
    try {
      const n = P.n, N = n * n, bad = [];
      if (!(n >= 5 && n <= 9) || P.rooms.length !== N || P.sol.length !== n || P.who.length !== n || P.clues.length !== n || !SCENES[P.sc] || !LEVELS[P.lv]) return ['vorm'];
      if (!P.objs.every(o => OBJ[o.t]) || !P.rn.every(r => SCENES[P.sc].rooms[r]) || !P.who.every((w, p) => castOf(P, p))) bad.push('namen');
      if (wrongOnes(P, P.sol).length) bad.push('oplossing'); if (!solve(P).ok) bad.push('niet logisch op te lossen'); return bad;
    } catch (e) { return ['kapot']; }
  }
  const letterOf = (P, p) => p === P.n - 1 ? 'V' : LETTERS[p], castOf = (P, p) => CAST[letterOf(P, p)][P.who[p]], nameOf = (P, p) => castOf(P, p).n, roomOf = (P, r) => SCENES[P.sc].rooms[P.rn[r]];

  /* ---------- tekst ---------- */
  const LINE = { 0: ['de bovenste rij', 'de linkerkolom'], 1: ['de onderste rij', 'de rechterkolom'] };
  function partText(P, k) {
    const q = k.q !== undefined ? nameOf(P, k.q) : '', a = Math.abs(k.d || 0), many = (s, m) => `precies ${a} ${a === 1 ? s : m}`;
    switch (k.t) {
      case 'room': return 'was ' + roomOf(P, k.r).l; case 'either': return `was ${roomOf(P, k.r).l} of ${roomOf(P, k.r2).l}`; case 'on': return OBJ[k.o].on; case 'by': return 'stond naast ' + OBJ[k.o].a; case 'has': return `was in een ruimte met ${OBJ[k.o].a}`;
      case 'row': return 'was in ' + LINE[k.i ? 1 : 0][0]; case 'col': return 'was in ' + LINE[k.i ? 1 : 0][1]; case 'rim': return 'was aan de rand van de plattegrond'; case 'alone': return 'was helemaal alleen in een ruimte'; case 'same': return `was in dezelfde ruimte als ${q}`;
      case 'dy': return `was ${many('rij', 'rijen')} ${k.d > 0 ? 'boven' : 'onder'} ${q}`; case 'dx': return `was ${many('kolom', 'kolommen')} ${k.d > 0 ? 'links' : 'rechts'} van ${q}`;
      case 'up': return `was in een rij boven ${q}`; case 'down': return `was in een rij onder ${q}`; case 'left': return `was in een kolom links van ${q}`; case 'right': return `was in een kolom rechts van ${q}`;
    } return '';
  }
  function clueText(P, p) {
    if (p === P.n - 1) return 'was alleen met de dader in een ruimte';
    const t = P.clues[p].map(k => partText(P, k)); if (t.length < 2) return t[0];
    const a = P.clues[p][0], b = P.clues[p][1]; if (a.t === 'room' && ['on', 'by'].includes(b.t)) return `${t[1]} ${roomOf(P, a.r).l}`;
    if (a.t === 'either') return `${t[1]}, en ${t[0]}`;                // anders is niet duidelijk waar 'of' bij hoort
    return `${t[0]} en ${t[1].replace(/^was /, a.t === 'on' || a.t === 'by' ? 'was ' : '')}`;
  }
  const list = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' en ' + l[l.length - 1], cap1 = s => s[0].toUpperCase() + s.slice(1);
  function whyText(P, p, w) {
    const nm = q => nameOf(P, q), me = nm(p);
    switch (w.k) {
      case 'rel': return w.a === p ? `Kijk waar ${nm(w.q)} nog kan zijn; dan vallen er vakjes voor ${me} af.` : `${nm(w.a)} ${partText(P, w.c)}. Kijk waar ${nm(w.a)} nog kan zijn; dan vallen er vakjes voor ${me} af.`;
      case 'alone': return w.a === p ? `${me} was alleen. ${cap1(roomOf(P, w.r).l)} was ${nm(w.q)} al, dus daar was ${me} niet.` : `${nm(w.a)} was ${roomOf(P, w.r).l}, en helemaal alleen. Daar was ${me} dus niet.`;
      case 'vic': return w.m === 'vol' ? `${cap1(roomOf(P, w.r).l)} waren al twee anderen. ${me} was met maar één persoon, dus niet daar.` : w.m === 'leeg' ? `${cap1(roomOf(P, w.r).l)} kan niemand anders zijn, dus daar was ${me} niet.` : w.m === 'bezet' ? `${nm(P.n - 1)} en ${nm(w.q)} waren samen ${roomOf(P, w.r).l}. Daar kan niemand anders bij.` : `${nm(P.n - 1)} was ${roomOf(P, w.r).l} met één ander. Alleen ${me} kan dat nog zijn.`;
      case 'last': return `In ${w.nm} ${w.i + 1} kan alleen ${me} nog staan, en in elke ${w.nm} moet iemand staan.`;
      case 'claim': return `${nm(w.q)} kan alleen nog in ${w.nm} ${w.i + 1} staan. Die ${w.nm} is dus bezet.`;
      case 'hall': return `${list(w.s.map(nm))} bezetten samen ${w.nm} ${list(w.i.map(x => x + 1))}. Daar is geen plek meer voor ${me}.`;
    } return '';
  }
  // de eerstvolgende persoon die logisch te plaatsen is, met de redenen
  function nextHint(P, at) {
    const wrong = at.findIndex((c, p) => c >= 0 && c !== P.sol[p]); if (wrong >= 0) return { wrong };
    const X = ctx(P), s = solve(P, { start: at, stopAt: 1, X }), e = s.trace.find(t => t.put !== undefined); if (!e) return null;
    const p = e.p, own = s.trace.filter(t => t.p === p && t.why), lines = own.filter(t => t.why.k === 'line').map(t => t.why.q), why = [];
    why.push(`${nameOf(P, p)} ${clueText(P, p)}.`);
    if (lines.length) why.push(`De rij en kolom van ${list([...new Set(lines)].map(q => nameOf(P, q)))} ${lines.length > 1 ? 'zijn' : 'is'} al bezet.`.replace('De rij en kolom van', lines.length > 1 ? 'De rijen en kolommen van' : 'De rij en kolom van').replace(' is al bezet', ' zijn al bezet'));
    const seen = new Set(); for (const t of own) if (t.why.k !== 'line') { const x = whyText(P, p, t.why); if (!seen.has(x)) { seen.add(x); why.push(x); } }
    const start = []; for (let c = 0; c < X.N; c++) if (!X.block[c] && P.clues[p].every(k => REL[k.t] || k.t === 'alone' || unary(X, k, c))) start.push(c);
    return { p, c: e.put, why: why.length > 5 ? [...why.slice(0, 2), ...why.slice(-3)] : why, start };
  }
  // een vaste zaak: locatie sc, nummer no (0-9), met het in games/pdgen.mjs uitgezochte zaad
  const caseOf = (seeds, sc, no) => generate(CASE_LV[no], seeds[sc][no], { n: CASE_N[no], sc, no });
  const dailySeed = d => hashStr('plaatsdelict-' + d);
  /* ================= tekeningen (svg, 100 eenheden per vakje) ================= */
  const INK = '#2b2536';
  const sv = {
    r: (x, y, w, h, rx, f, x2 = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${f}" ${x2}/>`,
    c: (x, y, r, f, x2 = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${x2}/>`,
    e: (x, y, a, b, f, x2 = '') => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" ${x2}/>`,
    p: (d, f, x2 = '') => `<path d="${d}" fill="${f}" ${x2}/>`,
    l: (d, k = INK, w = 2.6) => `<path d="${d}" fill="none" stroke="${k}" stroke-width="${w}"/>`,
  };
  const NS = 'stroke="none"';
  const ART = (() => {
    const { r, c, e, p, l } = sv, sh = (x, y, a, b = 6) => e(x, y, a, b, '#000', NS + ' opacity=".16"');
    const bone = (d, w) => l(d, INK, w + 4) + l(d, '#f7eedb', w);
    const leaf = (x, y, a, s, f) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})">${p('M0 0C-13-12-11-32 0-42 11-32 13-12 0 0z', f)}${l('M0-3V-30', '#00000033', 2)}</g>`;
    return {
      stoel: sh(50, 88, 28) + l('M32 62V88M68 62V88', '#6d4322', 6) + r(29, 14, 42, 44, 9, '#c9793f') + r(36, 21, 28, 30, 5, '#e6a467', NS) + r(24, 54, 52, 16, 7, '#d98d4f'),
      bank: sh(100, 86, 82) + r(18, 20, 164, 46, 14, '#4f7fa8') + l('M100 24V62', '#33587a') + r(24, 50, 76, 26, 8, '#6b9cc6') + r(100, 50, 76, 26, 8, '#6b9cc6') + r(8, 38, 24, 44, 11, '#5b8cb6') + r(168, 38, 24, 44, 11, '#5b8cb6'),
      bed: r(8, 12, 184, 78, 9, '#8f5c39') + r(16, 18, 170, 66, 7, '#fbfaf6') + r(22, 26, 40, 50, 9, '#dfe8f3') + p('M76 18h104a6 6 0 0 1 6 6v54a6 6 0 0 1-6 6H76z', '#7f9fd8') + p('M76 18h18v66H76z', '#a9c0ea') + l('M118 20v62M150 20v62', '#6786bf', 2),
      kleed: e(50, 52, 44, 34, '#c4515c') + e(50, 52, 35, 26, 'none', 'stroke="#f3d9a4" stroke-width="3"') + e(50, 52, 20, 14, '#e39a5c', 'stroke="#f3d9a4" stroke-width="2.5"') + p('M50 44l6 8-6 8-6-8z', '#f3d9a4', NS),
      ligstoel: sh(50, 88, 34) + l('M22 86L36 58M78 86L64 58', '#8a5a34', 6) + p('M30 10h40l8 62H22z', '#fff8ea') + p('M38 10h8l-2 62H32zM54 10h8l6 62H56z', '#ee7f6b', NS) + p('M30 10h40l8 62H22z', 'none') + r(32, 8, 36, 15, 7, '#ffd9a8'),
      troon: sh(50, 90, 32) + p('M24 84V26l10 8L50 8l16 26 10-8v58z', '#e5b84e') + r(34, 36, 32, 34, 8, '#b23b56') + r(18, 58, 14, 28, 5, '#f0cd74') + r(68, 58, 14, 28, 5, '#f0cd74') + r(28, 68, 44, 14, 5, '#cf5470') + c(50, 23, 4.5, '#6fc3d9'),
      plas: p('M18 56C10 42 28 34 42 36 52 24 78 28 80 42c14 4 12 22 0 26-6 12-30 12-40 6-12 4-24-4-22-18z', '#8fd0ee', 'stroke="#4c9ac4"') + l('M36 48q10-6 20 0M52 62q9-5 17 0', '#ffffffcc', 3.5),
      kussen: sh(50, 82, 34) + p('M16 34C30 26 70 26 84 34c-4 14-4 28 0 42-14 8-54 8-68 0 4-14 4-28 0-42z', '#e58aa5') + c(50, 55, 4, '#b9546f') + l('M50 55L28 42M50 55l22-13M50 55L28 68M50 55l22 13', '#c96d89', 2),
      tafel: sh(50, 88, 32) + l('M50 52V84M34 88L50 78 66 88', '#6d4322', 6) + e(50, 44, 40, 20, '#c98d57') + e(50, 40, 40, 20, '#e3ae78') + e(42, 38, 9, 5.5, '#fff') + r(56, 25, 13, 14, 4, '#7fb6c9'),
      eettafel: sh(100, 88, 78) + l('M28 60V88M172 60V88', '#6d4322', 8) + r(10, 28, 180, 40, 9, '#c98d57') + r(10, 24, 180, 36, 9, '#e3ae78') + r(66, 24, 68, 36, 0, '#fff7ea', NS) + e(36, 41, 13, 8, '#fff') + e(164, 41, 13, 8, '#fff') + e(100, 41, 17, 10, '#cfe0c4') + c(95, 38, 6, '#e06a5a') + c(105, 40, 6, '#efb04c'),
      plant: sh(50, 90, 22) + leaf(50, 62, -58, 1, '#5fa65a') + leaf(50, 62, 58, 1, '#5fa65a') + leaf(50, 62, -28, 1.15, '#74bd69') + leaf(50, 62, 28, 1.15, '#74bd69') + leaf(50, 62, 0, 1.25, '#8cd07d') + p('M32 60h36l-5 30H37z', '#d0713f') + r(29, 56, 42, 10, 4, '#e58a55'),
      boekenkast: r(14, 6, 72, 86, 5, '#7c4f31') + r(21, 13, 58, 21, 1, '#4d2f1d') + r(21, 39, 58, 21, 1, '#4d2f1d') + r(21, 65, 58, 21, 1, '#4d2f1d') + [[24, 15, 8, 19, '#d9604f'], [33, 17, 7, 17, '#e8b84f'], [41, 15, 9, 19, '#5d9fc4'], [56, 18, 7, 16, '#7fb069'], [64, 15, 10, 19, '#b48ad0'], [28, 43, 9, 17, '#5d9fc4'], [38, 41, 8, 19, '#efe3cc'], [54, 41, 9, 19, '#d9604f'], [64, 44, 8, 16, '#e8b84f'], [24, 68, 8, 18, '#7fb069'], [33, 67, 9, 19, '#b48ad0'], [50, 69, 7, 17, '#e8b84f'], [58, 67, 9, 19, '#5d9fc4'], [68, 70, 7, 16, '#d9604f']].map(([x, y, w, h, f]) => r(x, y, w, h, 1.5, f, 'stroke-width="1.6"')).join(''),
      kast: sh(50, 93, 34, 4) + r(16, 8, 68, 82, 6, '#b87a4b') + r(22, 14, 26, 50, 3, '#d29866') + r(52, 14, 26, 50, 3, '#d29866') + r(22, 69, 56, 15, 3, '#d29866') + c(44, 40, 3, '#f7dfa8') + c(56, 40, 3, '#f7dfa8') + c(50, 76, 3, '#f7dfa8'),
      fornuis: r(14, 12, 72, 78, 7, '#e9edf0') + r(14, 12, 72, 24, 7, '#59606e') + e(34, 23, 11, 6, '#2c303a', 'stroke="#ef7a5a"') + e(66, 23, 11, 6, '#2c303a') + r(23, 52, 54, 30, 5, '#3b404d') + p('M32 78c0-10 8-10 9-18 8 6 6 10 11 12 3-3 2-6 2-8 8 6 8 10 8 14z', '#f59a4a', NS) + [28, 43, 57, 72].map(x => c(x, 44, 3.2, '#ef7a5a', 'stroke-width="1.5"')).join(''),
      koelkast: sh(50, 94, 28, 4) + r(22, 5, 56, 86, 9, '#d6ebf2') + l('M22 34h56') + l('M32 16v10M32 44v18', '#7a94a3', 5) + r(52, 46, 14, 11, 2, '#f7d774', 'stroke-width="1.6"') + c(62, 20, 4, '#ec7a6a', 'stroke-width="1.6"'),
      lamp: c(50, 28, 27, '#ffe9a0', NS + ' opacity=".55"') + sh(50, 90, 18, 5) + l('M50 42V84', '#4b4a5c', 5) + e(50, 86, 16, 5, '#5e5d72') + p('M36 14h28l11 28H25z', '#ffd36b') + l('M44 18l-6 20', '#fff3c9', 3),
      piano: sh(100, 90, 78) + r(16, 12, 168, 72, 8, '#3c3448') + r(26, 20, 148, 18, 4, '#554a66') + r(12, 48, 176, 22, 4, '#fdfbf5') + [...Array(12)].map((_, i) => l(`M${26 + i * 14} 50v18`, '#aaa3b3', 1.6)).join('') + [26, 40, 68, 82, 96, 124, 138, 166].map(x => r(x - 4, 48, 8, 12, 1, INK, NS)).join('') + r(84, 17, 32, 24, 2, '#fff8e8') + l('M90 25h20M90 32h20', '#8d8496', 2),
      schilderij: l('M34 88L46 12M66 88L54 12M50 60v28', '#8a5a34', 5) + r(18, 18, 64, 48, 3, '#fffaf0') + p('M20 64l16-22 11 13 12-19 21 28z', '#7fb58a', NS) + c(66, 31, 7, '#f2b24b', NS) + r(18, 18, 64, 48, 3, 'none') + r(22, 65, 56, 7, 3, '#a06b3f'),
      beeld: sh(50, 92, 28, 5) + p('M34 70c0-20 4-30 16-30s16 10 16 30z', '#e4e2e8') + c(50, 27, 14, '#f0eef4') + p('M36 24c0-16 28-16 28 0-6-6-22-6-28 0z', '#cfccd8') + l('M42 46q8 8 16 0', '#b9b5c4') + r(26, 69, 48, 9, 2, '#c9c5d3') + r(31, 78, 38, 14, 2, '#aaa5b8'),
      vitrine: sh(50, 93, 32, 4) + r(20, 56, 60, 34, 4, '#8b5e3c') + r(18, 10, 64, 48, 5, '#d6eef7', 'fill-opacity=".85"') + p('M32 48l5-22 8 12 5-18 5 18 8-12 5 22z', '#f0c04f') + l('M25 18l10-4M25 28l5-3', '#fff', 4) + r(38, 68, 24, 10, 2, '#f1dfb8'),
      boom: sh(50, 90, 28) + p('M43 88l3-34h8l3 34z', '#8a5a34') + p('M50 6c18 0 24 12 22 20 14 4 14 26-2 30-6 10-32 10-40 0C14 54 12 32 28 26 26 14 36 6 50 6z', '#6fb35c') + p('M36 22c4-8 14-10 20-6M30 42c-3-5 0-10 4-11', 'none', 'stroke="#a7da8a" stroke-width="4"') + c(60, 40, 4.5, '#ec6b57') + c(42, 49, 4.5, '#ec6b57') + c(58, 21, 4.5, '#ec6b57'),
      den: sh(50, 91, 24) + r(44, 76, 12, 15, 2, '#7d5232') + p('M50 34L82 78H18z', '#2f7a57') + p('M50 18L76 56H24z', '#3c9067') + p('M50 4L69 34H31z', '#4da67a') + l('M36 50l8-10M32 72l8-10', '#a5dcbf', 3),
      struik: sh(50, 82, 36) + p('M14 72C6 56 20 44 30 48 32 30 60 28 64 42c16-8 30 12 20 28-6 12-62 14-70 2z', '#63a85a') + [[30, 62], [48, 48], [66, 58], [50, 70], [76, 68]].map(([x, y]) => c(x, y, 5.5, '#f2a0bd') + c(x, y, 1.8, '#fff3b0', NS)).join(''),
      tent: sh(100, 88, 88) + p('M58 14h88l42 72H26z', '#f0a24a') + p('M58 14L12 86h92z', '#f7bf74') + p('M58 30L36 86h44z', '#7a4320') + p('M58 30L36 86h14z', '#ffdba6') + l('M12 86l-6 4M188 86l6 4M58 14V6'),
      vuur: sh(50, 88, 30) + l('M30 90L38 70M70 90L62 70', '#4b4a5c', 5) + p('M50 8c4 14 22 22 20 40-1 12-10 18-20 18s-20-7-20-18c0-9 6-12 8-20 4 3 5 7 6 10 6-8 8-18 6-30z', '#f3803f') + p('M51 34c2 8 10 12 9 20-1 6-5 9-10 9s-9-4-9-9c0-6 8-10 10-20z', '#ffd45c', NS) + p('M22 58h56l-9 20H31z', '#5e5d72') + l('M38 60l3 16M50 60v16M62 60l-3 16', '#3b3a48', 2.5),
      kano: sh(100, 72, 88) + p('M6 34c40 14 148 14 188 0-8 26-34 36-94 36S14 60 6 34z', '#d6543f') + p('M6 34c40 14 148 14 188 0-20 20-168 20-188 0z', '#8f2f24') + l('M30 78L168 20', '#9a6a3c', 5) + e(172, 18, 15, 7, '#e8bd7d', 'transform="rotate(-23 172 18)"'),
      auto: sh(100, 82, 88) + p('M12 70V52c0-7 6-10 16-11l22-4 20-19c3-3 7-4 11-4h40c6 0 10 2 14 6l17 18 24 5c8 2 12 6 12 14v13z', '#4fa3a5') + p('M62 38l16-14c2-2 4-2 6-2h12v16zM104 22h16c4 0 7 1 9 4l11 12h-36z', '#d5f0f5') + l('M100 42v26', '#357a7c') + r(8, 60, 184, 12, 5, '#3b7f82') + c(46, 72, 15, '#33303e') + c(46, 72, 6, '#cfd3da') + c(154, 72, 15, '#33303e') + c(154, 72, 6, '#cfd3da') + r(180, 48, 10, 8, 3, '#ffe28a'),
      harnas: sh(50, 93, 24, 4) + p('M34 90l4-34h24l4 34H54V68h-8v22z', '#97a2b5') + p('M26 40c8-6 40-6 48 0l-6 24H32z', '#c3ccd9') + p('M36 30c0-26 28-26 28 0v6H36z', '#aab5c6') + l('M40 27h20M50 27v9', INK, 3.5) + p('M50 10c2-8 12-8 14-2-6 0-9 2-14 6z', '#d6543f') + c(24, 47, 7, '#aab5c6') + c(76, 47, 7, '#aab5c6') + l('M84 12v76', '#8a5a34', 4) + p('M84 2l5 12H79z', '#dfe5ee'),
      ton: sh(50, 90, 30) + p('M26 16h48c12 22 12 48 0 72H26c-12-24-12-50 0-72z', '#b9783f') + e(50, 16, 24, 7, '#d79a5f') + l('M40 24c-5 20-5 42 0 63M60 24c5 20 5 42 0 63', '#8a5428', 2) + l('M20 36h60M20 68h60', '#5e5d72', 6),
      kist: sh(50, 88, 38) + r(12, 42, 76, 44, 5, '#a9673a') + p('M12 44c0-34 76-34 76 0z', '#c4814c') + l('M28 24v60M72 24v60', '#e3b24c', 6) + r(41, 38, 18, 20, 4, '#f0c65f') + c(50, 47, 3, INK, NS),
      fontein: sh(50, 88, 42) + e(50, 74, 42, 16, '#b9b5c6') + e(50, 71, 35, 11, '#7cc7e8') + r(45, 38, 10, 34, 3, '#d3d0dc') + e(50, 40, 21, 7, '#d3d0dc') + e(50, 38, 16, 4.5, '#7cc7e8') + l('M50 34C50 14 34 14 32 34M50 34C50 14 66 14 68 34M50 34V12', '#58b4de', 4),
      sneeuwpop: sh(50, 91, 28) + c(50, 68, 23, '#fff') + c(50, 34, 16, '#fff') + r(36, 14, 28, 6, 2, '#3b3a48') + r(41, 1, 18, 15, 2, '#3b3a48') + p('M50 34l16 4-16 3z', '#f28b3c', 'stroke-width="1.8"') + c(44, 30, 2.4, INK, NS) + c(56, 30, 2.4, INK, NS) + p('M35 45c9 6 21 6 30 0v7c-9 6-21 6-30 0z', '#d6543f') + c(50, 64, 2.6, INK, NS) + c(50, 74, 2.6, INK, NS),
      hooi: sh(50, 84, 40) + r(10, 30, 80, 52, 14, '#edc65b') + l('M22 42h14M46 38h16M30 54h18M60 52h18M20 66h14M46 70h20M72 66h10', '#c99a32', 3) + l('M34 31v50M66 31v50', '#a4683a', 4),
      tractor: sh(100, 90, 82) + r(36, 38, 92, 30, 6, '#d9503f') + p('M118 12h50v42h-50z', '#e76a55') + r(126, 18, 34, 24, 3, '#d5f0f5') + r(112, 6, 62, 9, 4, '#a8382b') + l('M56 38V16', '#4b4a5c', 7) + c(150, 64, 27, '#33303e') + c(150, 64, 12, '#f2c14e') + c(54, 72, 18, '#33303e') + c(54, 72, 8, '#f2c14e') + r(30, 48, 9, 9, 3, '#ffe28a'),
      koe: sh(100, 90, 66) + bone('M58 66v20M76 66v20M128 66v20M146 66v20', 7) + p('M44 34c4-10 100-12 110 0 6 12 4 32-6 38H56c-12-6-16-26-12-38z', '#fbf7f0') + p('M66 29c14-3 26 2 22 14-4 10-24 8-26-2zM116 28c14 0 30 0 34 10 2 14-10 14-18 10s-20-8-16-20z', '#3f3848', NS) + p('M44 34c4-10 100-12 110 0 6 12 4 32-6 38H56c-12-6-16-26-12-38z', 'none') + p('M22 24l10 4c6-6 18-6 24 0l10-4c0 8-4 10-10 10 2 12-4 24-12 24s-14-12-12-24c-6 0-10-2-10-10z', '#fbf7f0') + e(44, 53, 11, 8, '#f3a9ac') + c(38, 38, 2.6, INK, NS) + c(50, 38, 2.6, INK, NS) + l('M156 38c12 6 6 20 12 28', INK, 3),
      kip: sh(50, 86, 24) + l('M44 74v12M56 74v12', '#ef9b3a', 4) + p('M24 40c8 8 14 6 20 0 2-16 6-22 16-22 12 0 15 10 13 20 8 24-6 38-24 38S20 62 24 40z', '#fff') + p('M54 18c0-8 5-8 6-3 2-6 8-5 7 0 5-2 7 4 2 7z', '#e0524a') + p('M73 28l12 5-12 5z', '#f2a93e') + c(65, 28, 2.6, INK, NS) + p('M34 52c10-6 20 0 22 6-6 8-20 6-22-6z', '#eee2d2'),
      spiegel: sh(50, 93, 26, 4) + r(24, 4, 52, 84, 26, '#c98d57') + r(31, 11, 38, 70, 19, '#cfeaf4') + l('M40 40L56 20M42 56l18-23', '#fff', 5) + l('M30 90h40', '#8a5a34', 6),
      camera: l('M50 54L28 90M50 54L72 90M50 54V90', '#4b4a5c', 5) + r(20, 28, 48, 30, 5, '#474357') + p('M68 38l17-9v28l-17-9z', '#5e5a72') + c(33, 18, 13, '#6a6580') + c(57, 16, 11, '#6a6580') + c(33, 18, 4, '#cfcbdc') + c(57, 16, 3.5, '#cfcbdc') + c(30, 42, 4, '#ec5b4e'),
      sarcofaag: sh(50, 93, 24, 4) + p('M50 4c14 0 20 8 20 20 10 4 12 14 10 24L68 92H32L20 48c-2-10 0-20 10-24C30 12 36 4 50 4z', '#e9b93f') + p('M34 24c0-22 32-22 32 0l3 18H31z', '#3f78b5') + e(50, 26, 10, 12, '#f0cf9a') + c(46, 25, 1.8, INK, NS) + c(54, 25, 1.8, INK, NS) + l('M28 50l22 10 22-10M32 66h36M34 78h32', '#3f78b5', 4),
      dino: sh(100, 90, 74) + r(60, 85, 90, 7, 3, '#8a5a34') + bone('M34 32C70 30 80 42 110 40s40 8 76-8', 7) + bone('M80 42q-5 14 3 22M94 43q-5 14 3 23M108 42q-4 13 3 21M122 42q-2 10 2 17', 4.5) + bone('M86 64L76 84M128 58l9 14-5 13', 6) + p('M6 24c6-18 34-18 42 0l-5 12-33-2 14-6-17 1z', '#f7eedb') + c(33, 21, 3.6, INK, NS) + l('M14 30v5M20 30v5M26 31v5', INK, 1.8),
      kapstok: sh(50, 91, 22, 5) + l('M50 10V84M34 90l16-10 16 10', '#7d5232', 6) + l('M50 24c-10 0-16-4-18-10M50 24c10 0 16-4 18-10', '#7d5232', 5) + p('M22 22c8-6 14 0 18 4l-2 40H18z', '#5b86b5') + p('M60 18c10-4 20 0 22 6l-22 2z', '#c4515c') + e(71, 23, 15, 4, '#a63d49'),
      stuurwiel: sh(50, 93, 20, 4) + r(44, 60, 12, 32, 3, '#7d5232') + [0, 45, 90, 135].map(a => `<g transform="rotate(${a} 50 42)">${l('M50 4v76', '#a9673a', 6)}</g>`).join('') + c(50, 42, 26, 'none', 'stroke="#2b2536" stroke-width="11"') + c(50, 42, 26, 'none', 'stroke="#c4814c" stroke-width="7"') + c(50, 42, 7, '#f0c65f'),
      boei: sh(50, 84, 34) + c(50, 48, 27, 'none', 'stroke="#2b2536" stroke-width="22"') + c(50, 48, 27, 'none', 'stroke="#fff" stroke-width="17"') + c(50, 48, 27, 'none', 'stroke="#e5533f" stroke-width="17" stroke-dasharray="21.2 21.2" stroke-dashoffset="10.6"'),
      ketel: sh(50, 92, 32, 5) + r(20, 26, 60, 60, 14, '#c07a4a') + l('M20 42h60M20 72h60', '#8f5530', 4) + r(42, 8, 16, 20, 3, '#8d93a0') + c(50, 57, 12, '#fdfbf5') + l('M50 57l6-6', '#d6543f', 3) + l('M80 34h10V14', '#8d93a0', 6) + c(28, 34, 2, '#f7dfa8', NS) + c(72, 34, 2, '#f7dfa8', NS),
      skis: sh(50, 91, 26, 5) + `<g transform="rotate(-9 50 90)">${p('M34 90V16c0-8 10-8 10 0v74z', '#e5533f')}${r(33, 50, 12, 10, 2, '#3b3a48')}</g><g transform="rotate(9 50 90)">${p('M56 90V16c0-8 10-8 10 0v74z', '#4a8fd0')}${r(55, 50, 12, 10, 2, '#3b3a48')}</g>` + l('M22 88L14 24M78 88l8-64', '#6a6580', 3) + e(21, 80, 7, 3, '#cfd3da') + e(79, 80, 7, 3, '#cfd3da'),
      automaat: sh(50, 93, 30, 4) + r(20, 18, 56, 72, 8, '#9a4fb0') + p('M20 28c0-28 56-28 56 0z', '#f0c04f') + r(27, 34, 42, 22, 4, '#fff') + l('M41 34v22M55 34v22') + c(34, 45, 4.5, '#e5533f', 'stroke-width="1.6"') + c(48, 45, 4.5, '#f0c04f', 'stroke-width="1.6"') + c(62, 45, 4.5, '#5fb36a', 'stroke-width="1.6"') + r(30, 72, 36, 10, 3, '#5e2f70') + l('M76 52h9V34', '#8d93a0', 5) + c(85, 30, 6, '#e5533f'),
      trommel: sh(50, 86, 34) + p('M16 36v36c0 16 68 16 68 0V36z', '#c4515c') + l('M18 44l16 38L50 48l16 34 16-38', '#fbeed3', 3) + e(50, 36, 34, 13, '#fbf4e4') + l('M58 34L84 8M46 36L22 6', '#a9673a', 5),
      pop: sh(50, 92, 20, 5) + l('M50 62V86M34 91l16-8 16 8', '#7d5232', 5) + p('M34 26c4 2 10 3 16 3s12-1 16-3c8 8 2 18 0 24 2 6 4 10 3 16H31c-1-6 1-10 3-16-2-6-8-16 0-24z', '#6cb0a8') + r(44, 12, 12, 17, 4, '#e3ae78') + l('M50 30v35', '#418079', 2) + l('M36 50q14 6 28 0', '#f3d9a4', 4),
    };
  })();

  /* ---------- vloeren: een rustig patroon per soort ---------- */
  const shade = (h, a) => { const v = parseInt(h.slice(1), 16), f = x => Math.max(0, Math.min(255, Math.round(a < 0 ? x * (1 + a) : x + (255 - x) * a))); return `rgb(${f(v >> 16)},${f((v >> 8) & 255)},${f(v & 255)})`; };
  const FLOOR = {
    tegel: k => [50, sv.r(1, 1, 48, 48, 3, shade(k, .22)) + sv.r(5, 5, 40, 40, 2, shade(k, .32), 'opacity=".5"')],
    plank: k => [100, sv.l('M0 25H100M0 50H100M0 75H100M0 100H100M30 0V25M78 25V50M48 50V75M12 75V100', shade(k, -.13), 1.8) + sv.l('M8 12h14M50 38h16M62 62h22M30 88h12', shade(k, .2), 2)],
    tapijt: k => [25, sv.c(6, 6, 1.9, shade(k, .25)) + sv.c(18.5, 18.5, 1.9, shade(k, -.1))],
    steen: k => [100, sv.r(3, 3, 44, 28, 6, shade(k, .2)) + sv.r(53, 3, 44, 28, 6, shade(k, .1)) + sv.r(-22, 36, 44, 28, 6, shade(k, .1)) + sv.r(28, 36, 44, 28, 6, shade(k, .24)) + sv.r(78, 36, 44, 28, 6, shade(k, .1)) + sv.r(3, 69, 44, 28, 6, shade(k, .14)) + sv.r(53, 69, 44, 28, 6, shade(k, .2))],
    gras: k => [100, sv.l('M14 30l4-9 4 9M62 18l4-9 4 9M38 66l4-9 4 9M80 76l4-9 4 9M10 90l4-9 4 9', shade(k, -.16), 2.4) + sv.c(48, 34, 2.4, '#fff', 'opacity=".7"') + sv.c(82, 44, 2.4, '#ffe58a')],
    zand: k => [100, sv.l('M6 22q10-7 20 0t20 0M54 52q10-7 20 0t20 0M10 82q10-7 20 0t20 0', shade(k, -.1), 2.4) + sv.c(72, 20, 1.8, shade(k, -.2)) + sv.c(28, 54, 1.8, shade(k, -.2)) + sv.c(76, 84, 1.8, shade(k, -.2))],
    asfalt: k => [100, sv.c(16, 22, 1.8, shade(k, .3)) + sv.c(62, 12, 1.6, shade(k, -.2)) + sv.c(40, 56, 1.8, shade(k, -.2)) + sv.c(84, 48, 1.8, shade(k, .3)) + sv.c(24, 86, 1.6, shade(k, -.2)) + sv.c(72, 82, 1.8, shade(k, .3))],
    beton: k => [100, sv.l('M0 100H100M100 0V100', shade(k, -.12), 2.4) + sv.c(10, 10, 2.4, shade(k, -.2)) + sv.c(90, 90, 2.4, shade(k, -.2))],
    sneeuw: k => [100, sv.l('M8 30q18-10 36 0M54 70q18-10 36 0', shade(k, -.09), 3) + sv.c(70, 24, 2.4, shade(k, -.12)) + sv.c(26, 74, 2.4, shade(k, -.12))],
    ijs: k => [100, sv.l('M10 40L40 10M20 48L46 22M56 92L90 58M70 94L94 70', '#ffffffcc', 3)],
  };

  /* ---------- portretten: een buste in een rondje ---------- */
  const SKIN = ['#fbd9c0', '#f3c5a0', '#d99f73', '#b1764c', '#7d4e33'], RING = ['#e8735f', '#4f9fd8', '#58b07c', '#e6a93c', '#a583dc', '#3fb0ae', '#e07fae', '#8d9a4c', '#8b8fa3'];
  function bust(o) {
    const { r, c, e, p, l } = sv, s = SKIN[o.s], k = o.k, has = x => o.x.includes(x), dk = shade(s, -.16), hd = shade(k, -.25); let b = '', f = '';
    if (o.h === 'lang') b += p('M24 44C22 14 78 14 76 44l4 36c-10 8-50 8-60 0z', k);
    if (o.h === 'krul') b += [[28, 38, 13], [24, 52, 11], [76, 52, 11], [72, 38, 13], [38, 24, 13], [62, 24, 13], [50, 19, 13]].map(q => c(...q, k)).join('') + e(50, 38, 27, 20, k, NS);
    if (o.h === 'staart') b += p('M70 30c20-4 22 24 12 40-8-4-12-20-14-30z', k);
    if (o.h === 'knot') b += c(50, 13, 11, k);
    if (o.h === 'doek') b += p('M22 46C20 10 80 10 78 46l6 40H16z', k);
    if (has('bril') || has('zonnebril')) f += has('zonnebril') ? r(31, 41, 17, 12, 5, INK) + r(52, 41, 17, 12, 5, INK) + l('M47 45h6') : c(40, 46, 7.5, '#ffffff66', 'stroke-width="2.4"') + c(60, 46, 7.5, '#ffffff66', 'stroke-width="2.4"') + l('M47.5 45q2.5-2 5 0');
    const top = { kort: 'M28 42C24 14 76 14 72 42c-3-9-8-13-13-13H41c-5 0-10 4-13 13z', kuif: 'M28 42C22 12 60 6 76 18c4 6 0 16-4 24-2-10-6-13-14-12-12 1-22-3-30 12z', bob: 'M24 58C16 10 84 10 76 58c-6 2-8 0-8-4 0-14-4-22-12-24-8 6-18 6-24 8-1 6 0 12 0 16 0 4-2 6-8 4z', lang: 'M28 46C24 16 76 16 72 46c-4-10-12-16-22-17-10 1-18 7-22 17z', staart: 'M28 44C24 14 76 14 72 44c-4-10-20-10-30-15-6 3-11 7-14 15z', knot: 'M28 43C24 14 76 14 72 43c-6-10-14-14-22-14s-16 4-22 14z', krul: 'M29 42c-4-8 4-16 10-14 4-6 18-6 22 0 6-2 14 6 10 14-6-8-10-8-14-5-6-4-10-4-15 0-4-3-8-1-13 5z', kaal: '' }[o.h];
    const mouth = has('baard') ? '' : l('M44 60q6 5 12 0', shade(s, -.5), 2.4);
    let out = b + p('M10 104c0-22 14-32 40-32s40 10 40 32z', o.t) + p('M41 60h18v14c-4 7-14 7-18 0z', dk) + p('M36 73l14 12 14-12', 'none', `stroke="${shade(o.t, -.3)}"`);
    if (o.h !== 'doek' && o.h !== 'lang' && o.h !== 'bob') out += c(28, 48, 5, s) + c(72, 48, 5, s);
    out += p('M29 42c0-20 42-20 42 0 0 16-8 27-21 27S29 58 29 42z', s);
    if (has('baard')) out += p('M29 46c4 6 8 9 12 9 6-2 12-2 18 0 4 0 8-3 12-9 0 18-8 28-21 28S29 64 29 46z', hd) + l('M45 61q5 3 10 0', '#fff', 2.6);
    out += c(41, 46, 2.5, INK, NS) + c(59, 46, 2.5, INK, NS) + l('M36 39q5-3 9 0M55 39q5-3 9 0', o.h === 'doek' ? INK : hd, 2.4) + l('M50 48q-2 4 1 5', dk, 2.2) + mouth;
    if (has('snor')) out += p('M50 56c-6-4-13-1-15 4 6 2 12 1 15-2 3 3 9 4 15 2-2-5-9-8-15-4z', hd, 'stroke-width="1.6"');
    out += f; if (top) out += p(top, k); if (o.h === 'kaal') out += l('M30 38c2-6 4-9 7-12M70 38c-2-6-4-9-7-12', k, 4);
    if (o.h === 'doek') out += p('M27 48C23 14 77 14 73 48c-3-14-11-20-23-20S30 34 27 48z', k) + p('M29 56c6 18 36 18 42 0 2 14-6 24-21 24S27 70 29 56z', k);
    if (has('pet')) out += p('M27 34C25 8 75 8 73 34z', '#3f6fa8') + p('M52 34c12-4 28-2 32 5-10 1-24 0-32-5z', '#2f5684');
    if (has('kapitein')) out += p('M26 28c0-18 48-18 48 0l-4 6H30z', '#fff') + p('M29 32c12-4 30-4 42 0v6c-14-4-28-4-42 0z', '#23304f') + c(50, 24, 4, '#e8bd4e');
    if (has('koksmuts')) out += p('M30 34V24c-12-4-6-20 6-16 4-8 24-8 28 0 12-4 18 12 6 16v10z', '#fff') + l('M31 30h38', '#c9c9cf', 2);
    if (has('muts')) out += p('M27 36C25 8 75 8 73 36z', '#c4515c') + r(25, 30, 50, 10, 5, '#e58a7a') + c(50, 11, 6, '#fff');
    if (has('strohoed')) out += p('M34 30c0-22 32-22 32 0z', '#eccb7c') + e(50, 31, 34, 7, '#e2bb62') + l('M34 27q16 5 32 0', '#b5484f', 4);
    if (has('hogehoed')) out += r(33, 2, 34, 28, 3, '#33303e') + r(33, 21, 34, 6, 0, '#b5484f') + e(50, 31, 28, 5, '#33303e');
    if (has('oorbel')) out += c(27, 57, 3, '#f0c65f', 'stroke-width="1.4"') + c(73, 57, 3, '#f0c65f', 'stroke-width="1.4"');
    if (has('bloem')) out += [0, 72, 144, 216, 288].map(a => `<ellipse cx="70" cy="22" rx="4" ry="6" fill="#fff" transform="rotate(${a} 70 28)" stroke-width="1.4"/>`).join('') + c(70, 28, 3, '#f0c65f', NS);
    if (has('strik')) out += p('M50 82l-12-6v13zM50 82l12-6v13z', '#d6543f') + c(50, 82, 3, '#a63d49');
    return out;
  }
  const STR = `stroke="${INK}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"`;
  let artId = 0;
  // face: het rondje met ring; dood: grijs met krijtstreep
  function face(o, i, { v = false } = {}) {
    const id = 'pdc' + (++artId), ring = v ? RING[8] : RING[i];
    return `<svg viewBox="0 0 100 100" aria-hidden="true"><defs><clipPath id="${id}"><circle cx="50" cy="50" r="46"/></clipPath></defs><circle cx="50" cy="50" r="46" fill="${shade(ring, .62)}"/><g clip-path="url(#${id})" ${STR}><g transform="translate(5 10) scale(.9)">${bust(o)}</g></g><circle cx="50" cy="50" r="46" fill="none" stroke="${ring}" stroke-width="7"${v ? ' stroke-dasharray="13 7"' : ''}/></svg>`;
  }

  /* ---------- de hele plattegrond als één svg ---------- */
  function boardSvg(P) {
    const n = P.n, W = n * 100, { r, l } = sv, at = (y, x) => y < 0 || x < 0 || y >= n || x >= n ? -1 : P.rooms[y * n + x], uid = 'pdf' + (++artId); let defs = '', fl = '', thin = '', wall = '', lab = '', ob = '';
    P.rn.forEach((_, i) => { const q = roomOf(P, i), [sz, body] = FLOOR[q.f](q.c); defs += `<pattern id="${uid}-${i}" width="${sz}" height="${sz}" patternUnits="userSpaceOnUse"><rect width="${sz}" height="${sz}" fill="${q.c}"/>${body}</pattern>`; });
    P.rn.forEach((_, i) => { let d = ''; for (let c = 0; c < n * n; c++) if (P.rooms[c] === i) d += `M${c % n * 100} ${Math.floor(c / n) * 100}h100v100h-100z`; fl += `<path d="${d}" fill="url(#${uid}-${i})"/>`; });
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const a = at(y, x); if (x < n - 1) { if (at(y, x + 1) === a) thin += `M${x * 100 + 100} ${y * 100}v100`; else wall += `M${x * 100 + 100} ${y * 100}v100`; } if (y < n - 1) { if (at(y + 1, x) === a) thin += `M${x * 100} ${y * 100 + 100}h100`; else wall += `M${x * 100} ${y * 100 + 100}h100`; }
    }
    for (const o of P.objs) { const c = o.c[0]; ob += `<g transform="translate(${c % n * 100 + 6 * o.c.length} ${Math.floor(c / n) * 100 + 8}) scale(.88)">${ART[o.t]}</g>`; }
    // naam op de langste bovenmuur van de ruimte
    const fs = n > 7 ? 25 : 23;
    P.rn.forEach((_, i) => {
      let best = null; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (at(y, x) === i && at(y - 1, x) !== i && !(at(y, x - 1) === i && at(y - 1, x - 1) !== i)) { let w = 1; while (at(y, x + w) === i && at(y - 1, x + w) !== i) w++; if (!best || w > best.w) best = { x, y, w }; }
      const t = roomOf(P, i).n, w = t.length * fs * .6 + 24, cx = Math.max(w / 2 + 6, Math.min(W - w / 2 - 6, best.x * 100 + best.w * 50)), y = best.y * 100;
      lab += `<g><rect x="${(cx - w / 2).toFixed(1)}" y="${y - fs / 2 - 5}" width="${w.toFixed(1)}" height="${fs + 10}" rx="${fs / 2 + 5}" fill="#fffdf7" stroke="${INK}" stroke-width="3"/><text x="${cx.toFixed(1)}" y="${y + fs * .35}" text-anchor="middle" font-size="${fs}" font-weight="700" fill="${INK}">${t}</text></g>`;
    });
    return { base: `<svg viewBox="0 0 ${W} ${W}" aria-hidden="true"><defs>${defs}</defs>${fl}<path d="${thin}" stroke="${INK}" stroke-opacity=".3" stroke-width="2.5" fill="none"/><g ${STR}>${ob}</g><path d="${wall}" stroke="${INK}" stroke-width="9" stroke-linecap="square" fill="none"/></svg>`,
      labels: `<svg viewBox="0 0 ${W} ${W}" aria-hidden="true">${lab}</svg>` };
  }
  const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  /* ================= instellingen en voortgang ================= */
  const opt = Object.assign({ sound: true, dim: true, sc: 0 }, store.get('pd.settings', {})); if (!SCENES[opt.sc]) opt.sc = 0;
  const saveOpt = () => store.set('pd.settings', opt);
  if (opt.music === undefined) opt.music = opt.sound !== false; Sfx.gate('pd', () => opt.music !== false);
  const sfx = n => { if (opt.sound) Sfx.play('pd' + n); };
  const stats = Object.assign({ solved: 0, cases: {}, best: {}, clean: 0, expert: 0, daily: {}, dailyWon: 0, time: 0 }, store.get('pd.stats', {}));
  const saveStats = () => store.set('pd.stats', stats);
  const dayStr = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const fmtTime = s => { s = Math.max(0, Math.round(Number.isFinite(s) ? s : 0)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const starsHtml = k => [1, 2, 3].map(i => `<i class="${i <= k ? 'on' : ''}">★</i>`).join('');
  const RULES = ['In elke <b>rij</b> en elke <b>kolom</b> staat precies één persoon, het slachtoffer telt mee.', 'Elke <b>aanwijzing</b> is waar. Naast betekent: links, rechts, boven of onder, in dezelfde ruimte.', 'Op een stoel, bank, bed, kleed of in een plas kan iemand staan. Andere voorwerpen houden een vakje <b>bezet</b>.', 'De <b>dader</b> is de enige die samen met het slachtoffer in één ruimte was.'];
  const MORE = ['Kies een persoon en tik op een vakje. Nog een keer tikken haalt iemand weer weg.', 'Met <b>Potlood</b> zet je een letter neer voor wie er misschien staat; een vakje lang ingedrukt houden doet hetzelfde. Een <b>Kruisje</b> betekent: hier staat niemand.', 'Vast? <b>💡</b> legt uit wie je nu kunt plaatsen en waarom. Je hoeft nooit te gokken.'];

  /* ================= stand =================
     P: de puzzel, G: dit spel. Het scherm wordt altijd helemaal uit P en G opgebouwd. */
  let P = null, G = null, X = null, sel = -1, mode = 'put', hint = null, bad = [], fresh = -1, FACE = [];
  const scr = $('#pd'), main = $('#pdMain'), box = $('#pdBox'), grid = $('#pdGrid');
  const newG = daily => ({ at: new Array(P.n).fill(-1), notes: {}, x: {}, undo: [], hints: 0, miss: 0, time: 0, phase: 'play', daily: daily || null });
  const live = () => !!(P && G && G.phase !== 'done');
  const started = () => live() && (G.undo.length > 0 || G.phase === 'ask');
  const colOf = p => p === P.n - 1 ? RING[8] : RING[p], who = c => G.at.indexOf(c), row = c => Math.floor(c / P.n), col = c => c % P.n;
  const titleOf = () => P.no >= 0 ? SCENES[P.sc].cases[P.no] : SCENES[P.sc].cases[P.seed % 10];

  function fit() {
    if (current !== 'pd' || !P) return;
    const land = innerWidth > innerHeight * 1.1; scr.classList.toggle('land', land);
    const m = main.getBoundingClientRect(); if (m.width < 60 || m.height < 60) return;
    const gs = Math.floor(Math.max(160, land ? Math.min(m.height - 28, m.width * .58) : Math.min(m.width - 16, m.height * (m.height < 620 ? .55 : .6), 760)) / P.n) * P.n;
    box.style.width = box.style.height = gs + 'px'; box.style.setProperty('--cs', gs / P.n + 'px');
  }
  function buildBoard() {
    X = ctx(P); FACE = P.who.map((_, p) => face(castOf(P, p), p, { v: p === P.n - 1 }));
    const b = boardSvg(P); $('#pdBase').innerHTML = b.base; $('#pdLabels').innerHTML = b.labels;
    grid.style.gridTemplate = `repeat(${P.n},1fr)/repeat(${P.n},1fr)`;
    grid.innerHTML = Array.from({ length: P.n * P.n }, (_, c) => `<button data-c="${c}"></button>`).join('');
  }
  function render() {
    if (!P || !G) return;
    const n = P.n, rows = new Set(), cols = new Set(); G.at.forEach(c => { if (c >= 0) { rows.add(row(c)); cols.add(col(c)); } });
    [...grid.children].forEach((b, c) => {
      const p = who(c), dim = p < 0 && opt.dim && (rows.has(row(c)) || cols.has(col(c))), notes = p < 0 && !dim ? (G.notes[c] || []).filter(q => G.at[q] < 0) : [], ob = P.objs.find(o => o.c.includes(c));
      b.className = [dim ? 'dim' : '', p >= 0 && p === sel ? 'sel' : '', p >= 0 && bad.includes(p) ? 'bad' : '', hint && hint.start && hint.start.includes(c) && p < 0 ? 'can' : ''].join(' ').trim();
      b.innerHTML = p >= 0 ? `<span class="pd-piece${fresh === p ? ' new' : ''}">${FACE[p]}</span>` : (G.x[c] ? '<span class="pd-x"></span>' : '') + (notes.length ? `<span class="pd-notes">${notes.map(q => `<i style="--c:${shade(colOf(q), -.22)}">${letterOf(P, q)}</i>`).join('')}</span>` : '');
      b.setAttribute('aria-label', `Rij ${row(c) + 1}, kolom ${col(c) + 1}, ${roomOf(P, P.rooms[c]).n}${ob ? ', ' + OBJ[ob.t].a.replace(/^een /, '') : ''}${p >= 0 ? ', ' + nameOf(P, p) : ''}${G.x[c] ? ', kruisje' : ''}`);
    }); fresh = -1;
    $('#pdTitle').textContent = titleOf()[0];
    $('#pdSub').textContent = G.daily ? `Zaak van de dag · ${SCENES[P.sc].name}` : P.no >= 0 ? `${SCENES[P.sc].name} · zaak ${P.no + 1}` : `${SCENES[P.sc].name} · ${LEVELS[P.lv].name.toLowerCase()}`;
    const ask = G.phase !== 'play'; $('#pdList').hidden = $('#pdTools').hidden = ask; $('#pdAsk').hidden = !ask;
    document.querySelectorAll('#pdTools [data-m]').forEach(b => { b.classList.toggle('on', b.dataset.m === mode); b.setAttribute('aria-pressed', b.dataset.m === mode); }); $('#pdUndo').disabled = !G.undo.length;
    if (!ask) {
      const el = $('#pdList'), top = el.scrollTop;
      el.innerHTML = [...Array(n).keys()].map(p => `<button class="pd-row${p === sel ? ' on' : ''}${G.at[p] >= 0 ? ' done' : ''}${bad.includes(p) ? ' bad' : ''}${p === n - 1 ? ' vic' : ''}" data-p="${p}" aria-pressed="${p === sel}"><span class="fc">${FACE[p]}</span><span class="tx"><b>${nameOf(P, p)}</b> ${esc(clueText(P, p))}.</span>${G.at[p] >= 0 ? '<span class="ok">✓</span>' : ''}</button>`).join('');
      el.scrollTop = top;
    } else {
      const v = nameOf(P, n - 1);
      $('#pdAsk').innerHTML = `<h4>Wie is de dader?</h4><p>Iedereen staat op de juiste plek. Wie was er alleen met ${v}?</p><div class="pd-sus">${[...Array(n - 1).keys()].map(p => `<button data-p="${p}" class="${(G.no || []).includes(p) ? 'no' : ''}">${FACE[p]}${nameOf(P, p)}</button>`).join('')}</div>`;
    }
    clockText();
  }
  const clockText = () => { $('#pdClock').textContent = fmtTime(G ? G.time : 0); };
  let toastT = 0; function toast(t, ms = 2600) { const el = $('#pdToast'); el.textContent = t; el.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), ms); }
  const shake = el => { if (!el) return; el.classList.remove('pd-shake'); void el.offsetWidth; el.classList.add('pd-shake'); };

  /* ================= klok ================= */
  let clockT = 0, last = 0;
  function tick() { const t = performance.now(), dt = (t - last) / 1000; last = t; if (current === 'pd' && live() && !document.hidden && !anyModal() && dt > 0 && dt < 5) G.time += dt; if (G) clockText(); }
  function startClock() { last = performance.now(); clearInterval(clockT); clockT = setInterval(tick, 500); }
  function stopClock() { if (clockT) tick(); clearInterval(clockT); clockT = 0; }

  /* ================= spelen ================= */
  function begin(p, daily, silent) {
    if (!p) { toast('Deze zaak kon niet worden gemaakt. Probeer een andere.'); openStart(); return; }
    clearTimeout(endT); P = p; G = newG(daily); sel = -1; mode = 'put'; clean(); buildBoard(); fit(); render(); $('#pdList').scrollTop = 0; startClock(); save();
    if (!silent) openCase();
  }
  function clean() { hint = null; bad = []; $('#pdHintBox').classList.remove('show'); $('#pdSpot').className = ''; $('#pdSpot').innerHTML = ''; $('#pdConf').innerHTML = ''; clearTimeout(toastT); $('#pdToast').classList.remove('show'); }
  function make(fn, daily) { closeModals(); toast('Het dossier wordt klaargelegd…', 4000); setTimeout(() => { if (current === 'pd') begin(fn(), daily); }, 40); }
  const startCase = (sc, no) => make(() => caseOf(CASES, sc, no));
  const startFree = lv => make(() => generate(lv, (Math.random() * 4294967296) >>> 0));
  const startDaily = () => { const d = dayStr(); make(() => generate(1 + dailySeed(d) % 2, dailySeed(d)), d); };
  function openCase() {
    const t = titleOf(), V = P.n - 1, v = castOf(P, V);
    $('#pdCaseNo').textContent = $('#pdSub').textContent; $('#pdCaseTitle').textContent = t[0];
    $('#pdCaseVic').innerHTML = `${FACE[V]}<span>Slachtoffer<b>${v.n}, ${v.j}</b>${P.n - 1} verdachten</span>`;
    $('#pdCaseText').textContent = t[1].replace(/\{V\}/g, v.n); $('#pdCaseRules').hidden = stats.solved > 0; openModal('pdCaseModal');
  }
  const snap = () => { G.undo.push(JSON.stringify([G.at, G.notes, G.x])); if (G.undo.length > 60) G.undo.shift(); };
  function change(fn) { snap(); fn(); bad = []; hideHint(); render(); save(); }
  function undo() { if (!G || G.phase !== 'play' || !G.undo.length) return; [G.at, G.notes, G.x] = JSON.parse(G.undo.pop()); bad = []; hideHint(); sfx('Note'); render(); save(); }
  function pick(p) { if (!G || G.phase !== 'play') return; sel = sel === p ? -1 : p; sfx('Pick'); render(); }
  function put(p, c) {
    if (X.block[c]) { const o = P.objs.find(o => o.c.includes(c)); refuse(c, `Hier staat ${OBJ[o.t].a}. Daar kan niemand staan.`); return false; }
    const q = G.at.findIndex((d, i) => d >= 0 && i !== p && (row(d) === row(c) || col(d) === col(c)));
    if (q >= 0) { refuse(c, `${nameOf(P, q)} staat al in deze ${row(G.at[q]) === row(c) ? 'rij' : 'kolom'}.`); shake(grid.children[G.at[q]].firstChild); return false; }
    change(() => { G.at[p] = c; delete G.x[c]; }); fresh = p; sel = -1; render(); sfx('Put'); vibrate(10); full(); return true;
  }
  function refuse(c, t) { sfx('No'); toast(t); shake(grid.children[c]); }
  function note(p, c) { if (X.block[c] || who(c) >= 0) return; change(() => { const l = G.notes[c] || []; G.notes[c] = l.includes(p) ? l.filter(q => q !== p) : [...l, p].sort((a, b) => a - b); if (!G.notes[c].length) delete G.notes[c]; }); sfx('Note'); }
  function tapCell(c, long) {
    if (!G || !P) return; const p = who(c);
    if (G.phase === 'ask') { if (p >= 0 && p < P.n - 1) accuse(p); return; } if (G.phase !== 'play') return;
    if (mode === 'x' && !long) { if (p >= 0) return; if (X.block[c]) { refuse(c, 'Hier kan toch al niemand staan.'); return; } change(() => { if (G.x[c]) delete G.x[c]; else G.x[c] = 1; }); sfx('Note'); return; }
    if (p >= 0 && !long) { if (p === sel) { change(() => { G.at[p] = -1; }); sfx('Note'); } else pick(p); return; }
    if (sel < 0) { toast('Kies eerst een persoon in de lijst.'); return; }
    if (mode === 'note' || long) { if (G.at[sel] >= 0) toast(`${nameOf(P, sel)} staat al op de plattegrond.`); else note(sel, c); return; }
    put(sel, c);
  }
  function full() {
    if (G.at.some(c => c < 0)) return; bad = wrongOnes(P, G.at, X);
    if (bad.length) { sfx('No'); render(); toast(`Nog niet alles klopt. Kijk nog eens naar ${bad.length > 3 ? 'de aanwijzingen met een rode rand' : list(bad.map(p => nameOf(P, p)))}.`, 4200); return; }
    G.phase = 'ask'; sel = -1; sfx('Full'); render(); save();
  }
  function accuse(p) {
    if (!G || G.phase !== 'ask') return;
    if (p !== killerOf(P)) { if ((G.no = G.no || []).includes(p)) return; G.no.push(p); G.miss++; sfx('No'); render(); shake($(`#pdAsk [data-p="${p}"]`)); toast(`${nameOf(P, p)} was ${roomOf(P, P.rooms[P.sol[p]]).l}, niet bij ${nameOf(P, P.n - 1)}.`); save(); return; }
    finish(p);
  }
  let endT = 0;
  function finish(k) {
    const g = G, t = Math.max(1, Math.round(G.time)), st = Math.max(1, 3 - (G.hints + G.miss > 0) - (G.hints + G.miss > 3)), lv = LEVELS[P.lv].id, prev = stats.best[lv];
    G.phase = 'done'; stopClock(); stats.solved++; stats.time += t; if (st === 3) stats.clean++; if (P.lv === 3) stats.expert++;
    if (!prev || t < prev) stats.best[lv] = t; if (P.no >= 0) { const id = P.sc + '-' + P.no, o = stats.cases[id]; stats.cases[id] = { s: Math.max(st, o ? o.s : 0), t: Math.min(t, o ? o.t : t) }; }
    if (G.daily && !stats.daily[G.daily]) { stats.daily[G.daily] = t; stats.dailyWon++; const l = Object.keys(stats.daily).sort(); while (l.length > 60) delete stats.daily[l.shift()]; }
    saveStats(); clearTimeout(saveT); store.del('pd.save'); G.res = { t, st, k, rec: !!prev && t < prev };
    const n = P.n, r = P.rooms[P.sol[n - 1]]; let d = ''; for (let c = 0; c < n * n; c++) if (P.rooms[c] !== r) d += `M${col(c) * 100} ${row(c) * 100}h100v100h-100z`;
    $('#pdSpot').innerHTML = `<svg viewBox="0 0 ${n * 100} ${n * 100}"><path d="${d}" fill="#140d24" fill-opacity=".72"/></svg>`; requestAnimationFrame(() => { $('#pdSpot').className = 'on'; });
    $('#pdAsk').innerHTML = `<h4>${nameOf(P, k)} is de dader!</h4><p>${cap1(roomOf(P, r).l)} waren alleen ${nameOf(P, k)} en ${nameOf(P, n - 1)}.</p>`;
    $('#pdToast').classList.remove('show'); sfx('Win'); vibrate(30); confetti(); endT = setTimeout(() => { if (G === g && current === 'pd') openEnd(); }, 2400);
  }
  function confetti() {
    $('#pdConf').innerHTML = Array.from({ length: 40 }, (_, i) => { const w = 7 + Math.random() * 6; return `<i style="left:${(Math.random() * 100).toFixed(1)}%;width:${w.toFixed(0)}px;height:${(w * .55).toFixed(0)}px;background:${RING[i % 8]};animation-duration:${(2 + Math.random() * 1.4).toFixed(2)}s;animation-delay:${(Math.random() * .5).toFixed(2)}s;--dx:${((Math.random() - .5) * 80).toFixed(0)}px;--r:${(360 + Math.random() * 720).toFixed(0)}deg"></i>`; }).join('');
  }
  const nextNo = sc => { for (let i = 0; i < 10; i++) if (!stats.cases[sc + '-' + i]) return i; return -1; }, doneIn = sc => [...Array(10).keys()].filter(i => stats.cases[sc + '-' + i]).length;
  function openEnd() {
    const { t, st, k, rec } = G.res, c = castOf(P, k), next = P.no >= 0 ? nextNo(P.sc) : -1;
    $('#pdEndFace').innerHTML = FACE[k]; $('#pdEndStars').innerHTML = starsHtml(st);
    $('#pdEndText').innerHTML = `<b>${c.n}, ${c.j}</b>, heeft bekend. Het motief: ${MOTIVES[P.seed % MOTIVES.length]}.`;
    $('#pdEndStats').innerHTML = [[fmtTime(t), rec ? 'Nieuw record' : 'Tijd'], [G.hints, G.hints === 1 ? 'Hint' : 'Hints'], [G.miss, 'Verkeerd beschuldigd']].map(([b, l]) => `<div><b>${b}</b><small>${l}</small></div>`).join('');
    $('#pdEndNext').textContent = P.no >= 0 ? next >= 0 ? `Zaak ${next + 1} ▶` : 'Andere locatie ▶' : 'Nieuwe zaak ▶'; openModal('pdEndModal');
  }

  /* ================= hint: wie kun je nu plaatsen, en waarom ================= */
  function useHint() {
    if (!live() || anyModal() || hint) return; clearTimeout(toastT); $('#pdToast').classList.remove('show');
    if (G.phase === 'ask') { G.hints++; toast(`Zoek ${nameOf(P, P.n - 1)} op de plattegrond. Wie staat er in dezelfde ruimte?`, 4000); save(); return; }
    const h = nextHint(P, G.at); if (!h) return; G.hints++; hint = h; sel = h.wrong ?? h.p; sfx('Hint'); render();
    const fc = p => FACE[p]; $('#pdHintBox').innerHTML = h.wrong !== undefined
      ? `<div class="pd-hh">${fc(h.wrong)}<span>${nameOf(P, h.wrong)} staat niet goed</span></div><ul><li>Hier loopt het spoor dood. Haal ${nameOf(P, h.wrong)} weg en kijk opnieuw.</li></ul><div class="pd-hb"><button data-h="no">Laat staan</button><button data-h="go" class="primary">Haal weg</button></div>`
      : `<div class="pd-hh">${fc(h.p)}<span>${nameOf(P, h.p)} kun je nu plaatsen</span></div><ul>${h.why.map(w => `<li>${esc(w)}</li>`).join('')}<li>Er blijft één vakje over.</li></ul><div class="pd-hb"><button data-h="no">Zelf zoeken</button><button data-h="go" class="primary">Zet neer</button></div>`;
    $('#pdHintBox').scrollTop = 0; $('#pdHintBox').classList.add('show'); save();
  }
  function hideHint() { hint = null; $('#pdHintBox').classList.remove('show'); }
  $('#pdHintBox').addEventListener('click', e => { const b = e.target.closest('[data-h]'); if (!b || !hint) return; const h = hint; hideHint(); if (b.dataset.h === 'no') { render(); return; } if (h.wrong !== undefined) { change(() => { G.at[h.wrong] = -1; }); sfx('Note'); } else put(h.p, h.c); });

  /* ================= bediening ================= */
  let holdT = 0, held = false, hp = null;
  grid.addEventListener('pointerdown', e => { const b = e.target.closest('[data-c]'); held = false; clearTimeout(holdT); if (!b) return; hp = [e.clientX, e.clientY]; holdT = setTimeout(() => { held = true; vibrate(12); tapCell(+b.dataset.c, true); }, 420); });
  grid.addEventListener('pointermove', e => { if (hp && Math.hypot(e.clientX - hp[0], e.clientY - hp[1]) > 12) clearTimeout(holdT); });
  for (const t of ['pointerup', 'pointercancel', 'pointerleave']) grid.addEventListener(t, () => clearTimeout(holdT));
  grid.addEventListener('contextmenu', e => e.preventDefault());
  grid.addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (held) { held = false; return; } if (b) tapCell(+b.dataset.c); });
  $('#pdList').addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (b) { hideHint(); pick(+b.dataset.p); } });
  $('#pdAsk').addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (b) accuse(+b.dataset.p); });
  $('#pdTools').addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (b) { mode = b.dataset.m; sfx('Pick'); render(); } });
  $('#pdUndo').addEventListener('click', undo); $('#pdHint').addEventListener('click', useHint); $('#pdBack').addEventListener('click', () => leave());
  $('#pdMenu').addEventListener('click', () => { if (!live()) return; hideHint(); render(); $('#pdPInfo').textContent = `${titleOf()[0]} · ${G.at.filter(c => c >= 0).length} van ${P.n} geplaatst`; renderOpts(); openModal('pdPauseModal'); });
  window.addEventListener('resize', () => { if (current === 'pd') setTimeout(fit, 60); });

  /* ================= bewaren ================= */
  let saveT = 0;
  function saveNow() { clearTimeout(saveT); if (live()) store.set('pd.save', { P, G: Object.assign({}, G, { undo: G.undo.slice(-20) }) }); }
  const save = () => { clearTimeout(saveT); saveT = setTimeout(saveNow, 250); };   // snel achter elkaar tikken is één keer schrijven
  document.addEventListener('visibilitychange', () => { if (current !== 'pd') return; if (document.hidden) { tick(); saveNow(); } else last = performance.now(); });
  function restoreSaved(sv) {
    if (!sv || !sv.P || !sv.G || verify(sv.P).length) return false;
    P = sv.P; X = ctx(P); G = Object.assign(newG(), sv.G); const N = P.n * P.n, okC = c => Number.isInteger(c) && c >= 0 && c < N && !X.block[c];
    G.at = [...Array(P.n).keys()].map(p => Array.isArray(sv.G.at) && okC(sv.G.at[p]) ? sv.G.at[p] : -1);
    G.at = G.at.map((c, p, l) => c >= 0 && l.some((d, q) => q < p && d >= 0 && (row(d) === row(c) || col(d) === col(c))) ? -1 : c);
    if (!Number.isFinite(G.time) || G.time < 0) G.time = 0; if (!Array.isArray(G.undo)) G.undo = []; for (const k of ['notes', 'x']) if (!G[k] || typeof G[k] !== 'object') G[k] = {};
    G.phase = G.at.every(c => c >= 0) && !wrongOnes(P, G.at, X).length ? 'ask' : 'play'; sel = -1; mode = 'put'; clean(); buildBoard(); return true;
  }

  /* ================= startvenster ================= */
  const ICON = ['piano', 'tent', 'dino', 'stuurwiel', 'tractor', 'sneeuwpop', 'camera', 'harnas'];
  const optHtml = () => [['sound', 'Geluidseffecten'], ['music', 'Achtergrondmuziek'], ['dim', 'Bezette rijen en kolommen verdonkeren']].map(([k, l]) => `<div class="opt"><div class="opt-label">${l}</div><div class="seg">${[[true, 'Aan'], [false, 'Uit']].map(([v, t]) => `<button data-k="${k}" data-v="${v}" class="${(opt[k] !== false) === v ? 'on' : ''}">${t}</button>`).join('')}</div></div>`).join('');
  const renderOpts = () => { $('#pdOpts').innerHTML = $('#pdPOpts').innerHTML = optHtml(); };
  function renderStart() {
    const img = $('#pdHeroImg'); if (!img.src && typeof GameIcons !== 'undefined') img.src = GameIcons.url('pd');
    const lv = live(); $('#pdCont').hidden = !lv; if (lv) $('#pdCont').innerHTML = `<span class="ic">🕵️</span><span class="tx"><b>Verder met de zaak</b><small>${esc(titleOf()[0])} · ${G.at.filter(c => c >= 0).length}/${P.n} geplaatst · ${fmtTime(G.time)}</small></span><em>Verder ▶</em>`;
    const d = dayStr(), done = stats.daily[d]; $('#pdDaily').innerHTML = `<span class="ic">📅</span><span class="tx"><b>Zaak van de dag</b><small>${esc(new Date().toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long' }))}</small></span><em>${done ? '✓ ' + fmtTime(done) : 'Speel ▶'}</em>`;
    $('#pdDaily').classList.toggle('done', !!done);
    $('#pdScenes').innerHTML = SCENES.map((s, i) => `<button data-sc="${i}" class="${i === opt.sc ? 'on' : ''}"><span class="ic" style="background:${s.c[0]}"><svg viewBox="0 0 ${(OBJ[ICON[i]].w || 1) * 100} 100"><g ${STR}>${ART[ICON[i]]}</g></svg></span><span class="tx">${s.name}<small>${doneIn(i)} van 10</small></span></button>`).join('');
    const nx = nextNo(opt.sc), n = doneIn(opt.sc); $('#pdCasesLbl').textContent = 'Zaken: ' + SCENES[opt.sc].name;
    $('#pdCases').innerHTML = SCENES[opt.sc].cases.map((c, i) => { const r = stats.cases[opt.sc + '-' + i], open = r || i < n + 3; return `<button data-no="${i}" class="${open ? i === nx ? 'next' : '' : 'lock'}" aria-label="Zaak ${i + 1}: ${esc(c[0])}, ${LEVELS[CASE_LV[i]].name}${open ? '' : ', op slot'}">${open ? `${i + 1}<small>${r ? starsHtml(r.s) : ''}</small>` : `<span class="lk">${i + 1}</span>`}</button>`; }).join('');
    $('#pdFree').innerHTML = LEVELS.map((L, i) => `<button data-lv="${i}"><b>${L.name}</b><small>${L.desc}</small><em>${stats.best[L.id] ? '🏆 ' + fmtTime(stats.best[L.id]) : '&nbsp;'}</em></button>`).join('');
    renderOpts(); $('#pdStats').innerHTML = [['Opgelost', stats.solved], ['Zonder hulp', stats.clean], ['Dagzaken', stats.dailyWon]].map(([l, v]) => `<div class="stat"><b>${v}</b><small>${l}</small></div>`).join('');
    $('#pdGo').textContent = `Zaak ${(nx < 0 ? 0 : nx) + 1} ▶`;
  }
  document.querySelectorAll('.pd-rules').forEach(u => { u.innerHTML = (u.id === 'pdCaseRules' ? RULES : RULES.concat(MORE)).map(t => `<li>${t}</li>`).join(''); });
  function openStart() { hideHint(); renderStart(); openModal('pdStartModal'); }
  async function sure(fn) { if (started() && !(await askConfirm('Nieuwe zaak?', 'Je stopt met de zaak waar je nu aan werkt.', 'Nieuwe zaak'))) { openStart(); return; } fn(); }
  const onOpt = e => { const b = e.target.closest('[data-k]'); if (!b) return; opt[b.dataset.k] = b.dataset.v === 'true'; saveOpt(); renderOpts(); if (P && G) render(); Sfx.refresh && Sfx.refresh(); };
  $('#pdOpts').addEventListener('click', onOpt); $('#pdPOpts').addEventListener('click', onOpt);
  $('#pdScenes').addEventListener('click', e => { const b = e.target.closest('[data-sc]'); if (b) { opt.sc = +b.dataset.sc; saveOpt(); renderStart(); } });
  $('#pdCases').addEventListener('click', e => { const b = e.target.closest('[data-no]'); if (!b) return; if (b.classList.contains('lock')) { shake(b); return; } sure(() => startCase(opt.sc, +b.dataset.no)); });
  $('#pdFree').addEventListener('click', e => { const b = e.target.closest('[data-lv]'); if (b) sure(() => startFree(+b.dataset.lv)); });
  $('#pdDaily').addEventListener('click', () => { if (live() && G.daily === dayStr()) { closeModals(); last = performance.now(); return; } sure(startDaily); });
  $('#pdGo').addEventListener('click', () => sure(() => startCase(opt.sc, Math.max(0, nextNo(opt.sc)))));
  $('#pdCont').addEventListener('click', () => { closeModals(); last = performance.now(); });
  $('#pdStartBack').addEventListener('click', () => leave());
  $('#pdCaseGo').addEventListener('click', () => { closeModals(); last = performance.now(); if (!stats.solved) toast('Kies een persoon in de lijst en tik op een vakje.', 4000); }); $('#pdCaseBack').addEventListener('click', () => { closeModals(); openStart(); });
  $('#pdPResume').addEventListener('click', () => { closeModals(); last = performance.now(); }); $('#pdPQuit').addEventListener('click', () => leave()); $('#pdPCases').addEventListener('click', () => { closeModals(); openStart(); });
  $('#pdPRestart').addEventListener('click', async () => { closeModals(); if (started() && !(await askConfirm('Opnieuw beginnen?', 'Alle personen en aantekeningen gaan van de plattegrond.', 'Opnieuw'))) return; begin(P, G.daily, true); });
  $('#pdEndMenu').addEventListener('click', () => { closeModals(); openStart(); });
  $('#pdEndNext').addEventListener('click', () => { if (P.no < 0) { startFree(P.lv); return; } const x = nextNo(P.sc); if (x >= 0) startCase(P.sc, x); else { closeModals(); openStart(); } });

  function enter() {
    show('pd'); if (!live()) { P = G = null; const sv = store.get('pd.save', null); if (sv) { let ok = false; try { ok = restoreSaved(sv); } catch (e) { /* onleesbaar */ } if (!ok) { P = G = null; store.del('pd.save'); } } }
    if (live()) { fit(); render(); startClock(); requestAnimationFrame(fit); }
    else { P = caseOf(CASES, opt.sc, Math.max(0, nextNo(opt.sc))); G = newG(); G.phase = 'play'; clean(); sel = -1; buildBoard(); fit(); render(); G.phase = 'done'; openStart(); }
  }
  function leave() {
    if (hint) { hideHint(); render(); return; }
    stopClock(); saveNow(); clearTimeout(endT); closeModals(); clean(); if (!live()) P = G = null; show('menu'); refreshMenu();
  }

  /* ================= voor de tests ================= */
  window.__pd = {
    get P() { return P; }, get G() { return G; }, get sel() { return sel; }, get hint() { return hint; }, stats: () => stats, LEVELS, CASES, SCENES, generate, verify, killerOf, wrongOnes, caseOf, cur: () => current, clockOn: () => !!clockT,
    begin: (lv, seed) => { closeModals(); begin(generate(lv, seed), null, true); }, startCase, tapCell, pick, undo, useHint, accuse, enter, leave, setMode: m => { mode = m; render(); },
    check() {                                                       // het beeld moet precies bij de stand passen
      const o = []; if (!P || !G) return o; if (grid.children.length !== P.n * P.n) o.push('vakjes'); if (!Number.isFinite(G.time)) o.push('tijd');
      [...grid.children].forEach((b, c) => { if (!!b.querySelector('.pd-piece') !== (who(c) >= 0)) o.push('stuk ' + c); if (who(c) < 0 && !!b.querySelector('.pd-x') !== !!G.x[c]) o.push('kruis ' + c); });
      G.at.forEach((c, p) => { if (c >= 0 && X.block[c]) o.push('op voorwerp ' + p); }); if (G.phase === 'play' && document.querySelectorAll('#pdList .done').length !== G.at.filter(c => c >= 0).length) o.push('lijst'); return o;
    },
  };
  return { enter, leave, hasSave: () => !!store.get('pd.save', null) };
})();
$('#tilePd').addEventListener('click', () => PlaatsDelict.enter());
