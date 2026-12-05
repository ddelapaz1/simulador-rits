# Fonts tècniques, proves de sortida màxima i camps didàctics del catàleg

- **Versió del catàleg:** `1.3.0`
- **Data base de consulta documental:** `2026-12-04`
- **Total d'equips actius en Fase 1:** 36 (27 comercials, 9 didàctics)
- **Principi d’integritat documental:** cap dada tècnica ni tarifa comercial s’inventa. Quan una fitxa oficial no publica un paràmetre requerit pel motor RF (p. ex. pèrdua de pas en Z o nivell màxim d’entrada) o no inclou PVP vigent, es declara explícitament a `unknownFields` i/o `price.isDidactic = true`.

> Document generat automàticament amb `npx tsx scripts/generate-fuentes-doc.ts` (`npm run docs:fuentes`) a partir de `src/catalog/`.

## 1. Catàleg comercial verificat

| ID | Família | Fabricant i referència | Sortida màx. / mètode | Preu / tarifa | Fitxa principal |
| --- | --- | --- | --- | --- | --- |
| `televes-149221` | `antenna_uhf` | Televés 149221 | — | 62.00 € (Didàctic — Estimació didàctica de referència d'aula) | [Enllaç](https://www.televes.com/downloadfile/PSH01230877_0_Espanol_1745820.pdf/149221_es_ES_product_sheet_PSH01230877_149221.pdf) |
| `alcad-neo-042` | `antenna_uhf` | Alcad NEO-042 (Cód. 9000200) | — | 69.40 € (Oficial — Catálogo-Tarifa Alcad 2025–2026, p. 168 i p. 203 (PVP IVA excl.)) | [Enllaç](https://www.alcadelectronics.com/uploads/archivos/CATALOGO_TARIFA_ALCAD_ES.pdf) |
| `ikusi-hdt694v` | `antenna_uhf` | Ikusi FLASHD LTE HDT694V (Ref. 1812) | — | 74.00 € (Didàctic — Estimació didàctica de referència d'aula) | [Enllaç](https://www.ikusi.tv/sites/default/files/Catalogue_Ikusi_Multimedia_2017_web.pdf) |
| `televes-149922-off` | `antenna_uhf` | Televés 149922 (Mode OFF passiu) | — | 85.00 € (Didàctic — Estimació didàctica de referència d'aula) | [Enllaç](https://www.televes.com/downloadfile/PSH01230902_0_Espanol_1741694.pdf/149922_es_ES_product_sheet_PSH01230902_149922.pdf) |
| `televes-1201` | `antenna_uhf` | Televés 1201 | — | 24.00 € (Didàctic — Estimació didàctica de referència d'aula) | [Enllaç](https://www.televes.com/en/1201-fm-antenna-radio-reception.html) |
| `televes-1050` | `antenna_uhf` | Televés 1050 | — | 32.00 € (Didàctic — Estimació didàctica de referència d'aula) | [Enllaç](https://www.televes.com/en/1050xx-antenadab-dab-biii-antenna.html) |
| `iskra-dab-fm-f` | `antenna_uhf` | Iskra DAB+FM F | — | 45.00 € (Didàctic — Estimació didàctica de referència d'aula) | [Enllaç](https://iskra.eu/en/Radio-Antennas/radio_antenna_dabfm_f) |
| `televes-7903-7475` | `antenna_uhf` | Televés 7903 + 7475 | — | 78.00 € (Didàctic — Estimació didàctica de referència d'aula) | [Enllaç](https://www.televes.com/me/7903xx-qsd85-qsd85-aluminium-offset-dishes-85x95cm.html) |
| `televes-509812` | `monocanal_uhf` | Televés 509812 | 118 dBµV `EN50083_DIN45004B_3T` | 98.00 € (Didàctic — Estimació didàctica de referència d'aula) | [Enllaç](https://www.televes.com/downloadfile/TEC05240008_4_Espanol_1717264.pdf/technical_specifications_es_ES_TEC05240008_509812.pdf) |
| `ikusi-szb-148` | `monocanal_uhf` | Ikusi SZB-148 (Ref. 2246) | 113 dBµV `EN50083_3_IMD3_35dB_2x` | 112.00 € (Didàctic — Estimació didàctica de referència d'aula) | [Enllaç](https://www.ikusi.tv/sites/default/files/Catalogue_Ikusi_Multimedia_2017_web.pdf) |
| `televes-509012` | `monocanal_uhf` | Televés 509012 | 120 dBµV `EN50083_DIN45004B_3T` | No declarat | [Enllaç](https://www.televes.com/en/509012-t12-single-channel-amplifier-fm-dab-88-108-174-230mhz.html) |
| `televes-508312` | `monocanal_uhf` | Televés 508312 | 123 dBµV `EN50083_DIN45004B_3T` | No declarat | [Enllaç](https://www.televes.com/me/508312-t12-single-channel-amplifier-biii-174-230-mhz.html) |
| `televes-508012` | `monocanal_uhf` | Televés 508012 | 124 dBµV `EN50083_DIN45004B_3T` | No declarat | [Enllaç](https://www.televes.com/en/508012-t12-amplifier-sat-950-2150-mhz.html) |
| `televes-4005` | `passive (attenuator_variable)` | Televés 4005 | — | 13.00 € (Oficial — Referència històrica — Tarifa Península Maig 2003 (PLA03170214)) | [Enllaç](https://www.televes.com/) |
| `alcad-av-315` | `passive (attenuator_variable)` | Alcad AV-315 (Cód. 9090033) | — | 19.65 € (Oficial — Catálogo-Tarifa Alcad 2025–2026, p. 190 (PVP IVA excl.)) | [Enllaç](https://www.alcadelectronics.com/uploads/archivos/CATALOGO_TARIFA_ALCAD_ES.pdf) |
| `televes-4061` | `passive (load_75ohm)` | Televés 4061 | — | 2.50 € (Didàctic — Estimació didàctica de referència d'aula) | [Enllaç](https://www.televes.com/) |
| `alcad-rc-110` | `passive (load_75ohm)` | Alcad RC-110 (Cód. 9080019) | — | 2.95 € (Oficial — Catálogo-Tarifa Alcad 2025–2026, p. 190 i 203 (PVP IVA excl.)) | [Enllaç](https://www.alcadelectronics.com/uploads/archivos/CATALOGO_TARIFA_ALCAD_ES.pdf) |
| `televes-543503` | `passive (splitter_2way)` | Televés 543503 | — | 8.50 € (Didàctic — Estimació didàctica de referència d'aula) | [Enllaç](https://www.televes.com/) |
| `ikusi-v-2t` | `passive (splitter_2way)` | Ikusi V-2T (Ref. 1408) | — | 7.50 € (Didàctic — Estimació didàctica de referència d'aula) | [Enllaç](https://www.ikusi.tv/sites/default/files/Catalogue_Ikusi_Multimedia_2017_web.pdf) |
| `televes-5239` | `accessory_power (rack_rail)` | Televés 5239 | — | 18.00 € (Didàctic — Estimació didàctica de referència d'aula) | [Enllaç](https://www.televes.com/downloadfile/PSH01230738_0_Espanol_1643569.pdf/5239_es_ES_product_sheet_PSH01230738.pdf) |
| `televes-549812` | `accessory_power (power_supply)` | Televés 549812 | — | 125.00 € (Didàctic — Estimació didàctica de referència d'aula) | [Enllaç](https://www.televes.com/) |
| `alcad-as-125` | `accessory_power (power_supply)` | Alcad AS-125 (Cód. 9050083) | — | 143.10 € (Oficial — Catálogo-Tarifa Alcad 2025–2026, p. 182 (PVP IVA excl.)) | [Enllaç](https://www.alcadelectronics.com/uploads/archivos/CATALOGO_TARIFA_ALCAD_ES.pdf) |
| `televes-5074` | `accessory_power (bridge_z)` | Televés 5074 | — | 4.50 € (Didàctic — Estimació didàctica de referència d'aula) | [Enllaç](https://www.televes.com/) |
| `ikusi-pzb-453` | `accessory_power (bridge_z)` | Ikusi PZB-453 (Ref. 2247) | — | 4.80 € (Didàctic — Estimació didàctica de referència d'aula) | [Enllaç](https://www.ikusi.tv/sites/default/files/Catalogue_Ikusi_Multimedia_2017_web.pdf) |
| `alcad-pz-010` | `accessory_power (bridge_z)` | Alcad PZ-010 (Cód. 9050102) | — | 4.80 € (Oficial — Catálogo-Tarifa Alcad 2025–2026, p. 183 (PVP IVA excl.)) | [Enllaç](https://www.alcadelectronics.com/uploads/archivos/CATALOGO_TARIFA_ALCAD_ES.pdf) |
| `televes-214102` | `accessory_power (coax_rg6)` | Televés 214102 (T-100plus) | — | 0.95 € (Didàctic — Estimació didàctica de referència d'aula (€/m)) | [Enllaç](https://www.televes.com/) |
| `ikusi-cci-175` | `accessory_power (coax_rg6)` | Ikusi CCI-175 (Ref. 2522) | — | 0.90 € (Didàctic — Estimació didàctica de referència d'aula (€/m)) | [Enllaç](https://www.ikusi.tv/sites/default/files/Catalogue_Ikusi_Multimedia_2017_web.pdf) |

## 2. Models didàctics de referència i frontera RITS

| ID | Família | Referència | Descripció funcional | Preu didàctic |
| --- | --- | --- | --- | --- |
| `did-mono-uhf48` | `monocanal_uhf` | DID-MONO-UHF48 | Mòdul monocanal didàctic explícit per a C21–48 amb paràmetres complets de desmescla i autòmescla Z (guany 28..48 dB, sortida màx. 116 dBµV, 24 Vcc / 150 mA). | 95.00 € (Didàctic — Tarifa didàctica interna d'aula) |
| `did-mono-sel52` | `monocanal_uhf` | DID-MONO-SEL52 | Mòdul monocanal didàctic d’alta selectivitat amb sortida màxima de fitxa de 112,0 dBµV (< 113 dBµV del límit ICT), útil per verificar el compliment del límit del fabricant. | 105.00 € (Didàctic — Tarifa didàctica interna d'aula) |
| `did-att-06` | `passive (attenuator_fixed)` | DID-ATT-06 | Atenuador fix didàctic de 6,0 dB amb connectors F femella en entrada i sortida i pas de CC. | 9.00 € (Didàctic — Tarifa didàctica interna d'aula) |
| `did-att-10` | `passive (attenuator_fixed)` | DID-ATT-10 | Atenuador fix didàctic de 10,0 dB amb connectors F femella en entrada i sortida i pas de CC. | 9.50 € (Didàctic — Tarifa didàctica interna d'aula) |
| `rits-dist-out` | `distribution_exit (rits_output)` | RITS-DIST-OUT | Inici de la xarxa de distribució al RITS: tub corrugat que baixa per la canalització principal. Hi entren els dos cables coaxials que exigeix l’ICT (xarxes de distribució i dispersió per duplicat, RD 346/2011, annex I): cable 1 amb MATV + SAT1 i cable 2 amb MATV + SAT2. | 0.00 € (Didàctic — Punt lògic de frontera RITS (sense cost)) |
| `did-carril-modular` | `accessory_power (rack_rail)` | DID-CARRIL | Suport amb carril didàctic de 12 posicions de 38 mm per muntar contigus els mòduls Ikusi SZB i els monocanals didàctics. | 15.00 € (Didàctic — Tarifa didàctica interna d'aula) |
| `did-pont-pwr` | `accessory_power (bridge_dc)` | DID-PONT-PWR | Pont curt que porta els +24 Vcc del connector PWR d'un equip al del mòdul veí del bastidor (cadena d'alimentació). | 1.50 € (Didàctic — Tarifa didàctica interna d'aula) |
| `did-psu-24v-300` | `accessory_power (power_supply)` | DID-PSU-24V-300 | Font d’alimentació didàctica limitada a 24 Vcc / 300 mA per verificar condicions de sobrecàrrega de corrent en el bus CC. | 38.00 € (Didàctic — Tarifa didàctica interna d'aula) |
| `did-pont-z` | `accessory_power (bridge_z)` | DID-PONT-Z | Pont Z didàctic compatible exclusivament amb mòduls monocanal de família DID_Z (pèrdua 0,2 dB per salt). | 3.50 € (Didàctic — Tarifa didàctica interna d'aula) |

## 3. Taula explícita de camps desconeguts (`unknownFields`) i valors didàctics

| ID equip | Fabricant i model | Camp | Valor didàctic aplicat | Unitat | Motiu / referència documental |
| --- | --- | --- | --- | --- | --- |
| `alcad-neo-042` | Alcad NEO-042 (Cód. 9000200) | `frontToBackRatioDb` | 20 | dB | La relació davant/darrere (D/A) no figura a la taula del Catálogo-Tarifa Alcad 2025–2026 (p. 168); es declara valor didàctic de referència. |
| `ikusi-hdt694v` | Ikusi FLASHD LTE HDT694V (Ref. 1812) | `gainDbiUnitConversion` | 17 dBi (literal fitxa: 17 dB) | dBi | El catàleg Ikusi Multimedia 2017 (p. 10) expressa el guany en «17 dB» sense especificar dBi vs dBd; al simulador es tracta com a 17 dBi. |
| `televes-149922-off` | Televés 149922 (Mode OFF passiu) | `activeBossMode` | Mode passiu OFF (17 dBi fix) | dBi | El mode actiu automàtic BOSS ON (42 dBi) no se simula dinàmicament en Fase 1; el model representa el funcionament en mode passiu OFF. |
| `televes-1201` | Televés 1201 | `serviceBand` | sense senyal TDT | — | El simulador només genera els múltiplexos TDT de la pràctica: aquesta antena no en capta cap. Es pot muntar i cablejar per practicar la capçalera completa. |
| `televes-1050` | Televés 1050 | `serviceBand` | sense senyal TDT | — | El simulador només genera els múltiplexos TDT de la pràctica: aquesta antena no en capta cap. Es pot muntar i cablejar per practicar la capçalera completa. |
| `iskra-dab-fm-f` | Iskra DAB+FM F | `serviceBand` | sense senyal TDT | — | El simulador només genera els múltiplexos TDT de la pràctica: aquesta antena no en capta cap. Es pot muntar i cablejar per practicar la capçalera completa. |
| `iskra-dab-fm-f` | Iskra DAB+FM F | `freqRangeMhz` | 87,5–240 | MHz | La pàgina del fabricant indica les bandes FM i DAB+ sense límits numèrics; es prenen els límits habituals de la FM i de la banda III. |
| `iskra-dab-fm-f` | Iskra DAB+FM F | `price` | 45 | € | Televés no té cap antena combinada FM + DAB al catàleg; es fa servir aquest model d’Iskra amb preu didàctic. |
| `televes-7903-7475` | Televés 7903 + 7475 | `serviceBand` | sense senyal TDT | — | El simulador només genera els múltiplexos TDT de la pràctica: aquesta antena no en capta cap. Es pot muntar i cablejar per practicar la capçalera completa. |
| `televes-7903-7475` | Televés 7903 + 7475 | `powerSpecs` | 90 mA pel coaxial | mA | L’LNB s’alimenta pel mateix coaxial (13/18 V des del mòdul FI 508012); el simulador no calcula aquesta telealimentació. |
| `televes-7903-7475` | Televés 7903 + 7475 | `dimensionsMm.depth` | 600 | mm | La fitxa no indica la profunditat del conjunt plat + braç de l’LNB; valor orientatiu. |
| `televes-509812` | Televés 509812 | `inputLoopLossDb` | 1.2 | dB | La fitxa TEC05240008 rev. 4 no publica la pèrdua de pas de desmescla en el bus d’entrada Z; s’aplica valor didàctic explícit. |
| `televes-509812` | Televés 509812 | `outputThroughLossDb` | 0.6 | dB | La fitxa TEC05240008 rev. 4 no publica la pèrdua de pas en el bus d’autòmescla de sortida Z; s’aplica valor didàctic explícit. |
| `televes-509812` | Televés 509812 | `maxInputDbuv` | 85 | dBµV | La fitxa declara únicament el nivell màxim de sortida (118 dBµV EN 50083) i no especifica el límit màxim d’entrada per canal. |
| `televes-509812` | Televés 509812 | `gainStepDb` | 0.5 | dB | Pas d’ajust didàctic de la interfície per a la regulació continua de 0..30 dB. |
| `ikusi-szb-148` | Ikusi SZB-148 (Ref. 2246) | `outputThroughLossDb` | 0.8 | dB | El catàleg Ikusi Multimedia 2017 (p. 32) no detalla la pèrdua de pas de sortida Z; s’aplica valor didàctic de 0,8 dB. |
| `ikusi-szb-148` | Ikusi SZB-148 (Ref. 2246) | `maxInputDbuv` | 85 | dBµV | El catàleg només declara el nivell màxim de sortida (EN 50083-3 / IMD) i no el límit màxim d’entrada per canal. |
| `televes-509012` | Televés 509012 | `inputLoopLossDb` | 1.2 | dB | La fitxa no publica la pèrdua de pas del bus Z d’entrada; s’aplica el mateix valor didàctic que el mòdul UHF 509812. |
| `televes-509012` | Televés 509012 | `outputThroughLossDb` | 0.6 | dB | La fitxa no publica la pèrdua de pas del bus Z de sortida; s’aplica el mateix valor didàctic que el mòdul UHF 509812. |
| `televes-509012` | Televés 509012 | `serviceBand` | sense senyal TDT | — | El simulador només genera múltiplexos TDT: aquest mòdul no amplifica cap canal de la pràctica, però consumeix corrent de la font i manté la continuïtat dels busos Z. |
| `televes-508312` | Televés 508312 | `inputLoopLossDb` | 1.2 | dB | La fitxa no publica la pèrdua de pas del bus Z d’entrada; s’aplica el mateix valor didàctic que el mòdul UHF 509812. |
| `televes-508312` | Televés 508312 | `outputThroughLossDb` | 0.6 | dB | La fitxa no publica la pèrdua de pas del bus Z de sortida; s’aplica el mateix valor didàctic que el mòdul UHF 509812. |
| `televes-508312` | Televés 508312 | `serviceBand` | sense senyal TDT | — | El simulador només genera múltiplexos TDT: aquest mòdul no amplifica cap canal de la pràctica, però consumeix corrent de la font i manté la continuïtat dels busos Z. |
| `televes-508012` | Televés 508012 | `inputLoopLossDb` | 1.2 | dB | La fitxa no publica la pèrdua de pas del bus Z d’entrada; s’aplica el mateix valor didàctic que el mòdul UHF 509812. |
| `televes-508012` | Televés 508012 | `outputThroughLossDb` | 0.6 | dB | La fitxa no publica la pèrdua de pas del bus Z de sortida; s’aplica el mateix valor didàctic que el mòdul UHF 509812. |
| `televes-508012` | Televés 508012 | `serviceBand` | sense senyal TDT | — | El simulador només genera múltiplexos TDT: aquest mòdul no amplifica cap canal de la pràctica, però consumeix corrent de la font i manté la continuïtat dels busos Z. |
| `alcad-av-315` | Alcad AV-315 (Cód. 9090033) | `insertionLossDb` | 0 | dB | La taula de tarifa Alcad 2025–2026 (p. 190) indica el rang 0–18 dB sense pèrdua residual separada a 0 dB. |
| `televes-4061` | Televés 4061 | `freqRangeMhz` | 5–2400 | MHz | Marges de banda no consignats en el resum de TEC05250030 rev. 1; es declara banda coaxial estàndard 5–2400 MHz. |
| `alcad-rc-110` | Alcad RC-110 (Cód. 9080019) | `freqRangeMhz` | 5–2400 | MHz | La taula de tarifa Alcad (p. 190) no detalla banda de freqüència específica per a RC-110; s’assumeix rang coaxial estàndard 5–2400 MHz. |
| `ikusi-v-2t` | Ikusi V-2T (Ref. 1408) | `freqRangeMhz` | 47–862 | MHz | Banda exacta del repartidor V-2T no transcrita en el resum de p. 93; s’assumeix banda de TV terrestre 47–862 MHz. |
| `televes-5239` | Televés 5239 | `rackSpec.slots` | 16 | posicions de 35 mm | La fitxa no declara el nombre de mòduls; es dedueix de l’amplada útil (565 mm / 35 mm per mòdul T12 ≈ 16 posicions). |
| `did-pont-pwr` | DIDÀCTIC DID-PONT-PWR | `reference` | DID-PONT-PWR | — | No s’ha localitzat una fitxa oficial del pont d’alimentació entre mòduls T12; es modela com a accessori didàctic. |
| `televes-5074` | Televés 5074 | `bridgeInsertionLossDb` | 0.2 | dB | La fitxa TEC06230262 rev. 1 no quantifica la pèrdua d’inserció del pont en U; es modela 0,2 dB per salt com a referència didàctica. |
| `ikusi-pzb-453` | Ikusi PZB-453 (Ref. 2247) | `bridgeInsertionLossDb` | 0.2 | dB | El catàleg Ikusi 2017 (p. 33) no especifica la pèrdua d’inserció del pont PZB-453; es modela 0,2 dB per salt. |
| `alcad-pz-010` | Alcad PZ-010 (Cód. 9050102) | `bridgeInsertionLossDb` | 0.2 | dB | El Catálogo-Tarifa Alcad 2025–2026 (p. 183) no publica pèrdua d’inserció del pont PZ-010; s’aplica 0,2 dB didàctic. |

## 4. Traçabilitat detallada per paràmetre (`provenance`)

### `televes-149221` — Televés 149221

- **Fitxa / catàleg PDF:** https://www.televes.com/downloadfile/PSH01230877_0_Espanol_1745820.pdf/149221_es_ES_product_sheet_PSH01230877_149221.pdf
- **Dimensions:** 552 × 550 × 963 mm

| Camp | Valor | Unitat | Document | Revisió | Ubicació | Data consulta | URL |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `freqRangeMhz` | 470–698 (Pàgina de producte complementària: https://www.televes.com/es/14922x-vzenit-700-antena-v-zenit-uhf-2o-dividendo-digital-lte700.html) | MHz (C21–48) | `PSH01230877` | 0 | Fitxa tècnica 149221 / pàgina de producte | 2026-12-04 | [Font](https://www.televes.com/downloadfile/PSH01230877_0_Espanol_1745820.pdf/149221_es_ES_product_sheet_PSH01230877_149221.pdf) |
| `gainDbi` | 15 | dBi | `PSH01230877` | 0 | Taula de característiques tècniques (passiva) | 2026-12-04 | [Font](https://www.televes.com/downloadfile/PSH01230877_0_Espanol_1745820.pdf/149221_es_ES_product_sheet_PSH01230877_149221.pdf) |
| `frontToBackRatioDb` | >23 | dB | `PSH01230877` | 0 | Taula de característiques tècniques (relació D/A) | 2026-12-04 | [Font](https://www.televes.com/downloadfile/PSH01230877_0_Espanol_1745820.pdf/149221_es_ES_product_sheet_PSH01230877_149221.pdf) |
| `dimensionsMm` | 963 x 552 x 550 | mm | `PSH01230877` | 0 | Especificacions físiques; connector F femella | 2026-12-04 | [Font](https://www.televes.com/es/14922x-vzenit-700-antena-v-zenit-uhf-2o-dividendo-digital-lte700.html) |

### `alcad-neo-042` — Alcad NEO-042 (Cód. 9000200)

- **Fitxa / catàleg PDF:** https://www.alcadelectronics.com/uploads/archivos/CATALOGO_TARIFA_ALCAD_ES.pdf

| Camp | Valor | Unitat | Document | Revisió | Ubicació | Data consulta | URL |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `freqRangeMhz` | 470–694 | MHz (C21–48) | `CATALOGO_TARIFA_ALCAD_ES` | 2025–2026 | p. 168 (filtre LTE700 integrat) | 2026-12-04 | [Font](https://www.alcadelectronics.com/uploads/archivos/CATALOGO_TARIFA_ALCAD_ES.pdf) |
| `gainDbi` | 16 | dBi | `CATALOGO_TARIFA_ALCAD_ES` | 2025–2026 | p. 168 (taula de característiques) | 2026-12-04 | [Font](https://www.alcadelectronics.com/uploads/archivos/CATALOGO_TARIFA_ALCAD_ES.pdf) |
| `price` | 69.4 | EUR (PVP IVA excl.) | `CATALOGO_TARIFA_ALCAD_ES` | 2025–2026 | p. 168 i p. 203 (Cód. 9000200) | 2026-12-04 | [Font](https://www.alcadelectronics.com/uploads/archivos/CATALOGO_TARIFA_ALCAD_ES.pdf) |

### `ikusi-hdt694v` — Ikusi FLASHD LTE HDT694V (Ref. 1812)

- **Fitxa / catàleg PDF:** https://www.ikusi.tv/sites/default/files/Catalogue_Ikusi_Multimedia_2017_web.pdf

| Camp | Valor | Unitat | Document | Revisió | Ubicació | Data consulta | URL |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `freqRangeMhz` | 470–694 | MHz (C21–48) | `Catalogue Ikusi Multimedia 2017` | 2017 | p. 10 (PDF p. 12) | 2026-12-04 | [Font](https://www.ikusi.tv/sites/default/files/Catalogue_Ikusi_Multimedia_2017_web.pdf) |
| `gainDbi` | 17 dB (tractat com a 17 dBi) (El catàleg indica literalment «17 dB»; al simulador es tracta com a 17 dBi.) | dBi | `Catalogue Ikusi Multimedia 2017` | 2017 | p. 10 (PDF p. 12) | 2026-12-04 | [Font](https://www.ikusi.tv/sites/default/files/Catalogue_Ikusi_Multimedia_2017_web.pdf) |
| `frontToBackRatioDb` | >=20 | dB | `Catalogue Ikusi Multimedia 2017` | 2017 | p. 10 (PDF p. 12) | 2026-12-04 | [Font](https://www.ikusi.tv/sites/default/files/Catalogue_Ikusi_Multimedia_2017_web.pdf) |
| `lengthMm` | 1050 | mm | `Catalogue Ikusi Multimedia 2017` | 2017 | p. 10 (PDF p. 12) | 2026-12-04 | [Font](https://www.ikusi.tv/sites/default/files/Catalogue_Ikusi_Multimedia_2017_web.pdf) |

### `televes-149922-off` — Televés 149922 (Mode OFF passiu)

- **Fitxa / catàleg PDF:** https://www.televes.com/downloadfile/PSH01230902_0_Espanol_1741694.pdf/149922_es_ES_product_sheet_PSH01230902_149922.pdf
- **Dimensions:** 736 × 560 × 1142 mm

| Camp | Valor | Unitat | Document | Revisió | Ubicació | Data consulta | URL |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `freqRangeMhz` | 470–698 | MHz (C21–48) | `PSH01230902` | 0 | Fitxa tècnica 149922 | 2026-12-04 | [Font](https://www.televes.com/downloadfile/PSH01230902_0_Espanol_1741694.pdf/149922_es_ES_product_sheet_PSH01230902_149922.pdf) |
| `gainDbi` | 17 | dBi (mode passiu OFF) | `PSH01230902` | 0 | Taula tècnica (mode OFF; mode BOSS ON 42 dBi automàtic no simulat en Fase 1) | 2026-12-04 | [Font](https://www.televes.com/downloadfile/PSH01230902_0_Espanol_1741694.pdf/149922_es_ES_product_sheet_PSH01230902_149922.pdf) |
| `frontToBackRatioDb` | >20 | dB | `PSH01230902` | 0 | Taula tècnica (relació D/A) | 2026-12-04 | [Font](https://www.televes.com/downloadfile/PSH01230902_0_Espanol_1741694.pdf/149922_es_ES_product_sheet_PSH01230902_149922.pdf) |
| `dimensionsMm` | 1142 x 736 x 560 | mm | `PSH01230902` | 0 | Especificacions mecàniques | 2026-12-04 | [Font](https://www.televes.com/downloadfile/PSH01230902_0_Espanol_1741694.pdf/149922_es_ES_product_sheet_PSH01230902_149922.pdf) |

### `televes-1201` — Televés 1201

- **Fitxa / catàleg PDF:** https://www.televes.com/en/1201-fm-antenna-radio-reception.html
- **Dimensions:** 665 × 500 × 90 mm

| Camp | Valor | Unitat | Document | Revisió | Ubicació | Data consulta | URL |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `freqRangeMhz` | 88–108 | MHz | `PSH01230023` | — | Taula d’especificacions de la pàgina de producte | 2026-12-05 | [Font](https://www.televes.com/en/1201-fm-antenna-radio-reception.html) |
| `gainDbi` | 1 | dBi | `PSH01230023` | — | Taula d’especificacions de la pàgina de producte | 2026-12-05 | [Font](https://www.televes.com/en/1201-fm-antenna-radio-reception.html) |
| `dimensionsMm` | 665 x 500 x 90 | mm | `PSH01230023` | — | Taula d’especificacions de la pàgina de producte | 2026-12-05 | [Font](https://www.televes.com/en/1201-fm-antenna-radio-reception.html) |

### `televes-1050` — Televés 1050

- **Fitxa / catàleg PDF:** https://www.televes.com/en/1050xx-antenadab-dab-biii-antenna.html
- **Dimensions:** 556 × 695 × 115 mm

| Camp | Valor | Unitat | Document | Revisió | Ubicació | Data consulta | URL |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `freqRangeMhz` | 174–230 | MHz (canals 5–12) | `PSH01230005` | — | Taula d’especificacions de la pàgina de producte | 2026-12-05 | [Font](https://www.televes.com/en/1050xx-antenadab-dab-biii-antenna.html) |
| `gainDbi` | 8 | dBi | `PSH01230005` | — | Taula d’especificacions de la pàgina de producte | 2026-12-05 | [Font](https://www.televes.com/en/1050xx-antenadab-dab-biii-antenna.html) |
| `frontToBackRatioDb` | >15 | dB | `PSH01230005` | — | Taula d’especificacions de la pàgina de producte | 2026-12-05 | [Font](https://www.televes.com/en/1050xx-antenadab-dab-biii-antenna.html) |
| `dimensionsMm` | 556 x 695 x 115 | mm | `PSH01230005` | — | Taula d’especificacions de la pàgina de producte | 2026-12-05 | [Font](https://www.televes.com/en/1050xx-antenadab-dab-biii-antenna.html) |

### `iskra-dab-fm-f` — Iskra DAB+FM F

- **Fitxa / catàleg PDF:** https://iskra.eu/en/Radio-Antennas/radio_antenna_dabfm_f

| Camp | Valor | Unitat | Document | Revisió | Ubicació | Data consulta | URL |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `gainDbi` | 2,2 (DAB+) / −0,8 (FM) | dBi | `Iskra DAB+FM F` | — | Taula d’especificacions de la pàgina de producte | 2026-12-05 | [Font](https://iskra.eu/en/Radio-Antennas/radio_antenna_dabfm_f) |
| `freqRangeMhz` | FM + DAB+ (banda III) | MHz | `Iskra DAB+FM F` | — | Taula d’especificacions de la pàgina de producte | 2026-12-05 | [Font](https://iskra.eu/en/Radio-Antennas/radio_antenna_dabfm_f) |

### `televes-7903-7475` — Televés 7903 + 7475

- **Fitxa / catàleg PDF:** https://www.televes.com/me/7903xx-qsd85-qsd85-aluminium-offset-dishes-85x95cm.html
- **Dimensions:** 850 × 955 × 600 mm

| Camp | Valor | Unitat | Document | Revisió | Ubicació | Data consulta | URL |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `gainDbi` | 39.5 (Banda 10,7–12,75 GHz; angle offset 27,2°; F/D 0,6) | dBi a 11,75 GHz | `QSD85 7903xx` | — | Taula d’especificacions de la pàgina de producte | 2026-12-05 | [Font](https://www.televes.com/me/7903xx-qsd85-qsd85-aluminium-offset-dishes-85x95cm.html) |
| `dimensionsMm` | 850 x 955 | mm (plat) | `QSD85 7903xx` | — | Taula d’especificacions de la pàgina de producte | 2026-12-05 | [Font](https://www.televes.com/me/7903xx-qsd85-qsd85-aluminium-offset-dishes-85x95cm.html) |
| `noiseFigureDb` | 0.3 (Oscil·lador local 9,75 GHz (sense to 22 kHz) / 10,6 GHz (amb to)) | dB (LNB) | `LNB single 7475` | — | Taula d’especificacions de la pàgina de producte | 2026-12-05 | [Font](https://www.televes.com/en/lnb-single-single-lnb-offset-universal-1-output-hh-vh-hl-vl.html) |

### `televes-509812` — Televés 509812

- **Fitxa / catàleg PDF:** https://www.televes.com/downloadfile/TEC05240008_4_Espanol_1717264.pdf/technical_specifications_es_ES_TEC05240008_509812.pdf
- **Dimensions:** 35 × 198 × 103 mm

| Camp | Valor | Unitat | Document | Revisió | Ubicació | Data consulta | URL |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `freqRangeMhz` | 470–890 | MHz (configurat 1 canal 8 MHz en C21–48) | `TEC05240008` | 4 | Taula d’especificacions tècniques | 2026-12-04 | [Font](https://www.televes.com/downloadfile/TEC05240008_4_Espanol_1717264.pdf/technical_specifications_es_ES_TEC05240008_509812.pdf) |
| `nominalGainDb` | 50 | dB (regulació 0..30 dB -> 20..50 dB) | `TEC05240008` | 4 | Taula d’especificacions tècniques | 2026-12-04 | [Font](https://www.televes.com/downloadfile/TEC05240008_4_Espanol_1717264.pdf/technical_specifications_es_ES_TEC05240008_509812.pdf) |
| `maxOutputDbuv` | 118 (Mètode associat: EN50083_DIN45004B_3T) | dBµV | `TEC05240008` | 4 | Taula literal: «Nivel de salida EN50083: 118 dBµV» | 2026-12-04 | [Font](https://www.televes.com/downloadfile/TEC05240008_4_Espanol_1717264.pdf/technical_specifications_es_ES_TEC05240008_509812.pdf) |
| `noiseFigureDb` | <8 | dB | `TEC05240008` | 4 | Taula d’especificacions tècniques | 2026-12-04 | [Font](https://www.televes.com/downloadfile/TEC05240008_4_Espanol_1717264.pdf/technical_specifications_es_ES_TEC05240008_509812.pdf) |
| `powerSpecs` | 24 Vcc / 195 mA | Vdc / mA | `TEC05240008` | 4 | Taula d’especificacions tècniques | 2026-12-04 | [Font](https://www.televes.com/downloadfile/TEC05240008_4_Espanol_1717264.pdf/technical_specifications_es_ES_TEC05240008_509812.pdf) |
| `adjacentRejectionDb` | >18 (1r adj.) / >50 (2n adj.) | dB | `TEC05240008` | 4 | Taula d’especificacions tècniques | 2026-12-04 | [Font](https://www.televes.com/downloadfile/TEC05240008_4_Espanol_1717264.pdf/technical_specifications_es_ES_TEC05240008_509812.pdf) |
| `dimensionsMm` | 35 x 198 x 103 | mm | `PSH01231875` | 0 | Fitxa de producte PSH01231875 rev. 0 i TEC05240008 rev. 4 | 2026-12-04 | [Font](https://www.televes.com/downloadfile/TEC05240008_4_Espanol_1717264.pdf/technical_specifications_es_ES_TEC05240008_509812.pdf) |

### `ikusi-szb-148` — Ikusi SZB-148 (Ref. 2246)

- **Fitxa / catàleg PDF:** https://www.ikusi.tv/sites/default/files/Catalogue_Ikusi_Multimedia_2017_web.pdf
- **Dimensions:** 38 × 190 × 87 mm

| Camp | Valor | Unitat | Document | Revisió | Ubicació | Data consulta | URL |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `nominalGainDb` | 52 (reg. 0..30 -> 22..52) (Atenuador entre etapes de -30 dB.) | dB | `Catalogue Ikusi Multimedia 2017` | 2017 | p. 32 (PDF p. 34) | 2026-12-04 | [Font](https://www.ikusi.tv/sites/default/files/Catalogue_Ikusi_Multimedia_2017_web.pdf) |
| `inputLoopLossDb` | 3.5 (Literal: "Substract 3.5 dB if Z input demultiplexing is used".) | dB | `Catalogue Ikusi Multimedia 2017` | 2017 | p. 32 (PDF p. 34), nota al peu 4 | 2026-12-04 | [Font](https://www.ikusi.tv/sites/default/files/Catalogue_Ikusi_Multimedia_2017_web.pdf) |
| `maxOutputDbuv` | 113 (EN50083-3, -35dB, 2x) / 121 (IMD -50dB, 2x) (Al model s’usa el criteri més exigent 113 dBµV (EN50083-3, -35 dB, 2x).) | dBµV | `Catalogue Ikusi Multimedia 2017` | 2017 | p. 32 (PDF p. 34) | 2026-12-04 | [Font](https://www.ikusi.tv/sites/default/files/Catalogue_Ikusi_Multimedia_2017_web.pdf) |
| `noiseFigureDb` | 9 | dB | `Catalogue Ikusi Multimedia 2017` | 2017 | p. 32 (PDF p. 34) | 2026-12-04 | [Font](https://www.ikusi.tv/sites/default/files/Catalogue_Ikusi_Multimedia_2017_web.pdf) |
| `returnLossZDb` | >=6 | dB | `Catalogue Ikusi Multimedia 2017` | 2017 | p. 32 (PDF p. 34), Z Output return loss | 2026-12-04 | [Font](https://www.ikusi.tv/sites/default/files/Catalogue_Ikusi_Multimedia_2017_web.pdf) |
| `powerSpecs` | 24 Vdc / 100 mA | Vdc / mA | `Catalogue Ikusi Multimedia 2017` | 2017 | p. 32 (PDF p. 34) | 2026-12-04 | [Font](https://www.ikusi.tv/sites/default/files/Catalogue_Ikusi_Multimedia_2017_web.pdf) |
| `requires75OhmTerminationWhenUnused` | Obligatori 75 Ω als ports lliures | Ω | `Catalogue Ikusi Multimedia 2017` | 2017 | p. 32 (PDF p. 34), nota al peu literal | 2026-12-04 | [Font](https://www.ikusi.tv/sites/default/files/Catalogue_Ikusi_Multimedia_2017_web.pdf) |
| `dimensionsMm` | 190 x 38 x 87 | mm | `Catalogue Ikusi Multimedia 2017` | 2017 | p. 32 (PDF p. 34) | 2026-12-04 | [Font](https://www.ikusi.tv/sites/default/files/Catalogue_Ikusi_Multimedia_2017_web.pdf) |

### `televes-509012` — Televés 509012

- **Fitxa / catàleg PDF:** https://www.televes.com/en/509012-t12-single-channel-amplifier-fm-dab-88-108-174-230mhz.html
- **Dimensions:** 33 × 198 × 103 mm

| Camp | Valor | Unitat | Document | Revisió | Ubicació | Data consulta | URL |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `freqRangeMhz` | 87.5–230 | MHz | `PSH01231874 / TEC05240007` | — | Taula «Technical specifications» de la pàgina de producte | 2026-12-05 | [Font](https://www.televes.com/en/509012-t12-single-channel-amplifier-fm-dab-88-108-174-230mhz.html) |
| `nominalGainDb` | 40 (Regulació 35 dB) | dB | `PSH01231874 / TEC05240007` | — | Taula «Technical specifications» de la pàgina de producte | 2026-12-05 | [Font](https://www.televes.com/en/509012-t12-single-channel-amplifier-fm-dab-88-108-174-230mhz.html) |
| `maxOutputDbuv` | 120 (FM: 120 dBµV; DAB: 113 dBµV (EN 50083)) | dBµV | `PSH01231874 / TEC05240007` | — | Taula «Technical specifications» de la pàgina de producte | 2026-12-05 | [Font](https://www.televes.com/en/509012-t12-single-channel-amplifier-fm-dab-88-108-174-230mhz.html) |
| `noiseFigureDb` | <5 | dB | `PSH01231874 / TEC05240007` | — | Taula «Technical specifications» de la pàgina de producte | 2026-12-05 | [Font](https://www.televes.com/en/509012-t12-single-channel-amplifier-fm-dab-88-108-174-230mhz.html) |
| `powerSpecs` | 24 Vcc / 220 mA | Vdc / mA | `PSH01231874 / TEC05240007` | — | Taula «Technical specifications» de la pàgina de producte | 2026-12-05 | [Font](https://www.televes.com/en/509012-t12-single-channel-amplifier-fm-dab-88-108-174-230mhz.html) |
| `dimensionsMm` | 33 x 198 x 103 | mm | `PSH01231874 / TEC05240007` | — | Taula «Technical specifications» de la pàgina de producte | 2026-12-05 | [Font](https://www.televes.com/en/509012-t12-single-channel-amplifier-fm-dab-88-108-174-230mhz.html) |
| `nominalGainDb (DAB)` | 48 | dB | `PSH01231874 / TEC05240007` | — | Taula «Technical specifications» (banda DAB) | 2026-12-05 | [Font](https://www.televes.com/en/509012-t12-single-channel-amplifier-fm-dab-88-108-174-230mhz.html) |

### `televes-508312` — Televés 508312

- **Fitxa / catàleg PDF:** https://www.televes.com/me/508312-t12-single-channel-amplifier-biii-174-230-mhz.html
- **Dimensions:** 35 × 198 × 103 mm

| Camp | Valor | Unitat | Document | Revisió | Ubicació | Data consulta | URL |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `freqRangeMhz` | 174–230 | MHz | `PSH01231869 / TEC05240005` | — | Taula «Technical specifications» de la pàgina de producte | 2026-12-05 | [Font](https://www.televes.com/me/508312-t12-single-channel-amplifier-biii-174-230-mhz.html) |
| `nominalGainDb` | 45 (Regulació 35 dB) | dB | `PSH01231869 / TEC05240005` | — | Taula «Technical specifications» de la pàgina de producte | 2026-12-05 | [Font](https://www.televes.com/me/508312-t12-single-channel-amplifier-biii-174-230-mhz.html) |
| `maxOutputDbuv` | 123 (Output level EN50083) | dBµV | `PSH01231869 / TEC05240005` | — | Taula «Technical specifications» de la pàgina de producte | 2026-12-05 | [Font](https://www.televes.com/me/508312-t12-single-channel-amplifier-biii-174-230-mhz.html) |
| `noiseFigureDb` | <9 | dB | `PSH01231869 / TEC05240005` | — | Taula «Technical specifications» de la pàgina de producte | 2026-12-05 | [Font](https://www.televes.com/me/508312-t12-single-channel-amplifier-biii-174-230-mhz.html) |
| `powerSpecs` | 24 Vcc / 170 mA | Vdc / mA | `PSH01231869 / TEC05240005` | — | Taula «Technical specifications» de la pàgina de producte | 2026-12-05 | [Font](https://www.televes.com/me/508312-t12-single-channel-amplifier-biii-174-230-mhz.html) |
| `dimensionsMm` | 35 x 198 x 103 | mm | `PSH01231869 / TEC05240005` | — | Taula «Technical specifications» de la pàgina de producte | 2026-12-05 | [Font](https://www.televes.com/me/508312-t12-single-channel-amplifier-biii-174-230-mhz.html) |

### `televes-508012` — Televés 508012

- **Fitxa / catàleg PDF:** https://www.televes.com/en/508012-t12-amplifier-sat-950-2150-mhz.html
- **Dimensions:** 35 × 198 × 103 mm

| Camp | Valor | Unitat | Document | Revisió | Ubicació | Data consulta | URL |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `freqRangeMhz` | 950–2150 | MHz | `PSH01231867 / TEC05240003` | — | Taula «Technical specifications» de la pàgina de producte | 2026-12-05 | [Font](https://www.televes.com/en/508012-t12-amplifier-sat-950-2150-mhz.html) |
| `nominalGainDb` | 42 (Regulació 30 dB) | dB | `PSH01231867 / TEC05240003` | — | Taula «Technical specifications» de la pàgina de producte | 2026-12-05 | [Font](https://www.televes.com/en/508012-t12-amplifier-sat-950-2150-mhz.html) |
| `maxOutputDbuv` | 124 (Output level DIN VDE0855/12 (mètode diferent d’EN 50083)) | dBµV | `PSH01231867 / TEC05240003` | — | Taula «Technical specifications» de la pàgina de producte | 2026-12-05 | [Font](https://www.televes.com/en/508012-t12-amplifier-sat-950-2150-mhz.html) |
| `noiseFigureDb` | <8 | dB | `PSH01231867 / TEC05240003` | — | Taula «Technical specifications» de la pàgina de producte | 2026-12-05 | [Font](https://www.televes.com/en/508012-t12-amplifier-sat-950-2150-mhz.html) |
| `powerSpecs` | 24 Vcc / 350 mA | Vdc / mA | `PSH01231867 / TEC05240003` | — | Taula «Technical specifications» de la pàgina de producte | 2026-12-05 | [Font](https://www.televes.com/en/508012-t12-amplifier-sat-950-2150-mhz.html) |
| `dimensionsMm` | 35 x 198 x 103 | mm | `PSH01231867 / TEC05240003` | — | Taula «Technical specifications» de la pàgina de producte | 2026-12-05 | [Font](https://www.televes.com/en/508012-t12-amplifier-sat-950-2150-mhz.html) |

### `televes-4005` — Televés 4005

| Camp | Valor | Unitat | Document | Revisió | Ubicació | Data consulta | URL |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `freqRangeMhz` | 5–2200 (Documentació oficial referenciada: PLA03170214 i PSH01230621.) | MHz | `PSH01230621` | 0 | Fitxa de producte Televés Ref. 4005 | 2026-12-04 | [Font](https://www.televes.com/) |
| `variableAttenuationRangeDb` | 0–20 (inserció mín. <1,5 dB) | dB | `PSH01230621` | 0 | Taula de característiques tècniques | 2026-12-04 | [Font](https://www.televes.com/) |
| `dcPass` | Sí (entrada F femella / sortida F mascle) | boolean | `PSH01230621` | 0 | Taula de característiques tècniques | 2026-12-04 | [Font](https://www.televes.com/) |
| `price` | 13 | EUR (referència històrica maig 2003) | `PLA03170214` | 2003-05 | Tarifa Península Mayo 2003 | 2026-12-04 | [Font](https://www.televes.com/) |

### `alcad-av-315` — Alcad AV-315 (Cód. 9090033)

- **Fitxa / catàleg PDF:** https://www.alcadelectronics.com/uploads/archivos/CATALOGO_TARIFA_ALCAD_ES.pdf

| Camp | Valor | Unitat | Document | Revisió | Ubicació | Data consulta | URL |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `freqRangeMhz` | 5–2400 | MHz | `CATALOGO_TARIFA_ALCAD_ES` | 2025–2026 | p. 190 (Cód. 9090033) | 2026-12-04 | [Font](https://www.alcadelectronics.com/uploads/archivos/CATALOGO_TARIFA_ALCAD_ES.pdf) |
| `variableAttenuationRangeDb` | 0–18 | dB | `CATALOGO_TARIFA_ALCAD_ES` | 2025–2026 | p. 190 | 2026-12-04 | [Font](https://www.alcadelectronics.com/uploads/archivos/CATALOGO_TARIFA_ALCAD_ES.pdf) |
| `dcPass` | Sí (F femella entrada/sortida) | boolean | `CATALOGO_TARIFA_ALCAD_ES` | 2025–2026 | p. 190 | 2026-12-04 | [Font](https://www.alcadelectronics.com/uploads/archivos/CATALOGO_TARIFA_ALCAD_ES.pdf) |
| `price` | 19.65 | EUR (PVP IVA excl.) | `CATALOGO_TARIFA_ALCAD_ES` | 2025–2026 | p. 190 | 2026-12-04 | [Font](https://www.alcadelectronics.com/uploads/archivos/CATALOGO_TARIFA_ALCAD_ES.pdf) |

### `televes-4061` — Televés 4061

- **Dimensions:** 12 × 29 × 12 mm

| Camp | Valor | Unitat | Document | Revisió | Ubicació | Data consulta | URL |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `impedanceAndDcBlock` | 75 Ω / F mascle / bloqueig CC | Ω | `TEC05250030` | 1 | Fitxa tècnica Televés Ref. 4061 | 2026-12-04 | [Font](https://www.televes.com/) |
| `dimensionsMm` | 12 x 29 x 12 | mm | `TEC05250030` | 1 | Especificacions físiques | 2026-12-04 | [Font](https://www.televes.com/) |

### `alcad-rc-110` — Alcad RC-110 (Cód. 9080019)

- **Fitxa / catàleg PDF:** https://www.alcadelectronics.com/uploads/archivos/CATALOGO_TARIFA_ALCAD_ES.pdf

| Camp | Valor | Unitat | Document | Revisió | Ubicació | Data consulta | URL |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `impedanceAndConnector` | 75 Ω aïllada / F mascle | Ω | `CATALOGO_TARIFA_ALCAD_ES` | 2025–2026 | p. 190 i 203 (Cód. 9080019) | 2026-12-04 | [Font](https://www.alcadelectronics.com/uploads/archivos/CATALOGO_TARIFA_ALCAD_ES.pdf) |
| `price` | 2.95 | EUR (PVP IVA excl.) | `CATALOGO_TARIFA_ALCAD_ES` | 2025–2026 | p. 190 i 203 | 2026-12-04 | [Font](https://www.alcadelectronics.com/uploads/archivos/CATALOGO_TARIFA_ALCAD_ES.pdf) |

### `televes-543503` — Televés 543503

| Camp | Valor | Unitat | Document | Revisió | Ubicació | Data consulta | URL |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `freqRangeMhz` | 5–2400 | MHz | `TEC09210119` | 11 | Fitxa tècnica Televés Ref. 543503 | 2026-12-04 | [Font](https://www.televes.com/) |
| `insertionLossDb` | 4.3 (Aïllament > 15 dB; pas DC sortida->entrada.) | dB (pas terrestre) | `TEC09210119` | 11 | Taula de característiques tècniques | 2026-12-04 | [Font](https://www.televes.com/) |

### `ikusi-v-2t` — Ikusi V-2T (Ref. 1408)

- **Fitxa / catàleg PDF:** https://www.ikusi.tv/sites/default/files/Catalogue_Ikusi_Multimedia_2017_web.pdf

| Camp | Valor | Unitat | Document | Revisió | Ubicació | Data consulta | URL |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `insertionLossDb` | <=4.0 (modelat 4.0) | dB | `Catalogue Ikusi Multimedia 2017` | 2017 | p. 93 (Ref. 1408) | 2026-12-04 | [Font](https://www.ikusi.tv/sites/default/files/Catalogue_Ikusi_Multimedia_2017_web.pdf) |

### `televes-5239` — Televés 5239

- **Fitxa / catàleg PDF:** https://www.televes.com/downloadfile/PSH01230738_0_Espanol_1643569.pdf/5239_es_ES_product_sheet_PSH01230738.pdf
- **Dimensions:** 565 × 34 × 12 mm

| Camp | Valor | Unitat | Document | Revisió | Ubicació | Data consulta | URL |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `dimensionsMm` | 565 x 34 x 12 | mm | `PSH01230738` | 0 | Fitxa de producte Ref. 5239 (Soporte estándar de pared, instalación de varios módulos T12/T.0X) | 2026-12-04 | [Font](https://www.televes.com/downloadfile/PSH01230738_0_Espanol_1643569.pdf/5239_es_ES_product_sheet_PSH01230738.pdf) |

### `televes-549812` — Televés 549812

- **Dimensions:** 70 × 198 × 92 mm

| Camp | Valor | Unitat | Document | Revisió | Ubicació | Data consulta | URL |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `supplyVoltageVdc` | 24 | Vdc | `TEC09220141` | 5 | Fitxa tècnica Televés Ref. 549812 | 2026-12-04 | [Font](https://www.televes.com/) |
| `maxOutputCurrentMa` | 2500 | mA (60 W) | `TEC09220141` | 5 | Taula de característiques tècniques | 2026-12-04 | [Font](https://www.televes.com/) |
| `dimensionsMm` | 70 x 198 x 92 | mm (amplada = 2 posicions T12 de 35 mm) | `PSH01232198` | 0 | Pàgina de producte Televés 549812: «Width 70 mm, Height 198 mm, Depth 92 mm»; «Can power up to 24 modules» | 2026-12-04 | [Font](https://www.televes.com/en/549812-t12-power-supply-24-v-2-5-a-60-w.html) |

### `alcad-as-125` — Alcad AS-125 (Cód. 9050083)

- **Fitxa / catàleg PDF:** https://www.alcadelectronics.com/uploads/archivos/CATALOGO_TARIFA_ALCAD_ES.pdf

| Camp | Valor | Unitat | Document | Revisió | Ubicació | Data consulta | URL |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `supplyVoltageVdc` | 24 | Vdc | `CATALOGO_TARIFA_ALCAD_ES` | 2025–2026 | p. 182 (Cód. 9050083) | 2026-12-04 | [Font](https://www.alcadelectronics.com/uploads/archivos/CATALOGO_TARIFA_ALCAD_ES.pdf) |
| `maxOutputCurrentMa` | 1700 | mA | `CATALOGO_TARIFA_ALCAD_ES` | 2025–2026 | p. 182 | 2026-12-04 | [Font](https://www.alcadelectronics.com/uploads/archivos/CATALOGO_TARIFA_ALCAD_ES.pdf) |
| `price` | 143.1 | EUR (PVP IVA excl.) | `CATALOGO_TARIFA_ALCAD_ES` | 2025–2026 | p. 182 | 2026-12-04 | [Font](https://www.alcadelectronics.com/uploads/archivos/CATALOGO_TARIFA_ALCAD_ES.pdf) |

### `televes-5074` — Televés 5074

| Camp | Valor | Unitat | Document | Revisió | Ubicació | Data consulta | URL |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `geometryAndFamily` | 40,8 mm / Mascle-Mascle / 75 Ω / T12 | mm | `TEC06230262` | 1 | Fitxa tècnica Televés Ref. 5074 | 2026-12-04 | [Font](https://www.televes.com/) |

### `ikusi-pzb-453` — Ikusi PZB-453 (Ref. 2247)

- **Fitxa / catàleg PDF:** https://www.ikusi.tv/sites/default/files/Catalogue_Ikusi_Multimedia_2017_web.pdf

| Camp | Valor | Unitat | Document | Revisió | Ubicació | Data consulta | URL |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `geometryAndFamily` | 45,3 mm / família SZB | mm | `Catalogue Ikusi Multimedia 2017` | 2017 | p. 33 (Ref. 2247) | 2026-12-04 | [Font](https://www.ikusi.tv/sites/default/files/Catalogue_Ikusi_Multimedia_2017_web.pdf) |

### `alcad-pz-010` — Alcad PZ-010 (Cód. 9050102)

- **Fitxa / catàleg PDF:** https://www.alcadelectronics.com/uploads/archivos/CATALOGO_TARIFA_ALCAD_ES.pdf

| Camp | Valor | Unitat | Document | Revisió | Ubicació | Data consulta | URL |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `price` | 4.8 | EUR (PVP IVA excl.) | `CATALOGO_TARIFA_ALCAD_ES` | 2025–2026 | p. 183 (Cód. 9050102) | 2026-12-04 | [Font](https://www.alcadelectronics.com/uploads/archivos/CATALOGO_TARIFA_ALCAD_ES.pdf) |

### `televes-214102` — Televés 214102 (T-100plus)

| Camp | Valor | Unitat | Document | Revisió | Ubicació | Data consulta | URL |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `coaxAttenuationDbPer100m` | 47 MHz: 4 \| 200 MHz: 8 \| 500 MHz: 13 \| 698 MHz: 15 \| 862 MHz: 17 | dB/100 m (75 Ω) | `TEC05210070` | 23 | Fitxa tècnica Televés Ref. 214102 (T-100plus) | 2026-12-04 | [Font](https://www.televes.com/) |

### `ikusi-cci-175` — Ikusi CCI-175 (Ref. 2522)

- **Fitxa / catàleg PDF:** https://www.ikusi.tv/sites/default/files/Catalogue_Ikusi_Multimedia_2017_web.pdf

| Camp | Valor | Unitat | Document | Revisió | Ubicació | Data consulta | URL |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `coaxAttenuationDbPer100m` | 50 MHz: 4.5 \| 200 MHz: 8.4 \| 300 MHz: 10.3 \| 470 MHz: 12.8 \| 862 MHz: 17.0 | dB/100 m | `Catalogue Ikusi Multimedia 2017` | 2017 | p. 92 (Ref. 2522) | 2026-12-04 | [Font](https://www.ikusi.tv/sites/default/files/Catalogue_Ikusi_Multimedia_2017_web.pdf) |
