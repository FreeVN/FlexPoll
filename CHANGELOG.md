# Changelog

Alle noemenswaardige wijzigingen aan FlexPoll staan hier. Het formaat volgt
[Keep a Changelog](https://keepachangelog.com/nl/1.1.0/) en de versie nummering
volgt [Semantic Versioning](https://semver.org/lang/nl/): `MAJOR.MINOR.PATCH`.

- **MAJOR** — een wijziging die bestaande configuraties of de API breekt.
- **MINOR** — nieuwe functionaliteit, achterwaarts compatibel.
- **PATCH** — foutoplossingen en kleine verbeteringen.

De versie staat in [`VERSION`](VERSION); die ene regel is de bron van waarheid
voor de UI, `python3 app.py --version` en de git-tag.

## [Unreleased]

## [1.9.0] — 2026-12-14

### Added

- **Carrier AquaSnap 61AQ (PIC6) als tegel, zowel op Modbus RTU als op Modbus
  TCP/IP.** Dezelfde reader en hetzelfde registerbeeld voor beide transporten;
  in de kaart kies je per toestel `RS-485` of `TCP/IP`. Bron: leverancierstabel
  `ECG-SR-050` (419 punten) en de PIC6-handleiding `ECG-UG-19-004` (op vraag van
  Free van Nieuwenhove). De tegel leest status, temperaturen, pompen/druk,
  vermogen, bedrijfsuren en de twee actuele alarmcodes, en schrijft aan/uit,
  bezet, koel/verwarm-keuze, setpuntkeuze, vraagbeperking, regelpunt en de
  setpunten csp1/hsp1 — met de min/max uit de leverancierstabel als harde grens
  (server-side, dus ook via de API). De noodstop blijft lees-only.
- **Eenheden volgen het toestel.** Metric (°C) en imperial (°F) worden niet stil
  omgerekend: het label komt van de gemeten watertemperatuur en de
  schrijfcontrole schaalt de grenzen mee. `Woordvolgorde BA` dekt de
  `swap_b`-instelling van de PIC6 (TCP default little endian).
- **Dual-transport-tegels.** Een moduletype kan nu `transports: ["rtu","tcp"]`
  declareren; de kaart toont dan een buskeuze en de tegel verschijnt op beide
  tabs.
- **⚠-badge "ongetest"** op de Carrier-tegel en een waarschuwingsblok op de
  documentatiepagina: de kaart is in de simulator geverifieerd, niet op een
  draaiende chiller.
- Documentatiepagina `docs/carrier-61aq.md` (registerbron, schrijfbereiken,
  eenheid, woordvolgorde, inbedrijfname van de PIC6).


## [1.8.3] — 2026-11-25

### Fixed

- **BACnet-punten lezen ging met één verzoek per eigenschap.** Voor 330 punten
  waren dat ~1000 UDP-verzoeken (naam, present-value en unit apart), waardoor de
  leesronde tientallen seconden duurde en bij 10% pakketverlies slechts 13 van de
  330 punten binnen het budget overbleven. Nu gaat naam, present-value en unit
  (en voor de EDE-export ook description) in blokken van 32 objecten via
  **ReadPropertyMultiple** (service 0x0E): 331 objecten in 11 verzoeken, gemeten
  ruim onder de 5 s op loopback met ruim 90% minder UDP-verkeer. Weigert een
  toestel RPM met een error-, reject- of abort-PDU, dan valt de client stil terug
  op losse leesacties — dezelfde 331 rijen, alleen langzamer. Een error-result
  voor één eigenschap maakt alleen dát punt `ok=false` met de fouttekst; er wordt
  niet opnieuw geprobeerd. Een volledig weggevallen antwoord wordt één keer
  herkanst, een te groot antwoord halveert het blok. De tijdsbudgetten zijn
  begrensd en nooit onbeperkt (punten standaard 120 s, EDE 300 s; 0, negatief of
  onparseerbaar valt daarop terug), een verstrijkend budget levert deelpunten met
  `partial`/`warning` of een JSON-fout in plaats van een half zip-bestand. De
  object-list wordt 60 s per (ip, device) gecachet, zodat pagina 2 niet opnieuw
  331 indexen leest.

- **BACnet-toestellen met meer dan 300 punten gaven er maar 80, en de
  EDE-export had soms kuren.** Drie oorzaken. Ten eerste stond er een harde
  limiet van 80 in `bn_points` en in de HTTP-handler (en 400/200 in de
  EDE-export): de puntenlijst stopte na 80 rijen — gemeten 80 punten in 11,8 s —
  terwijl het toestel er 331 had, en de EDE-export was 34 s bezig voor 330
  punten. Ten tweede werd de object-list bij de eerste leesfout stil afgekapt:
  de teller zei 331, de lijst leverde 330, zonder enige melding. Ten derde kostte
  elk verloren UDP-antwoord een punt, want er werd per leesactie niet herkanst.
  Nu is er geen plafond meer (`limit` 0 of weggelaten betekent alles, `limit` > 0
  pagineert met `offset`), wordt een timeout per leesactie herkanst — nooit een
  error/reject/abort, dat blijft de beslissing van het toestel — en meldt de
  respons expliciet `complete`, `warning` en `partial` in plaats van een korte
  lijst als volledig voor te stellen. De EDE-export bouwt pas een pakket na een
  volledige pakketbouw en geeft bij een fout JSON in plaats van een half
  zip-bestand. De UI laadt de punten in pagina's van 100 met **meer laden** en
  een teller op het totaal van het toestel.

## [1.8.2] — 2026-11-24

### Fixed

- **BACnet-timeouts zijn nu een eigen foutsoort.** `BacnetTimeout` onderscheidt
  "geen antwoord" van een echte fout: de Who-Is-lus wacht opnieuw bij een
  timeout, maar stopt meteen bij bijvoorbeeld een gesloten socket in plaats van
  strak door te lussen tot het venster om is. De verrijking (naam/model) leest
  van dezelfde poort als de Who-Is, zodat een test op een afwijkende poort geen
  echte toestellen meer raakt.

- **BACnet/IP-scan vond op een netwerk met twee toestellen maar één toestel per
  scan, en wisselde van scan tot scan.** Drie oorzaken: de Who-Is ging per scan
  één keer de deur uit, dus één verloren I-Am kostte dat toestel de hele ronde;
  de resultaten werden gededupliceerd op device-instance alleen, waardoor twee
  toestellen met hetzelfde nummer tot één kaart samenvielen; en I-Am's met een
  DNET-header (het pad via een router of BBMD) werden in `_recv` weggegooid.
  Nu wordt de Who-Is binnen hetzelfde timeout-venster herhaald, dedupliceert de
  client op `(ip, device)` en worden de NPDU-koppen correct ontleed (0x20 =
  DNET aanwezig, 0x80 = netwerklaag-bericht negeren). De scantijd blijft gelijk.
  (Melding van de werf, op vraag van Free.)

## [1.8.1] — 2026-11-18

### Fixed

- **`POST /api/config` wiste blokken die de client niet meestuurde.** Een payload
  met enkel `modules` zette het `bus`-blok op zijn defaults (lege `port` →
  "geen seriële poort gekozen") en enkel `bus` wiste de modulelijst. Nu worden
  `bus`, `modules`, `mstp` en `bacnet` uit de lopende config overgenomen als ze
  ontbreken; expliciet leegmaken blijft mogelijk met bv. `"modules": []`.

## [1.8.0] — 2026-11-18

### Added

- **Metz MR-SI4-tegel (Modbus RTU).** S0-tellermodule met 4 pulsingangen, op
  adres 12 van de testbank gevonden via de framing-sweep. Toont per ingang de
  status (open/gesloten), de ruwe pulsteller IZ, de berekende tellerstand BZ met
  het aantal decimalen uit register ZS, de beginstand AZ, pulsen per eenheid IE,
  de transformatiefactoren WI/WU en het formuletype WP; de toetsstatus en de
  eenvoudige teller EZ staan eronder. Je kan AZ, IE en EZ schrijven en de toets
  vrijgeven/blokkeren. Registerbeeld uit de Metz *Software description Modbus RTU
  V2.4*.
- **Scan over alle framings.** Naast *Scan adressen* staat nu een vinkje **alle
  framings**: de tool probeert elke baudrate/pariteit/stopbits tot een deelnemer
  antwoordt, want je weet bij een onbekend toestel noch het adres noch de
  framing. Elke treffer toont de framing waarin hij antwoordde, en `+ toevoegen`
  biedt aan de businstelling over te nemen. De oorspronkelijke framing wordt na
  de scan teruggezet en **niet** opgeslagen — een scan mag de configuratie niet
  veranderen. (Aanleiding: dezelfde MR-SI4 antwoordde alleen op 19200 8E1 terwijl
  de bus op 9600 8N1 stond.)

## [1.7.0] — 2026-11-18

### Added

- **Gruner VAV-tegel (Modbus RTU).** Nieuwe moduletegel voor de Gruner 327 VAV /
  GUAC-DM3 volumeregelaars: debiet (reg 7, in de eenheid van reg 201), klepstand,
  relatieve flow, override (9 standen, inclusief snel open/snel dicht/stop),
  bus-failstand, Vmin/Vmax absoluut (reg 120/121) en het commando-register
  (adaption/reference drive). Het setpunt (reg 0) wordt zoals bij de Belimo tussen
  Vmin en Vmax geschaald en is read-only zolang de setpuntbron analoog staat.
  Registerbeeld uit de Gruner/Grada Modbus-handleiding; 19200 8E1.
- **Discovery van onbekende Modbus RTU-deelnemers.** De adresscan vergelijkt niet
  langer alleen met de gekende tegels: elk adres dat antwoordt (data óf een
  exception) maar op geen enkel bekend registerblok past, verschijnt nu als
  *Onbekende Modbus-deelnemer* met een `+ toevoegen`-knop naar een algemene tegel.
  Eerst wordt FC 0x2B / MEI 0x0E (Read Device Identification) gevraagd — vendor,
  product, revisie, model — met FC 0x11 (Report Server ID) als terugval. Die
  device-id heeft voorrang boven de register-vingerafdruk, zodat een toestel dat
  zichzelf bij naam noemt nooit geraden hoeft te worden. Op vraag van Bernard
  (klant), die een niet-geconfigureerde deelnemer op de bus wilde kunnen vinden.
- Clivet WiSAN wordt nu ook door de scan herkend (modus + Tws + DHW + statusblok).

### Changed

- De scan-vingerafdruk voor de Belimo VAV en de Gruner VAV is gescheiden: reg 130
  (eigen adres) plus reg 201 (eenheid) en het ontbreken van een Vnom-register
  identificeren de Gruner, zodat een sparse registerbeeld niet als Grundfos-pomp
  wordt gelezen.

## [1.6.0] — 2026-11-07

### Added

- **Toestel toevoegen op IP (BACnet/IP).** Discovery was broadcast-only, dus een
  toestel achter een router was onbereikbaar — terwijl lezen zelf unicast is. Je
  kan nu een IP ingeven; laat je het device-id leeg, dan stuurt FlexPoll een
  unicast Who-Is naar dat adres. De lijst wordt bewaard in `config.json` en
  overleeft een scan. *Gevraagd door St Bernardus.*
- **Foreign Device-registratie bij een BBMD.** Wie ook wil **scannen** over een
  router, meldt zich aan bij de BBMD van dat subnet (BVLC
  `Register-Foreign-Device`, TTL met automatische keepalive op TTL/2 en
  herregistratie na een herstart). Forwarded-NPDU's worden correct ontleed en het
  originele toesteladres wordt als bron gebruikt. Een onbereikbare BBMD laat de
  registratie vervallen met een waarschuwing; lezen en toevoegen-op-IP blijven
  werken. FlexPoll blijft zelf **geen** BBMD. *Gevraagd door St Bernardus.*

### Fixed

- **Register-Foreign-Device had het verkeerde packetformaat.** Het is een
  BVLC-functie: `81 05 00 06 <TTL>` (zes bytes). De eerste versie stuurde
  `81 0A 00 06 05 <TTL>` — original-unicast met 0x05 in de payload; een echte
  BBMD negeert dat en je ziet alleen een timeout. Gevonden tegen bacpypes3,
  niet tegen onze eigen simulator.
- **De Who-Is ging na de registratie niet naar de BBMD.** Een lokale broadcast
  bereikt hem nooit; de client stuurt hem nu als Forwarded-NPDU (`0x04`) naar
  de BBMD, met het eigen B/IP-adres in de kop.
- **Verrijking at het ontvangstvenster op.** Naam/model lezen (0,8 s per
  toestel) gebeurde binnen de scan-lus, waardoor het tweede antwoord — bij een
  BBMD steevast het echte toestel na de BBMD — buiten de deadline viel. Nu
  worden eerst alle I-Am's verzameld en daarna verrijkt.
- **NUL-voorloop in device-namen** wordt ook bij handmatig toevoegen gestript.

### Tests

- `tests/bacnet_routing_test.py`: Forwarded-NPDU-offset, Foreign
  Device-registratie (ok/deny), keepalive, Who-Is-via-BBMD en de
  unicast-probe, tegen een gesimuleerde BBMD op loopback (draait mee in
  `make check`).
- `tests/bbmd-lab/`: handmatige Docker-lab met een **echte** BBMD (bacpypes3
  `BIPBBMD`) en een **echt** toestel achter een router — twee bruggen, geen
  NAT. Bewijst: zonder BBMD geen scan, met BBMD device 2001 + 3001, en
  unicast-lezen werkt altijd. Zie de README daar.

## [1.5.2] — 2026-11-01

### Fixed

- **Zelfde uitleg op de Modbus RTU-tab.** De poortkeuze in de busbar toonde
  eveneens een lege dropdown zonder reden. Nu staat er "geen adapter gevonden"
  met de hint om de stick in te pluggen, plus een ↻-knop.
- **↻ negeert de poortencache.** `/api/ports?force=1` scant opnieuw in plaats van
  tot 15 s een verouderde (lege) lijst terug te geven.

## [1.5.1] — 2026-11-01

### Fixed

- **MS/TP-poortlijst zegt nu waarom ze leeg is.** Zonder aangesloten
  USB-RS485-adapter stond er een lege dropdown, wat op een kapotte UI lijkt. Nu
  staat er "geen adapter gevonden" met de hint om de stick in te pluggen, plus een
  ↻-knop om de poorten opnieuw te zoeken zonder de pagina te herladen.

## [1.5.0] — 2026-11-01

### Added

- **BACnet MS/TP (master).** Nieuwe tab voor BACnet over RS-485: eigen framing
  (preamble, header-CRC-8, data-CRC-16/X.25), token-cyclus, Poll-For-Master,
  Who-Is/I-Am, object-list en Present_Value lezen/schrijven. Getest tegen een
  gesimuleerde peer (`make mstp-test`, via een pty) en met de frame-voorbeelden
  uit de standaard — **niet** tegen een echt toestel; dat staat ook zo in de UI.
  Verbinden zet de Modbus-polling op pauze en geeft de poort vrij, want één
  poort kan maar één protocol tegelijk dragen.

## [1.4.0] — 2026-11-01

### Added

- **Handleiding voor eindgebruikers** in `docs/`, gebouwd met MkDocs Material en
  gepubliceerd op <https://freevn.github.io/FlexPoll/>: installeren, eerste
  meting op de simulator, Modbus RTU, Modbus TCP, BACnet/IP en
  probleemoplossing. Schermafbeeldingen komen uit de simulator en krijgen
  genummerde aanduidingen via `docs/shots/annotate.py` (één `SPECS`-tabel met
  coördinaten, dus bij een UI-wijziging verschuif je alleen het cijfer).
  Publicatie loopt via `.github/workflows/docs.yml` bij elke wijziging aan
  `docs/`; `mkdocs build --strict` faalt op een kapotte verwijzing.

### Added

- **Polling zelf sturen.** Interval instelbaar van **1 tot 60 s** (was 2–60) met
  een invoerveld naast de metingsteller, plus **play / pauze / stop**. Pauzeren
  laat de poort open, stoppen geeft ze vrij zodat een andere tool de adapter kan
  gebruiken. De modus wordt bewaard in `config.json` (`bus.mode`).
- **Footer met wegwijzers.** Links naar de handleiding en de repo, en een knop
  **Controleer updates** die `/api/update` bevraagt: laatste GitHub-release
  (5 s time-out, 1 uur cache), met `newer`-vlag. Offline geeft dat een nette
  melding in plaats van een fout.

## [1.3.0] — 2026-10-31

### Added

- **Windows onefile-exe als extra download.** `flexpoll-onefile.spec` +
  `make dist-onefile` bouwen dezelfde app als één bestand van ±9 MB; de
  release-workflow levert het als `FlexPoll-vX.Y.Z-windows-x64-onefile.exe`
  naast de zip. Sneller even neergezet, maar trager starten (uitpakken naar
  `%TEMP%`) en meer antivirusruis — de zip blijft de aanbevolen weg.

## [1.2.1] — 2026-10-31

### Changed

- **CI moderniseert.** Alle actions naar hun Node 24-versies (checkout v7, setup-python v7, upload-artifact v7, download-artifact v8, Docker-actions v4/v6/v7), zodat de deprecation-waarschuwingen weg zijn. De Linux-builds zijn **vastgepind op Ubuntu 22.04** in plaats van `ubuntu-latest`: die schuift naar Ubuntu 26 en dan eist de binary een glibc die te nieuw is voor Debian 12 en Raspberry Pi OS. Gemeten vloer van de binaries: **glibc 2.35**.

### Changed

- **README opent nu met een bèta-waarschuwing** en een Engelse samenvatting, zodat
  een internationale bezoeker in drie regels ziet wat het is (en dat het nog niet
  af is). GitHub-onderwerpen (topics) en de repo-omschrijving staan op de termen
  waarop mensen zoeken: modbus, modbus-rtu, bacnet, bacnet-ip, rs485, fieldbus,
  hvac, building-automation, diagnostic-tool.

### Fixed

- **BACnet/IP op Windows (en macOS) vond geen interfaces.** `local_broadcasts()`
  schraapte enkel de Linux-uitvoer van `ip -4 -o addr show`; die bestaat niet op
  Windows, dus de lijst bleef leeg en de UI zei *"geen IPv4-interface gevonden"*
  terwijl de netwerkkaart er gewoon was. Gevolg: Who-Is ging alleen naar
  255.255.255.255 en vond niets. Nu meerdere bronnen: `psutil` als het er is,
  Windows via `GetIpAddrTable` (IPHLPAPI, ctypes, geen extra dependency), Linux
  via `ip`, en macOS/BSD via `ifconfig`. Loopback, link-local (169.254/16) en
  /31-/32-maskers worden overgeslagen. `/api/bacnet/subnets` meldt nu ook welke
  bron gebruikt is.

## [1.2.0] — 2026-10-31

### Added

- **Linux arm64-build.** De release-matrix bouwt nu ook `linux-arm64` op
  `ubuntu-24.04-arm` (gratis op publieke repo's). Pi's en ARM-servers hoeven dus
  geen Python meer te hebben.
- **`scripts/install.sh` installeert standaard de binary.** Zonder argumenten
  downloadt het de release-tarball voor de eigen architectuur (`x64`/`arm64`),
  pakt uit in `/opt/flexpoll` en schrijft de systemd-unit met
  `FLEXPOLL_DATA=/opt/flexpoll/data`. `--source` doet het oude pad (git clone +
  venv), `--update` volgt het kanaal dat er al staat, `FLEXPOLL_VERSION` pint een
  versie.
- **Handmatige build-run zonder release.** `workflow_dispatch` op de
  release-workflow bouwt en test alle artifacts, maar slaat de release-job over
  (`if: github.event_name == 'push'`) — zo test je de matrix zonder een tag te
  zetten.

### Fixed

- **`install.sh` wees naar de verkeerde repo** (`fvannieuwenhove/flexpoll`), dus
  de broninstallatie klapte er meteen uit. Nu `FreeVN/FlexPoll`, en de clone is
  `--depth 1`.

## [1.1.2] — 2026-10-31

## [1.1.1] — 2026-10-31

## [1.1.0] — 2026-10-31

### Added

- **Distributiekanalen.** Naast de broninstallatie nu ook:
  - `scripts/install.sh` — Linux in één commando (klonen, venv, systemd-unit,
    `--update`, `--uninstall`);
  - `Dockerfile` + `docker-compose.yml` (image op GHCR bij elke tag);
  - zelfstandige builds via PyInstaller (`flexpoll.spec`): Windows `.exe`, Linux
    en macOS, gebouwd door `.github/workflows/release.yml` en aan de release
    gehangen;
  - `make dist` en `make docker` voor lokaal gebruik.
- **Configuratiepad buiten de installatiemap** bij een ingepakte build: `data/`
  gaat naar `%APPDATA%\FlexPoll`, `~/Library/Application Support/FlexPoll` of
  `~/.local/share/FlexPoll`. Te overschrijven met `FLEXPOLL_DATA`. Een
  broninstallatie blijft `data/` naast de code gebruiken — bestaande opstellingen
  merken niets.
- **Ingepakte builds openen de browser zelf**; `--no-browser` zet dat uit.
- De opstartregel toont nu de versie én het pad van de configuratie.

### Changed

- **Docker-bestanden naar `docker/`.** `Dockerfile` en `docker-compose.yml`
  staan niet meer in de root, zodat de repo bovenaan leesbaar blijft. De
  build-context blijft de repo-root (`.dockerignore` hoort daar en blijft daar):
  `docker build -f docker/Dockerfile .` of
  `docker compose -f docker/docker-compose.yml up -d`.

### Fixed

- **Geen hostnaam meer in de HTML-bron.** De `#hostinfo`-placeholder stond hard
  op de naam van de ontwikkel-Pi; die wordt bij de eerste render toch
  overschreven, maar in een publieke repo hoort geen enkele hostnaam te staan.
- **Poortlijst op Windows.** `list_ports()` keek enkel in `/dev/serial/by-id`
  en `/dev/ttyUSB*`; op Windows bestaat dat pad niet, waardoor de keuzelijst
  altijd leeg was en een ingepakte `.exe` zonder poort startte. Niet-Linux
  gebruikt nu `serial.tools.list_ports` (COM-poort + driverbeschrijving), Linux
  houdt zijn by-id-links en valt alleen bij een lege lijst terug op pyserial
  (zonder de `ttyS0..31`-ruis).
- **FTDI-voorkeur** werd gemist wanneer de fabrikant enkel in de hwid stond
  (Windows: "USB Serial Port" + VID 0403). De voorkeurskeuze kijkt nu naar pad,
  label én hwid.

## [1.0.0] — 2026-10-28

Eerste publieke release. FlexPoll is geschreven op de werf en heeft daar op echte
hardware gedraaid: Siemens EM1.8x-modules, een Belimo VAV-Compact, een Grundfos
CIM 200 en twee BACnet/IP-toestellen.

### Added

- **Modbus RTU (RS-485)** — grafische lijn met sleepbare modules, scan met
  confidence-score, framing-zoektocht (baud/pariteit/stopbits), busverkeer-tracer
  en een algemene deelnemer waarin je zelf registers definieert (FC 1–4, u16/s16/
  u32/s32/float32/bit, woord- en bytevolgorde, schaling, offset, lezen/schrijven).
- **Moduleprofielen** — Siemens EM1.8U/EM1.8R, Belimo VAV/EV/EPIV, Grundfos
  CIM 200, Wilo, LG, Carrier, Clivet (master/slave) en Daikin.
- **Belimo VAV-Compact** — Vmin/Vmax instellen in m³/h (de tool rekent met qnom
  terug naar de 0,01 %-registers), setpunt met vertaling naar de band
  Vmin…Vmax, override-bediening inclusief `Mid (Vmid)`, regelmodus en
  bus-failstand.
- **Modbus TCP/IP** — dezelfde tegel per toestel, met IP + poort + unit-id in
  plaats van een gedeelde lijn.
- **BACnet/IP** — Who-Is met automatisch afgeleid broadcastadres, objecten lezen
  en schrijven (analoog, binair, multi-state), en **EDE-export volgens
  B.I.G.-EU layout 2.3**: vier CSV's in één zip, puntkomma, CRLF, UTF-8 BOM.
- **Simulator** (`--simulate` / `MODBUS_SIM=1`) plus twee testslaves voor Modbus
  TCP en BACnet/IP, zodat de tool zonder hardware te testen is.
- **Self-contained** — Python-stdlib + `pyserial`, geen framework, geen
  build-stap, geen cloud. Eén proces met een browser als front-end.

### Fixed

- **BACnet-fouten werden platgeslagen** tot "toestel weigert het verzoek". De
  client decodeert nu error-class en error-code uit de error/reject/abort-PDU en
  toont ze met een hint; er wordt niet opnieuw geprobeerd op een error-PDU, enkel
  op een timeout.
- **Confirmed-Request-header** stond verkeerd (invoke-id en max-APDU omgedraaid),
  waardoor een toestel dat niet kan segmenteren elk groot antwoord weigerde met
  `communication / 54`. Kleine leesacties werkten wel — vandaar dat het op een
  toestelprobleem leek.
- **Object-list** wordt in één leesactie opgehaald in plaats van per index.
- **Niet elk BACnet-object heeft een present-value**; die worden niet langer als
  fout getoond.
- **Tabwissel lekte RS-485-informatie**: scanresultaten en de busbar bleven
  zichtbaar op de TCP- en BACnet-tab.
- **Status liegt niet meer**: een module is pas online als minstens één leesactie
  echt slaagde, en geconfigureerde punten blijven zichtbaar als het toestel
  offline is.

### Changed

- **Licentie** van Apache-2.0 naar **AGPL-3.0-only** (28-10-2026). FlexPoll wordt
  over het netwerk geserveerd, dus §13 is van toepassing.
- **Branding**: geen Gezel-logo of -naam meer in de interface, `NOTICE`,
  SPDX-headers en systemd-omschrijving. © 2026 Free van Nieuwenhove.
- **Versienummer** zichtbaar in de footer en via `--version`.
