# Carrier AquaSnap 61AQ (PIC6)

De tegel leest een Carrier AquaSnap 61AQ (040–140) met een PIC6-controller uit,
via **Modbus RTU of Modbus TCP** — hetzelfde registerbeeld voor beide.

!!! warning "Nog niet op een echt toestel getest"
    De tegel is gebouwd op de leverancierstabel `ECG-SR-050`
    (`AQUASNAP_61AQ_040-140 … Modbus_eng.xlsx`) en op de PIC6-handleiding
    `ECG-UG-19-004`. Alle waarden hieronder zijn in de simulator geverifieerd,
    niet op een draaiende chiller. Controleer bij de eerste ingebruikname of de
    waarden kloppen vóór je iets schrijft.

## Toestel toevoegen

1. Kies de tab **Modbus RTU** of **Modbus TCP/IP**.
2. Voeg de tegel **Carrier AquaSnap 61AQ** toe.
3. Zet in de kaart **Bus** op `RS-485` of `TCP/IP`; bij TCP vul je IP en unit in.
4. Vul het adres: dat is de **Server UID** uit het toestel (PIC6: 1–247, default 1).

Op de PIC6 moet de server aanstaan: `MODBUSRS → RTU Server Enable = Yes`, of
`MODBUSIP → TCP/IP Server Enable = Yes`. Na het wijzigen van die tabel herstart
de controller.

## Wat de tegel leest

| Groep | Punten |
|---|---|
| Status | unit-status, bedieningstype, koel/verwarm-keuze, setpuntkeuze, run-relais, capaciteit |
| Temperaturen | ingang water, vertrek water, buiten, gemeenschappelijk water, regelpunt, actief setpunt, DHW-vat |
| Pompen & druk | pomp 1/2, waterdruk in en uit |
| Vermogen | actueel vermogen (kW), minuten tot start, bedrijfsuren |
| Alarmen | actuele alarmcode 1 en 2 (IR 1100/1102) |

De 100 alarmbits uit de leverancierstabel zitten bewust niet als losse punten in
de tegel: de twee actuele alarmcodes geven hetzelfde signaal in twee registers.

## Schrijven

Er wordt **niets** gevraagd ter bevestiging (yolo), maar de grenzen uit de
leverancierstabel zijn hard: de server weigert elke waarde erbuiten, ook via de
API.

| Veld | Register | Bereik |
|---|---|---|
| Aan/uit | HR 3022 | 0 / 1 |
| Bezet | HR 3114 | 0 / 1 |
| Koel/verwarm-keuze | HR 3044 | 0–3 (codes, zie PIC6-tabel) |
| Setpuntkeuze | HR 3046 | 0–2 |
| Vraagbeperking | HR 3014 | 0–100 % |
| Regelpunt | HR 3010 | −4…167 °F |
| Setpunt csp1 | HR 900 | 43,7…68 °F |
| Setpunt hsp1 | HR 906 | 77…167 °F |

De **noodstop (HR 3024) is lees-only**: een verkeerde schrijfactie daar stopt de
hele installatie.

## Eenheid en woordvolgorde

Het toestel levert **metric (°C)** of **imperial (°F)** — de tegel rekent niets
om en toont de eenheid die het toestel geeft. De schrijfcontrole schaalt de
grenzen mee: bij °C wordt 43,7…68 °F bijvoorbeeld 6,5…20 °C.

PIC6 heeft twee instellingen die het 32-bit-formaat bepalen:

- `real_typ = 1` (IEEE 754) en `reg32bit = 1` — anders komen floats als
  `float × 10` binnen en klopt er niets van.
- `swap_b`: `0` = big endian, `1` = little endian (TCP staat standaard op `1`).
  Zet in de tegel **Woordvolgorde BA** aan als het toestel little endian is;
  zonder dat landen de floats op onzin.

## Registerbron

- `AQUASNAP_61AQ_040-140_ECG-SR-050_Modbus_eng.xlsx` — puntlijst (419 rijen:
  217 IR, 102 HR, 100 DI).
- `ECG-UG-19-004_Modbus_PIC6_EN_Rev-I.pdf` — inbedrijfname, UID, baudrate,
  pariteit, `real_typ`, `reg32bit`, `swap_b`.
