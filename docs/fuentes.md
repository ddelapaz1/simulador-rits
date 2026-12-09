# Fonts tècniques, proves de sortida màxima i camps didàctics del catàleg

- **Versió del catàleg:** `1.5.0`
- **Data base de consulta documental:** `2026-12-04`
- **Total d'equips actius en Fase 1:** 65 (51 comercials, 14 didàctics)
- **Principi d’integritat documental:** cap dada tècnica ni tarifa comercial s’inventa. Quan una fitxa oficial no publica un paràmetre requerit pel motor RF (p. ex. pèrdua de pas en Z o nivell màxim d’entrada) o no inclou PVP vigent, es declara explícitament a `unknownFields` i/o `price.isDidactic = true`.

> Document generat automàticament amb `npx tsx scripts/generate-fuentes-doc.ts` (`npm run docs:fuentes`) a partir de `src/catalog/`.

## 1. Catàleg comercial verificat

| ID | Família | Fabricant i referència | Sortida màx. / mètode | Preu / tarifa | Fitxa principal |
| --- | --- | --- | --- | --- | --- |
| `televes-149221` | `antenna (antenna_tdt)` | Televés 149221 | — | 62.00 € (Didàctic — Estimació didàctica de referència d'aula) | [Enllaç](https://www.televes.com/downloadfile/PSH01230877_0_Espanol_1745820.pdf/149221_es_ES_product_sheet_PSH01230877_149221.pdf) |
| `alcad-neo-042` | `antenna (antenna_tdt)` | Alcad 9000200 | — | 69.40 € (Oficial — Catálogo-Tarifa Alcad 2025–2026, p. 168 i p. 203 (PVP IVA excl.)) | [Enllaç](https://www.alcadelectronics.com/uploads/archivos/CATALOGO_TARIFA_ALCAD_ES.pdf) |
| `ikusi-hdt694v` | `antenna (antenna_tdt)` | Ikusi 1812 | — | 74.00 € (Didàctic — Estimació didàctica de referència d'aula) | [Enllaç](https://www.ikusi.tv/sites/default/files/Catalogue_Ikusi_Multimedia_2017_web.pdf) |
| `televes-149922-off` | `antenna (antenna_tdt)` | Televés 149922 | — | 85.00 € (Didàctic — Estimació didàctica de referència d'aula) | [Enllaç](https://www.televes.com/downloadfile/PSH01230902_0_Espanol_1741694.pdf/149922_es_ES_product_sheet_PSH01230902_149922.pdf) |
| `televes-1201` | `antenna (antenna_fm)` | Televés 1201 | — | 24.00 € (Didàctic — Estimació didàctica de referència d'aula) | [Enllaç](https://www.televes.com/en/1201-fm-antenna-radio-reception.html) |
| `televes-1050` | `antenna (antenna_dab)` | Televés 1050 | — | 32.00 € (Didàctic — Estimació didàctica de referència d'aula) | [Enllaç](https://www.televes.com/en/1050xx-antenadab-dab-biii-antenna.html) |
| `iskra-dab-fm-f` | `antenna (antenna_fm_dab)` | Iskra DAB+FM F | — | 45.00 € (Didàctic — Estimació didàctica de referència d'aula) | [Enllaç](https://iskra.eu/en/Radio-Antennas/radio_antenna_dabfm_f) |
| `televes-7903-7475` | `antenna (dish_sat)` | Televés 7903 | — | 78.00 € (Didàctic — Estimació didàctica de referència d'aula) | [Enllaç](https://www.televes.com/me/7903xx-qsd85-qsd85-aluminium-offset-dishes-85x95cm.html) |
| `televes-5363` | `broadband (sat_if_amplifier)` | Televés 5363 | 122 dBµV `EN50083_DIN45004B_3T` | 125.00 € (Didàctic — Estimació didàctica de referència d'aula) | [Enllaç](https://www.televes.com/global/5363-minikom-f-broadband-multiband-amplifier-2-inputs-vhf-uhf-sat.html) |
| `televes-562521` | `broadband` | Televés 562521 | 116 dBµV `EN50083_DIN45004B_3T` | 74.00 € (Didàctic — Estimació didàctica de referència d'aula) | [Enllaç](https://www.televes.com/uk/562521-minikom-easyf-broadband-multiband-amplifier.html) |
| `alcad-ca-662` | `broadband` | Alcad 9040132 | 117 dBµV `EN50083_DIN45004B_3T` | 89.00 € (Didàctic — Estimació didàctica de referència d'aula) | [Enllaç](https://alcadelectronics.com/uploads/archivos/9040132i.pdf) |
| `alcad-ca-360` | `broadband` | Alcad 9040141 | 110 dBµV `EN50083_DIN45004B_3T` | 79.00 € (Didàctic — Estimació didàctica de referència d'aula) | [Enllaç](https://alcadelectronics.com/uploads/archivos/9040141i.pdf) |
| `ikusi-nbs-604-c48` | `broadband` | Ikusi NBS-604-C48 | 112 dBµV `EN50083_DIN45004B_3T` | 82.00 € (Didàctic — Estimació didàctica de referència d'aula) | [Enllaç](https://www.ikusi.tv/) |
| `televes-532101` | `programmable` | Televés 532101 | 122 dBµV `EN50083_DIN45004B_3T` | 315.00 € (Didàctic — Estimació didàctica de referència d'aula) | [Enllaç](https://www.televes.com/en/532101-avant-x-basic-programmable-multiband-amplifier-for-terrestrial-signals.html) |
| `alcad-cad-804` | `programmable` | Alcad 9040256 | 120 dBµV `EN50083_DIN45004B_3T` | 330.00 € (Didàctic — Estimació didàctica de referència d'aula) | [Enllaç](https://alcadelectronics.com/uploads/archivos/9040256i.pdf) |
| `rover-polar-85140` | `programmable` | Satélite Rover 85140 | 109 dBµV `EN50083_DIN45004B_3T` | 295.00 € (Didàctic — Estimació didàctica de referència d'aula) | [Enllaç](https://www.sateliterover.com/) |
| `fagor-mmtv-evo-100c-d2` | `programmable` | Fagor 35586 | 123 dBµV `EN50083_DIN45004B_3T` | 280.00 € (Didàctic — Estimació didàctica de referència d'aula) | [Enllaç](https://www.fagorelectronica.com/) |
| `ikusi-one-118` | `programmable` | Ikusi 2845 | 118 dBµV `EN50083_DIN45004B_3T` | 265.00 € (Didàctic — Estimació didàctica de referència d'aula) | [Enllaç](https://www.ikusi.tv/) |
| `televes-509812` | `monocanal` | Televés 509812 | 118 dBµV `EN50083_DIN45004B_3T` | 98.00 € (Didàctic — Estimació didàctica de referència d'aula) | [Enllaç](https://www.televes.com/downloadfile/TEC05240008_4_Espanol_1717264.pdf/technical_specifications_es_ES_TEC05240008_509812.pdf) |
| `ikusi-szb-148` | `monocanal` | Ikusi 2246 | 113 dBµV `EN50083_3_IMD3_35dB_2x` | 112.00 € (Didàctic — Estimació didàctica de referència d'aula) | [Enllaç](https://www.ikusi.tv/sites/default/files/Catalogue_Ikusi_Multimedia_2017_web.pdf) |
| `ikusi-szb-550` | `monocanal` | Ikusi 2260 | 121 dBµV `DIDACTIC_MODEL` | 81.68 € (Didàctic — orbitadigital.com, ref. ikusi-2260 (PVP IVA incl., preu de distribuïdor no verificat)) | [Enllaç](https://www.kosmosat.gr/pdf/TRIAX®_SZB+550_Data_Sheet_EN.pdf) |
| `alcad-zg-421` | `monocanal` | Alcad 9050039 | 115 dBµV `DIDACTIC_MODEL` | 112.15 € (Oficial — Orbita Digital (PVP IVA incl., preu rebaixat; PVP de referència 172,55 €)) | [Enllaç](https://www.alcadelectronics.com/en/product/sheet/858) |
| `fagor-nex-645` | `monocanal` | Fagor 34121xx | 118 dBµV `EN50083_3_IMD3_35dB_2x` | 95.00 € (Didàctic — Estimació didàctica de referència d'aula) | [Enllaç](https://www.fagorelectronica.com/site/assets/files/15850/nex645-33.pdf) |
| `fagor-pmd-ffn` | `interconnect (bridge_z)` | Fagor 84034 | — | 4.00 € (Didàctic — Estimació didàctica de referència d'aula) | [Enllaç](https://www.fagorelectronica.com/site/assets/files/16297/accesorios.pdf) |
| `ikusi-2250` | `accessory_power (power_supply)` | Ikusi 2250 | — | 72.27 € (Didàctic — tdtprofesional.com, SKU IKU2250 (PVP IVA incl., preu de distribuïdor no verificat)) | [Enllaç](https://www.kosmosat.gr/pdf/TRIAX®_SZB-214_Installation_Guide_EN.pdf) |
| `fagor-sps-523` | `accessory_power (power_supply)` | Fagor 69523 | — | 120.00 € (Didàctic — Estimació didàctica de referència d'aula) | [Enllaç](https://fagorelectronica.com/site/assets/files/15845/sps523-37.pdf) |
| `televes-509012` | `monocanal (band_amplifier)` | Televés 509012 | 120 dBµV `EN50083_DIN45004B_3T` | No declarat | [Enllaç](https://www.televes.com/en/509012-t12-single-channel-amplifier-fm-dab-88-108-174-230mhz.html) |
| `televes-508312` | `monocanal (band_amplifier)` | Televés 508312 | 123 dBµV `EN50083_DIN45004B_3T` | No declarat | [Enllaç](https://www.televes.com/me/508312-t12-single-channel-amplifier-biii-174-230-mhz.html) |
| `televes-508012` | `monocanal (band_amplifier)` | Televés 508012 | 124 dBµV `EN50083_DIN45004B_3T` | No declarat | [Enllaç](https://www.televes.com/en/508012-t12-amplifier-sat-950-2150-mhz.html) |
| `televes-4005` | `passive (attenuator_variable)` | Televés 4005 | — | 13.00 € (Oficial — Referència històrica — Tarifa Península Maig 2003 (PLA03170214)) | [Enllaç](https://televes.com/downloadfile/PSH01230621_0_Espanol_1271482.pdf/4005_es_ES_product_sheet_PSH01230621.pdf) |
| `alcad-av-315` | `passive (attenuator_variable)` | Alcad 9090033 | — | 19.65 € (Oficial — Catálogo-Tarifa Alcad 2025–2026, p. 190 (PVP IVA excl.)) | [Enllaç](https://www.alcadelectronics.com/uploads/archivos/CATALOGO_TARIFA_ALCAD_ES.pdf) |
| `televes-4061` | `passive (load_75ohm)` | Televés 4061 | — | 2.50 € (Didàctic — Estimació didàctica de referència d'aula) | [Enllaç](https://www.televes.com/downloadfile/PSH01230625_0_Espanol_1687509.pdf/4061_es_ES_product_sheet_PSH01230625.pdf) |
| `alcad-rc-110` | `passive (load_75ohm)` | Alcad 9080019 | — | 2.95 € (Oficial — Catálogo-Tarifa Alcad 2025–2026, p. 190 i 203 (PVP IVA excl.)) | [Enllaç](https://www.alcadelectronics.com/uploads/archivos/CATALOGO_TARIFA_ALCAD_ES.pdf) |
| `televes-543503` | `passive (splitter_2way)` | Televés 543503 | — | 8.50 € (Didàctic — Estimació didàctica de referència d'aula) | [Enllaç](https://televes.com/downloadfile/PSH01232171_0_Espanol_1671555.pdf/543503_es_ES_product_sheet_PSH01232171_543503.pdf) |
| `ikusi-v-2t` | `passive (splitter_2way)` | Ikusi 1408 | — | 7.50 € (Didàctic — Estimació didàctica de referència d'aula) | [Enllaç](https://www.ikusi.tv/sites/default/files/Catalogue_Ikusi_Multimedia_2017_web.pdf) |
| `televes-740710` | `passive (mixer_matv_sat)` | Televés 740710 | — | 18.00 € (Didàctic — Estimació didàctica de referència d'aula) | [Enllaç](https://www.televes.com/global/740710-1-terrestrial-2-satellite-signal-combiner-3-inputs-matv-sat-sat.html) |
| `televes-403201` | `passive (filter_lte)` | Televés 403201 | — | 12.00 € (Didàctic — Estimació didàctica de referència d'aula) | [Enllaç](https://www.televes.com/en/403201-mr-medium-rejection-lte-5g-filter-with-dc-pass-47-694-mhz-ch-48-f-connector.html) |
| `televes-403220` | `passive (filter_lte)` | Televés 403220 | — | 15.00 € (Didàctic — Estimació didàctica de referència d'aula) | [Enllaç](https://www.televes.com/fr/403220-filtre-lte-5g-hr-high-rejection-47-694mhz-c-48-connecteur-f.html) |
| `fagor-fat-010` | `passive (attenuator_fixed)` | Fagor 85041 | — | 6.50 € (Didàctic — Estimació didàctica de referència d'aula) | [Enllaç](https://www.fagorelectronica.com/site/assets/files/16297/accesorios.pdf) |
| `televes-543603` | `passive (splitter_3way)` | Televés 543603 | — | 9.50 € (Didàctic — Estimació didàctica de referència d'aula) | [Enllaç](https://televes.com/me/543603-easyf-3w-mini-splitter-5-2400-mhz-8-5-db-7-5-db.html) |
| `televes-543702` | `passive (splitter_4way)` | Televés 543702 | — | 11.50 € (Didàctic — Estimació didàctica de referència d'aula) | [Enllaç](https://www.televes.com/uk/543702-434202-432902-repart4d-easyf-4w-splitter-5-2400-mhz-9-db-7-5-db.html) |
| `televes-745210` | `passive (mixer_matv_sat)` | Televés 745210 | — | 11.00 € (Didàctic — Estimació didàctica de referència d'aula) | [Enllaç](https://televes.com/downloadfile/PSH01232610_0_Espanol_1222360.pdf/745210_es_ES_product_sheet_PSH01232610_745210.pdf) |
| `fagor-cx-75f` | `passive (load_75ohm)` | Fagor 84011 | — | 2.50 € (Didàctic — Estimació didàctica de referència d'aula) | [Enllaç](https://www.fagorelectronica.com/site/assets/files/16297/accesorios.pdf) |
| `televes-5239` | `accessory_power (rack_rail)` | Televés 5239 | — | 18.00 € (Didàctic — Estimació didàctica de referència d'aula) | [Enllaç](https://www.televes.com/downloadfile/PSH01230738_0_Espanol_1643569.pdf/5239_es_ES_product_sheet_PSH01230738.pdf) |
| `televes-549812` | `accessory_power (power_supply)` | Televés 549812 | — | 125.00 € (Didàctic — Estimació didàctica de referència d'aula) | [Enllaç](https://www.televes.com/en/549812-t12-power-supply-24-v-2-5-a-60-w.html) |
| `alcad-as-125` | `accessory_power (power_supply)` | Alcad 9050083 | — | 143.10 € (Oficial — Catálogo-Tarifa Alcad 2025–2026, p. 182 (PVP IVA excl.)) | [Enllaç](https://www.alcadelectronics.com/uploads/archivos/CATALOGO_TARIFA_ALCAD_ES.pdf) |
| `televes-5074` | `interconnect (bridge_z)` | Televés 5074 | — | 4.50 € (Didàctic — Estimació didàctica de referència d'aula) | [Enllaç](https://televes.com/downloadfile/PSH01230699_1_Espanol_814126.pdf/5074_es_ES_product_sheet_PSH01230699.pdf) |
| `ikusi-pzb-453` | `interconnect (bridge_z)` | Ikusi 2247 | — | 4.80 € (Didàctic — Estimació didàctica de referència d'aula) | [Enllaç](https://www.ikusi.tv/sites/default/files/Catalogue_Ikusi_Multimedia_2017_web.pdf) |
| `alcad-pz-010` | `interconnect (bridge_z)` | Alcad 9050102 | — | 4.80 € (Oficial — Catálogo-Tarifa Alcad 2025–2026, p. 183 (PVP IVA excl.)) | [Enllaç](https://www.alcadelectronics.com/uploads/archivos/CATALOGO_TARIFA_ALCAD_ES.pdf) |
| `televes-214102` | `interconnect (coax_rg6)` | Televés 214102 | — | 0.95 € (Didàctic — Estimació didàctica de referència d'aula (€/m)) | [Enllaç](https://televes.com/downloadfile/PSH01231003_0_Espanol_789056.pdf/214102_es_ES_product_sheet_PSH01231003.pdf) |
| `ikusi-cci-175` | `interconnect (coax_rg6)` | Ikusi 2522 | — | 0.90 € (Didàctic — Estimació didàctica de referència d'aula (€/m)) | [Enllaç](https://www.ikusi.tv/sites/default/files/Catalogue_Ikusi_Multimedia_2017_web.pdf) |

## 2. Models didàctics de referència i frontera RITS

| ID | Família | Referència | Descripció funcional | Preu didàctic |
| --- | --- | --- | --- | --- |
| `did-mono-uhf48` | `monocanal` | DID-MONO-UHF48 | Mòdul monocanal didàctic explícit per a C21–48 amb paràmetres complets de desmescla i autòmescla Z (guany 28..48 dB, sortida màx. 116 dBµV, 24 Vcc / 150 mA). | 95.00 € (Didàctic — Tarifa didàctica interna d'aula) |
| `did-mono-sel52` | `monocanal` | DID-MONO-SEL52 | Mòdul monocanal didàctic d’alta selectivitat amb sortida màxima de fitxa de 112,0 dBµV (< 113 dBµV del límit ICT), útil per verificar el compliment del límit del fabricant. | 105.00 € (Didàctic — Tarifa didàctica interna d'aula) |
| `did-load-iec` | `passive (load_75ohm)` | DID-LOAD-IEC | Càrrega de 75 Ω amb clavilla IEC mascle de 9,5 mm per tancar les preses IEC lliures dels busos dels mòduls Alcad 905-ZG. Element didàctic: no s’ha pogut verificar el codi comercial d’Alcad. | 2.00 € (Didàctic — Tarifa didàctica interna d'aula) |
| `did-att-06` | `passive (attenuator_fixed)` | DID-ATT-06 | Atenuador fix didàctic de 6,0 dB amb connectors F femella en entrada i sortida i pas de CC. | 9.00 € (Didàctic — Tarifa didàctica interna d'aula) |
| `did-att-10` | `passive (attenuator_fixed)` | DID-ATT-10 | Atenuador fix didàctic de 10,0 dB amb connectors F femella en entrada i sortida i pas de CC. | 9.50 € (Didàctic — Tarifa didàctica interna d'aula) |
| `rits-dist-out` | `distribution_exit (rits_output)` | RITS-DIST-OUT | Inici de la xarxa de distribució al RITS: tub corrugat que baixa per la canalització principal. Hi entren els dos cables coaxials que exigeix l’ICT (xarxes de distribució i dispersió per duplicat, RD 346/2011, annex I): cable 1 amb MATV + SAT1 i cable 2 amb MATV + SAT2. | 0.00 € (Didàctic — Punt lògic de frontera RITS (sense cost)) |
| `did-flt-lte48` | `passive (filter_lte)` | DID-FLT-LTE48 | Filtre didàctic de banda de pas 470–694 MHz (1 dB de pèrdua) amb rebuig de 30 dB per sobre de 694 MHz i pas de CC, per practicar l’efecte de les interferències LTE/5G. | 10.00 € (Didàctic — Tarifa didàctica interna d'aula) |
| `did-att-03` | `passive (attenuator_fixed)` | DID-ATT-03 | Atenuador fix didàctic de 3,0 dB amb connectors F femella en entrada i sortida i pas de CC. | 8.50 € (Didàctic — Tarifa didàctica interna d'aula) |
| `did-att-12` | `passive (attenuator_fixed)` | DID-ATT-12 | Atenuador fix didàctic de 12,0 dB amb connectors F femella en entrada i sortida i pas de CC. | 9.50 € (Didàctic — Tarifa didàctica interna d'aula) |
| `did-att-20` | `passive (attenuator_fixed)` | DID-ATT-20 | Atenuador fix didàctic de 20,0 dB amb connectors F femella en entrada i sortida i pas de CC. | 10.00 € (Didàctic — Tarifa didàctica interna d'aula) |
| `did-carril-modular` | `accessory_power (rack_rail)` | DID-CARRIL | Suport amb carril didàctic de 12 posicions de 38 mm per muntar contigus els mòduls Ikusi SZB, Alcad 905-ZG, Fagor NEXUM i els monocanals didàctics. Cada mòdul s’uneix només amb ponts Z de la seva família. | 15.00 € (Didàctic — Tarifa didàctica interna d'aula) |
| `did-pont-pwr` | `interconnect (bridge_dc)` | DID-PONT-PWR | Pont curt que porta els +24 Vcc del connector PWR d'un equip al del mòdul veí del bastidor (cadena d'alimentació). | 1.50 € (Didàctic — Tarifa didàctica interna d'aula) |
| `did-psu-24v-300` | `accessory_power (power_supply)` | DID-PSU-24V-300 | Font d’alimentació didàctica limitada a 24 Vcc / 300 mA per verificar condicions de sobrecàrrega de corrent en el bus CC. | 38.00 € (Didàctic — Tarifa didàctica interna d'aula) |
| `did-pont-z` | `interconnect (bridge_z)` | DID-PONT-Z | Pont Z didàctic compatible exclusivament amb mòduls monocanal de família DID_Z (pèrdua 0,2 dB per salt). | 3.50 € (Didàctic — Tarifa didàctica interna d'aula) |

## 3. Taula explícita de camps desconeguts (`unknownFields`) i valors didàctics

| ID equip | Fabricant i model | Camp | Valor didàctic aplicat | Unitat | Motiu / referència documental |
| --- | --- | --- | --- | --- | --- |
| `alcad-neo-042` | Alcad 9000200 | `dimensionsMm` | — | mm | El Catálogo-Tarifa Alcad 2025–2026 no indica les dimensions de l’antena. |
| `alcad-neo-042` | Alcad 9000200 | `frontToBackRatioDb` | 20 | dB | La relació davant/darrere (D/A) no figura a la taula del Catálogo-Tarifa Alcad 2025–2026 (p. 168); es declara valor didàctic de referència. |
| `ikusi-hdt694v` | Ikusi 1812 | `dimensionsMm` | — | mm | El catàleg Ikusi 2017 (p. 10) només dona la longitud (1050 mm); falten l’amplada i la profunditat. |
| `ikusi-hdt694v` | Ikusi 1812 | `gainDbi` | 17 dBi (literal fitxa: 17 dB) | dBi | El catàleg Ikusi Multimedia 2017 (p. 10) expressa el guany en «17 dB» sense especificar dBi vs dBd; al simulador es tracta com a 17 dBi. |
| `televes-149922-off` | Televés 149922 | `gainDbi` | Mode passiu OFF (17 dBi fix) | dBi | El mode actiu automàtic BOSS ON (42 dBi) no se simula dinàmicament en Fase 1; el model representa el funcionament en mode passiu OFF. |
| `televes-1201` | Televés 1201 | `serviceBand` | sense senyal TDT | — | El simulador només genera els múltiplexos TDT de la pràctica: aquesta antena no en capta cap. Es pot muntar i cablejar per practicar la capçalera completa. |
| `televes-1050` | Televés 1050 | `serviceBand` | sense senyal TDT | — | El simulador només genera els múltiplexos TDT de la pràctica: aquesta antena no en capta cap. Es pot muntar i cablejar per practicar la capçalera completa. |
| `iskra-dab-fm-f` | Iskra DAB+FM F | `dimensionsMm` | — | mm | La documentació d’Iskra consultada no indica les dimensions. |
| `iskra-dab-fm-f` | Iskra DAB+FM F | `serviceBand` | sense senyal TDT | — | El simulador només genera els múltiplexos TDT de la pràctica: aquesta antena no en capta cap. Es pot muntar i cablejar per practicar la capçalera completa. |
| `iskra-dab-fm-f` | Iskra DAB+FM F | `freqRangeMhz` | 87,5–240 | MHz | La pàgina del fabricant indica les bandes FM i DAB+ sense límits numèrics; es prenen els límits habituals de la FM i de la banda III. |
| `iskra-dab-fm-f` | Iskra DAB+FM F | `price` | 45 | € | Televés no té cap antena combinada FM + DAB al catàleg; es fa servir aquest model d’Iskra amb preu didàctic. |
| `televes-7903-7475` | Televés 7903 | `serviceBand` | sense senyal TDT | — | El simulador només genera els múltiplexos TDT de la pràctica: aquesta antena no en capta cap. Es pot muntar i cablejar per practicar la capçalera completa. |
| `televes-7903-7475` | Televés 7903 | `powerSpecs` | 90 mA pel coaxial | mA | L’LNB s’alimenta pel mateix coaxial (13/18 V des del mòdul FI 508012); el simulador no calcula aquesta telealimentació. |
| `televes-7903-7475` | Televés 7903 | `dimensionsMm.depth` | 600 | mm | La fitxa no indica la profunditat del conjunt plat + braç de l’LNB; valor orientatiu. |
| `televes-5363` | Televés 5363 | `noiseFigureDb` | 8 | dB | La fitxa consultada de Televés 5363 no detalla la figura de soroll FI en dB; es consigna valor didàctic orientatiu de 8 dB (no emprat al càlcul escalar de Fase 1). |
| `televes-5363` | Televés 5363 | `maxInputDbuv` | 95 | dBµV | El resum tècnic de Televés 5363 no publica el límit d’entrada màxim; s’assigna llindar didàctic orientatiu de 95 dBµV. |
| `televes-562521` | Televés 562521 | `maxInputDbuv` | 85 | dBµV | La fitxa comercial de Televés 562521 no publica un nivell màxim d’entrada explícit en dBµV; s’aplica llindar didàctic orientatiu de 85 dBµV. |
| `alcad-ca-662` | Alcad 9040132 | `maxInputDbuv` | 85 | dBµV | El resum de fitxa d’Alcad CA-662 no publica el nivell màxim d’entrada en dBµV; es fixa llindar didàctic orientatiu de 85 dBµV. |
| `alcad-ca-360` | Alcad 9040141 | `dimensionsMm` | — | mm | La documentació Alcad consultada no indica les dimensions de l’amplificador. |
| `alcad-ca-360` | Alcad 9040141 | `maxInputDbuv` | 85 | dBµV | El resum de fitxa d’Alcad CA-360 no publica el nivell màxim d’entrada; es declara llindar didàctic orientatiu de 85 dBµV. |
| `ikusi-nbs-604-c48` | Ikusi NBS-604-C48 | `maxInputDbuv` | 85 | dBµV | La fitxa d’Ikusi NBS-604-C48 no especifica el nivell màxim d’entrada; es declara valor didàctic orientatiu de 85 dBµV. |
| `televes-532101` | Televés 532101 | `maxInputDbuv` | 100 | dBµV | El resum tècnic de Televés 532101 no indica explícitament el màxim absolut d’entrada; es declara límit didàctic orientatiu de 100 dBµV. |
| `alcad-cad-804` | Alcad 9040256 | `gainRegulationRangeDb` | 30–80 | dB | Alcad CAD-804 regula automàticament per CAG (entrada 35–95 dBµV → sortida 95–115 dBµV); s’indica finestra dinàmica 30–80 dB. |
| `rover-polar-85140` | Satélite Rover 85140 | `nominalGainDb` | 60 (finestra 15–60) | dB | La fitxa de POLAR 85140 especifica nivells d’entrada (40–108 dBµV) i de sortida (89–109 dBµV) per CAG; s’adopta sostre de guany didàctic de 60 dB. |
| `rover-polar-85140` | Satélite Rover 85140 | `noiseFigureDb` | 7 | dB | Figura de soroll UHF no publicada al resum de POLAR 85140; valor didàctic orientatiu de 7 dB. |
| `fagor-mmtv-evo-100c-d2` | Fagor 35586 | `dimensionsMm` | — | mm | La documentació Fagor consultada no indica les dimensions de la central. |
| `fagor-mmtv-evo-100c-d2` | Fagor 35586 | `maxInputDbuv` | 95 | dBµV | El resum tècnic de Fagor MicroMATV EVO 100 C D2 no indica el nivell màxim absolut d’entrada; es declara valor didàctic de 95 dBµV. |
| `ikusi-one-118` | Ikusi 2845 | `gainRegulationRangeDb` | 25–55 | dB | La fitxa resumida d’Ikusi ONE 118 publica guany commutat 35/55 dB; s’assumeix finestra didàctica d’atenuació de 25–55 dB. |
| `ikusi-one-118` | Ikusi 2845 | `maxInputDbuv` | 95 | dBµV | Nivell màxim d’entrada no detallat al resum d’Ikusi ONE 118; valor didàctic orientatiu de 95 dBµV. |
| `televes-509812` | Televés 509812 | `inputLoopLossDb` | 1.2 | dB | La fitxa TEC05240008 rev. 4 no publica la pèrdua de pas de desmescla en el bus d’entrada Z; s’aplica valor didàctic explícit. Revisat el 2026-12-07: la taula d’especificacions continua sense aquesta dada. |
| `televes-509812` | Televés 509812 | `outputThroughLossDb` | 0.6 | dB | La fitxa TEC05240008 rev. 4 no publica la pèrdua de pas en el bus d’autòmescla de sortida Z; s’aplica valor didàctic explícit. Revisat el 2026-12-07: la taula d’especificacions continua sense aquesta dada. |
| `televes-509812` | Televés 509812 | `maxInputDbuv` | 85 | dBµV | La fitxa declara únicament el nivell màxim de sortida (118 dBµV EN 50083) i no especifica el límit màxim d’entrada per canal. Revisat el 2026-12-07: només afegeix «Corriente max entrada 100 mA» (telealimentació), no el nivell. |
| `televes-509812` | Televés 509812 | `gainStepDb` | 0.5 | dB | Pas d’ajust didàctic de la interfície per a la regulació continua de 0..30 dB. |
| `ikusi-szb-148` | Ikusi 2246 | `outputThroughLossDb` | 0.8 | dB | El catàleg Ikusi Multimedia 2017 (p. 32) no detalla la pèrdua de pas de sortida Z; s’aplica valor didàctic de 0,8 dB. |
| `ikusi-szb-148` | Ikusi 2246 | `maxInputDbuv` | 85 | dBµV | El catàleg només declara el nivell màxim de sortida (EN 50083-3 / IMD) i no el límit màxim d’entrada per canal. |
| `ikusi-szb-550` | Ikusi 2260 | `noiseFigureDb` | 9 | dB | Les fitxes consultades només diuen «baixa figura de soroll»; s’usa el valor del SZB-148 (9 dB). |
| `ikusi-szb-550` | Ikusi 2260 | `inputLoopLossDb` | 3.5 | dB | Les fitxes no donen la pèrdua de desmescla Z d’entrada; s’usa la del SZB-148 (3,5 dB). |
| `ikusi-szb-550` | Ikusi 2260 | `dimensionsMm` | 190 x 38 x 87 | mm | Sense mides oficials; mateix format SZB que el SZB-148 (les fotos ho confirmen). |
| `ikusi-szb-550` | Ikusi 2260 | `channelBandwidthMhz` | 8 | MHz | El filtre és ajustable d’1 a 4 canals (8/16/24/32 MHz); el simulador el modela com a monocanal de 8 MHz. |
| `alcad-zg-421` | Alcad 9050039 | `gainRegulationRangeDb` | 30–50 | dB | La fitxa Alcad no publica el marge de regulació; la imatge del frontal mostra un regulador 0 … −20 dB, que es modela com a 30–50 dB de guany. |
| `alcad-zg-421` | Alcad 9050039 | `maxOutputDbuv` | 115 | dBµV | La fitxa Alcad només diu «High gain and output level» sense xifra; s’aplica un valor didàctic. |
| `alcad-zg-421` | Alcad 9050039 | `noiseFigureDb` | 9 | dB | La fitxa Alcad no publica la figura de soroll; valor didàctic típic d’un monocanal de cavitats. |
| `alcad-zg-421` | Alcad 9050039 | `maxInputDbuv` | 85 | dBµV | La fitxa Alcad no indica el nivell màxim d’entrada. |
| `alcad-zg-421` | Alcad 9050039 | `inputLoopLossDb` | 1.5 | dB | La fitxa Alcad no quantifica la pèrdua del pas de desmescla d’entrada. |
| `alcad-zg-421` | Alcad 9050039 | `outputThroughLossDb` | 1 | dB | La fitxa Alcad no quantifica la pèrdua del pas d’automescla de sortida. |
| `alcad-zg-421` | Alcad 9050039 | `powerSpecs` | 24 Vcc / 150 mA | Vdc / mA | El frontal indica +24 V però la fitxa no publica el consum; s’aplica 150 mA didàctic. |
| `alcad-zg-421` | Alcad 9050039 | `dimensionsMm` | — | mm | La fitxa de producte Alcad no inclou les dimensions del mòdul. |
| `alcad-zg-421` | Alcad 9050039 | `ports` | IEC femella 9,5 mm | — | La fitxa no indica el tipus de connector; a la foto del frontal 905-ZG les entrades i sortides són preses IEC (anella moletejada, sense rosca), no F. Els ponts de mescla són tubs en U amb clavilla IEC. |
| `fagor-nex-645` | Fagor 34121xx | `inputLoopLossDb` | 1.5 | dB | El catàleg Fagor (p. 41) no quantifica la pèrdua del pas de desmescla d’entrada. |
| `fagor-nex-645` | Fagor 34121xx | `outputThroughLossDb` | 1 | dB | El catàleg Fagor (p. 41) no quantifica la pèrdua del pas d’automescla de sortida. |
| `fagor-nex-645` | Fagor 34121xx | `dimensionsMm` | 195 x 70 x 32 (embalatge) | mm | El catàleg només dona les dimensions de l’embalatge (195 × 70 × 32 mm), no les del mòdul. |
| `fagor-nex-645` | Fagor 34121xx | `price` | 95 | € | El catàleg Fagor no inclou tarifa; s’aplica una estimació didàctica. |
| `fagor-pmd-ffn` | Fagor 84034 | `bridgeInsertionLossDb` | 0.2 | dB | El catàleg de Fagor no publica la pèrdua del pont; es modela 0,2 dB per salt com els altres ponts. |
| `fagor-pmd-ffn` | Fagor 84034 | `dimensionsMm` | — | mm | El catàleg d’accessoris de Fagor (p. 101) només indica el pas del pont (40 mm). |
| `fagor-pmd-ffn` | Fagor 84034 | `freqRangeMhz` | 5–862 | MHz | El catàleg no indica la banda del pont; s’assumeix la banda terrestre dels mòduls NEXUM. |
| `ikusi-2250` | Ikusi 2250 | `dimensionsMm` | — | mm | La fitxa del distribuïdor dona mides sense unitats; no es consignen fins a tenir la fitxa oficial d’Ikusi. |
| `fagor-sps-523` | Fagor 69523 | `dimensionsMm` | — | mm | El manual de la SPS 523 no inclou les dimensions. |
| `fagor-sps-523` | Fagor 69523 | `price` | 120 | € | No s’ha trobat tarifa oficial de Fagor; s’aplica una estimació didàctica. |
| `televes-509012` | Televés 509012 | `inputLoopLossDb` | 1.2 | dB | La fitxa no publica la pèrdua de pas del bus Z d’entrada; s’aplica el mateix valor didàctic que el mòdul UHF 509812. |
| `televes-509012` | Televés 509012 | `outputThroughLossDb` | 0.6 | dB | La fitxa no publica la pèrdua de pas del bus Z de sortida; s’aplica el mateix valor didàctic que el mòdul UHF 509812. |
| `televes-509012` | Televés 509012 | `serviceBand` | sense senyal TDT | — | El simulador només genera múltiplexos TDT: aquest mòdul no amplifica cap canal de la pràctica, però consumeix corrent de la font i manté la continuïtat dels busos Z. |
| `televes-508312` | Televés 508312 | `inputLoopLossDb` | 1.2 | dB | La fitxa no publica la pèrdua de pas del bus Z d’entrada; s’aplica el mateix valor didàctic que el mòdul UHF 509812. |
| `televes-508312` | Televés 508312 | `outputThroughLossDb` | 0.6 | dB | La fitxa no publica la pèrdua de pas del bus Z de sortida; s’aplica el mateix valor didàctic que el mòdul UHF 509812. |
| `televes-508312` | Televés 508312 | `serviceBand` | sense senyal TDT | — | El simulador només genera múltiplexos TDT: aquest mòdul no amplifica cap canal de la pràctica, però consumeix corrent de la font i manté la continuïtat dels busos Z. |
| `televes-508012` | Televés 508012 | `inputLoopLossDb` | 1.2 | dB | La fitxa no publica la pèrdua de pas del bus Z d’entrada; s’aplica el mateix valor didàctic que el mòdul UHF 509812. |
| `televes-508012` | Televés 508012 | `outputThroughLossDb` | 0.6 | dB | La fitxa no publica la pèrdua de pas del bus Z de sortida; s’aplica el mateix valor didàctic que el mòdul UHF 509812. |
| `televes-508012` | Televés 508012 | `serviceBand` | sense senyal TDT | — | El simulador només genera múltiplexos TDT: aquest mòdul no amplifica cap canal de la pràctica, però consumeix corrent de la font i manté la continuïtat dels busos Z. |
| `alcad-av-315` | Alcad 9090033 | `dimensionsMm` | — | mm | El Catálogo-Tarifa Alcad 2025–2026 (p. 190) no indica les dimensions. |
| `alcad-av-315` | Alcad 9090033 | `insertionLossDb` | 0 | dB | La taula de tarifa Alcad 2025–2026 (p. 190) indica el rang 0–18 dB sense pèrdua residual separada a 0 dB. |
| `televes-4061` | Televés 4061 | `freqRangeMhz` | 5–2400 | MHz | Marges de banda no consignats en el resum de TEC05250030 rev. 1; es declara banda coaxial estàndard 5–2400 MHz. |
| `alcad-rc-110` | Alcad 9080019 | `dimensionsMm` | — | mm | El Catálogo-Tarifa Alcad 2025–2026 (p. 190) no indica les dimensions. |
| `alcad-rc-110` | Alcad 9080019 | `freqRangeMhz` | 5–2400 | MHz | La taula de tarifa Alcad (p. 190) no detalla banda de freqüència específica per a RC-110; s’assumeix rang coaxial estàndard 5–2400 MHz. |
| `televes-543503` | Televés 543503 | `dimensionsMm` | — | mm | La fitxa TEC09210119 consultada no transcriu les dimensions; pendent de la fitxa de producte PSH01232171. |
| `ikusi-v-2t` | Ikusi 1408 | `dimensionsMm` | — | mm | El catàleg Ikusi 2017 (p. 93) no indica les dimensions. |
| `ikusi-v-2t` | Ikusi 1408 | `freqRangeMhz` | 47–862 | MHz | Banda exacta del repartidor V-2T no transcrita en el resum de p. 93; s’assumeix banda de TV terrestre 47–862 MHz. |
| `televes-403201` | Televés 403201 | `price` | 12 | € | La pàgina de producte de Televés no publica el preu; s’aplica una estimació didàctica. |
| `televes-403220` | Televés 403220 | `dcPass` | No | boolean | La taula de la pàgina no té fila de pas de CC; es modela sense pas de CC (a diferència del 403201). |
| `televes-403220` | Televés 403220 | `price` | 15 | € | La pàgina de producte de Televés no publica el preu; s’aplica una estimació didàctica. |
| `fagor-fat-010` | Fagor 85041 | `dimensionsMm` | — | mm | El catàleg d’accessoris de Fagor (p. 100) no indica les dimensions de l’atenuador. |
| `fagor-fat-010` | Fagor 85041 | `price` | 6.5 | € | El catàleg d’accessoris de Fagor no inclou tarifa; s’aplica una estimació didàctica. |
| `fagor-cx-75f` | Fagor 84011 | `freqRangeMhz` | 5–2400 | MHz | El catàleg de Fagor no indica la banda de la càrrega; s’assumeix el rang coaxial estàndard. |
| `fagor-cx-75f` | Fagor 84011 | `dimensionsMm` | — | mm | El catàleg d’accessoris de Fagor (p. 101) no indica les dimensions de la càrrega. |
| `televes-5239` | Televés 5239 | `rackSpec.slots` | 16 | posicions de 35 mm | La fitxa no declara el nombre de mòduls; es dedueix de l’amplada útil (565 mm / 35 mm per mòdul T12 ≈ 16 posicions). |
| `did-pont-pwr` | DIDÀCTIC DID-PONT-PWR | `reference` | DID-PONT-PWR | — | No s’ha localitzat una fitxa oficial del pont d’alimentació entre mòduls T12; es modela com a accessori didàctic. |
| `alcad-as-125` | Alcad 9050083 | `dimensionsMm` | — | mm | El Catálogo-Tarifa Alcad 2025–2026 (p. 182) no indica les dimensions de la font. |
| `televes-5074` | Televés 5074 | `bridgeInsertionLossDb` | 0.2 | dB | La fitxa TEC06230262 rev. 1 no quantifica la pèrdua d’inserció del pont en U; es modela 0,2 dB per salt com a referència didàctica. |
| `ikusi-pzb-453` | Ikusi 2247 | `dimensionsMm` | — | mm | El catàleg Ikusi 2017 (p. 33) només dona el pas del pont (45,3 mm). |
| `ikusi-pzb-453` | Ikusi 2247 | `bridgeInsertionLossDb` | 0.2 | dB | El catàleg Ikusi 2017 (p. 33) no especifica la pèrdua d’inserció del pont PZB-453; es modela 0,2 dB per salt. |
| `alcad-pz-010` | Alcad 9050102 | `dimensionsMm` | — | mm | El Catálogo-Tarifa Alcad 2025–2026 (p. 183) no indica les dimensions del pont. |
| `alcad-pz-010` | Alcad 9050102 | `bridgeInsertionLossDb` | 0.2 | dB | El Catálogo-Tarifa Alcad 2025–2026 (p. 183) no publica pèrdua d’inserció del pont PZ-010; s’aplica 0,2 dB didàctic. |
| `ikusi-cci-175` | Ikusi 2522 | `coaxAttenuationDbPer100m.2150` | 28 | dB/100 m a 2150 MHz | El catàleg Ikusi 2017 (p. 92) només publica l’atenuació fins a 862 MHz; el punt de 2150 MHz s’estima amb el valor típic d’un RG-6 de 17 dB/100 m a 862 MHz (≈ 28 dB/100 m). |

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

### `alcad-neo-042` — Alcad 9000200

- **Fitxa / catàleg PDF:** https://www.alcadelectronics.com/uploads/archivos/CATALOGO_TARIFA_ALCAD_ES.pdf

| Camp | Valor | Unitat | Document | Revisió | Ubicació | Data consulta | URL |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `freqRangeMhz` | 470–694 | MHz (C21–48) | `CATALOGO_TARIFA_ALCAD_ES` | 2025–2026 | p. 168 (filtre LTE700 integrat) | 2026-12-04 | [Font](https://www.alcadelectronics.com/uploads/archivos/CATALOGO_TARIFA_ALCAD_ES.pdf) |
| `gainDbi` | 16 | dBi | `CATALOGO_TARIFA_ALCAD_ES` | 2025–2026 | p. 168 (taula de característiques) | 2026-12-04 | [Font](https://www.alcadelectronics.com/uploads/archivos/CATALOGO_TARIFA_ALCAD_ES.pdf) |
| `price` | 69.4 | EUR (PVP IVA excl.) | `CATALOGO_TARIFA_ALCAD_ES` | 2025–2026 | p. 168 i p. 203 (Cód. 9000200) | 2026-12-04 | [Font](https://www.alcadelectronics.com/uploads/archivos/CATALOGO_TARIFA_ALCAD_ES.pdf) |

### `ikusi-hdt694v` — Ikusi 1812

- **Fitxa / catàleg PDF:** https://www.ikusi.tv/sites/default/files/Catalogue_Ikusi_Multimedia_2017_web.pdf

| Camp | Valor | Unitat | Document | Revisió | Ubicació | Data consulta | URL |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `freqRangeMhz` | 470–694 | MHz (C21–48) | `Catalogue Ikusi Multimedia 2017` | 2017 | p. 10 (PDF p. 12) | 2026-12-04 | [Font](https://www.ikusi.tv/sites/default/files/Catalogue_Ikusi_Multimedia_2017_web.pdf) |
| `gainDbi` | 17 dB (tractat com a 17 dBi) (El catàleg indica literalment «17 dB»; al simulador es tracta com a 17 dBi.) | dBi | `Catalogue Ikusi Multimedia 2017` | 2017 | p. 10 (PDF p. 12) | 2026-12-04 | [Font](https://www.ikusi.tv/sites/default/files/Catalogue_Ikusi_Multimedia_2017_web.pdf) |
| `frontToBackRatioDb` | >=20 | dB | `Catalogue Ikusi Multimedia 2017` | 2017 | p. 10 (PDF p. 12) | 2026-12-04 | [Font](https://www.ikusi.tv/sites/default/files/Catalogue_Ikusi_Multimedia_2017_web.pdf) |
| `dimensionsMm.width` | 1050 | mm | `Catalogue Ikusi Multimedia 2017` | 2017 | p. 10 (PDF p. 12) | 2026-12-04 | [Font](https://www.ikusi.tv/sites/default/files/Catalogue_Ikusi_Multimedia_2017_web.pdf) |

### `televes-149922-off` — Televés 149922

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

### `televes-7903-7475` — Televés 7903

- **Fitxa / catàleg PDF:** https://www.televes.com/me/7903xx-qsd85-qsd85-aluminium-offset-dishes-85x95cm.html
- **Dimensions:** 850 × 955 × 600 mm

| Camp | Valor | Unitat | Document | Revisió | Ubicació | Data consulta | URL |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `gainDbi` | 39.5 (Banda 10,7–12,75 GHz; angle offset 27,2°; F/D 0,6) | dBi a 11,75 GHz | `QSD85 7903xx` | — | Taula d’especificacions de la pàgina de producte | 2026-12-05 | [Font](https://www.televes.com/me/7903xx-qsd85-qsd85-aluminium-offset-dishes-85x95cm.html) |
| `dimensionsMm` | 850 x 955 | mm (plat) | `QSD85 7903xx` | — | Taula d’especificacions de la pàgina de producte | 2026-12-05 | [Font](https://www.televes.com/me/7903xx-qsd85-qsd85-aluminium-offset-dishes-85x95cm.html) |
| `noiseFigureDb` | 0.3 (Oscil·lador local 9,75 GHz (sense to 22 kHz) / 10,6 GHz (amb to)) | dB (LNB) | `LNB single 7475` | — | Taula d’especificacions de la pàgina de producte | 2026-12-05 | [Font](https://www.televes.com/en/lnb-single-single-lnb-offset-universal-1-output-hh-vh-hl-vl.html) |

### `televes-5363` — Televés 5363

- **Fitxa / catàleg PDF:** https://www.televes.com/global/5363-minikom-f-broadband-multiband-amplifier-2-inputs-vhf-uhf-sat.html
- **Dimensions:** 185 × 114 × 64 mm

| Camp | Valor | Unitat | Document | Revisió | Ubicació | Data consulta | URL |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `freqRangeMhz` | 47–862 (MATV passiu) / 950–2150 (FI SAT) | MHz | `EV45 · 5363` | MiniKom F | Fitxa tècnica Televés Ref. 5363 | 2026-12-06 | [Font](https://www.televes.com/global/5363-minikom-f-broadband-multiband-amplifier-2-inputs-vhf-uhf-sat.html) |
| `nominalGainDb` | 39 / 48 (FI SAT, reg. 0–30 dB, eq. 0–15 dB) | dB | `EV45 · 5363` | MiniKom F | Taula de característiques tècniques FI | 2026-12-06 | [Font](https://www.televes.com/global/5363-minikom-f-broadband-multiband-amplifier-2-inputs-vhf-uhf-sat.html) |
| `insertionLossDb` | 1.5 | dB (pèrdua de pas MATV 47–862 MHz) | `EV45 · 5363` | MiniKom F | Pas passiu terrestre | 2026-12-06 | [Font](https://www.televes.com/global/5363-minikom-f-broadband-multiband-amplifier-2-inputs-vhf-uhf-sat.html) |
| `maxOutputDbuv` | >122 (DIN VDE0855/12) | dBµV | `EV45 · 5363` | MiniKom F | Nivell de sortida FI SAT | 2026-12-06 | [Font](https://www.televes.com/global/5363-minikom-f-broadband-multiband-amplifier-2-inputs-vhf-uhf-sat.html) |
| `dimensionsMm` | 185 x 114 x 64 | mm · 196–254 V~ integrada · LNB 12 V 300/500 mA | `EV45 · 5363` | MiniKom F | Especificacions mecàniques i alimentació | 2026-12-06 | [Font](https://www.televes.com/global/5363-minikom-f-broadband-multiband-amplifier-2-inputs-vhf-uhf-sat.html) |

### `televes-562521` — Televés 562521

- **Fitxa / catàleg PDF:** https://www.televes.com/uk/562521-minikom-easyf-broadband-multiband-amplifier.html
- **Dimensions:** 103 × 103 × 50 mm

| Camp | Valor | Unitat | Document | Revisió | Ubicació | Data consulta | URL |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `freqRangeMhz` | 470–694 (UHF LTE700) / 88–108 (FM) / 174–400 (VHF) | MHz | `MiniKom 562521` | LTE700/5G | Fitxa tècnica Televés 562521 | 2026-12-06 | [Font](https://www.televes.com/uk/562521-minikom-easyf-broadband-multiband-amplifier.html) |
| `nominalGainDb` | 36 alta / 26 baixa (reg. 0–20 dB → 6–36 dB UHF) | dB | `MiniKom 562521` | LTE700/5G | Amplificació separada UHF | 2026-12-06 | [Font](https://www.televes.com/uk/562521-minikom-easyf-broadband-multiband-amplifier.html) |
| `maxOutputDbuv` | 116 (DIN45004B UHF) | dBµV | `MiniKom 562521` | LTE700/5G | Nivell de sortida UHF | 2026-12-06 | [Font](https://www.televes.com/uk/562521-minikom-easyf-broadband-multiband-amplifier.html) |
| `noiseFigureDb` | 7 | dB (UHF) | `MiniKom 562521` | LTE700/5G | Figura de soroll UHF | 2026-12-06 | [Font](https://www.televes.com/uk/562521-minikom-easyf-broadband-multiband-amplifier.html) |
| `dimensionsMm` | 103 x 103 x 50 | mm · previs 12 Vdc / 200 mA | `MiniKom 562521` | LTE700/5G | Característiques mecàniques | 2026-12-06 | [Font](https://www.televes.com/uk/562521-minikom-easyf-broadband-multiband-amplifier.html) |

### `alcad-ca-662` — Alcad 9040132

- **Fitxa / catàleg PDF:** https://alcadelectronics.com/uploads/archivos/9040132i.pdf
- **Dimensions:** 156 × 139 × 36 mm

| Camp | Valor | Unitat | Document | Revisió | Ubicació | Data consulta | URL |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `freqRangeMhz` | 470–694 (LTE700) | MHz | `9040132i · CA-662` | Everest | Fitxa tècnica Alcad CA-662 | 2026-12-06 | [Font](https://alcadelectronics.com/en/product/amplifier-uhf-uhf-biii-bi-fm-lte700-9040132) |
| `nominalGainDb` | 45 / 30 ±1.0 (reg. 16 dB UHF) | dB | `9040132i · CA-662` | Everest | Manual tècnic 9040132i.pdf | 2026-12-06 | [Font](https://alcadelectronics.com/uploads/archivos/9040132i.pdf) |
| `maxOutputDbuv` | 117 (DIN 45004B) | dBµV | `9040132i · CA-662` | Everest | Manual tècnic 9040132i.pdf | 2026-12-06 | [Font](https://alcadelectronics.com/uploads/archivos/9040132i.pdf) |
| `noiseFigureDb` | 8 ±1.0 (UHF) | dB | `9040132i · CA-662` | Everest | Manual tècnic 9040132i.pdf | 2026-12-06 | [Font](https://alcadelectronics.com/uploads/archivos/9040132i.pdf) |
| `dimensionsMm` | 156 x 139 x 36 | mm | `9040132i · CA-662` | Everest | Especificacions mecàniques | 2026-12-06 | [Font](https://alcadelectronics.com/en/product/amplifier-uhf-uhf-biii-bi-fm-lte700-9040132) |

### `alcad-ca-360` — Alcad 9040141

- **Fitxa / catàleg PDF:** https://alcadelectronics.com/uploads/archivos/9040141i.pdf

| Camp | Valor | Unitat | Document | Revisió | Ubicació | Data consulta | URL |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `freqRangeMhz` | 470–694 (LTE700) | MHz | `9040141i · CA-360` | Serie 904 | Fitxa tècnica Alcad CA-360 | 2026-12-06 | [Font](https://alcadelectronics.com/en/product/amp-uhf-uhf-vhf-fm-2-outputs-lte700-9040141) |
| `nominalGainDb` | 42 ±1.0 (reg. 20 dB → 22–42 dB UHF) | dB | `9040141i · CA-360` | Serie 904 | Manual tècnic 9040141i.pdf | 2026-12-06 | [Font](https://alcadelectronics.com/uploads/archivos/9040141i.pdf) |
| `maxOutputDbuv` | 2 x 110 (DIN 45004B) | dBµV | `9040141i · CA-360` | Serie 904 | Manual tècnic 9040141i.pdf | 2026-12-06 | [Font](https://alcadelectronics.com/uploads/archivos/9040141i.pdf) |
| `noiseFigureDb` | 6 ±1.5 (UHF) | dB | `9040141i · CA-360` | Serie 904 | Manual tècnic 9040141i.pdf | 2026-12-06 | [Font](https://alcadelectronics.com/uploads/archivos/9040141i.pdf) |

### `ikusi-nbs-604-c48` — Ikusi NBS-604-C48

- **Fitxa / catàleg PDF:** https://www.ikusi.tv/
- **Dimensions:** 230 × 145 × 45 mm

| Camp | Valor | Unitat | Document | Revisió | Ubicació | Data consulta | URL |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `freqRangeMhz` | 470–694 (C48 UHF) / 45–112 (BI-FM) / 174–240 (BIII-DAB) | MHz | `NBS-604-C48` | C48 LTE700 | Fitxa tècnica Ikusi NBS-604-C48 | 2026-12-06 | [Font](https://www.ikusi.tv/) |
| `nominalGainDb` | 39 (reg. 0–18 dB → 21–39 dB UHF) | dB | `NBS-604-C48` | C48 LTE700 | Característiques RF UHF | 2026-12-06 | [Font](https://www.ikusi.tv/) |
| `maxOutputDbuv` | 112 (DIN 45004B IMD −60 dB) | dBµV | `NBS-604-C48` | C48 LTE700 | Nivell màxim de sortida | 2026-12-06 | [Font](https://www.ikusi.tv/) |
| `noiseFigureDb` | 8 | dB (UHF) | `NBS-604-C48` | C48 LTE700 | Figura de soroll UHF · dimensions 230 × 145 × 45 mm | 2026-12-06 | [Font](https://www.ikusi.tv/) |

### `televes-532101` — Televés 532101

- **Fitxa / catàleg PDF:** https://www.televes.com/en/532101-avant-x-basic-programmable-multiband-amplifier-for-terrestrial-signals.html
- **Dimensions:** 225 × 120 × 55 mm

| Camp | Valor | Unitat | Document | Revisió | Ubicació | Data consulta | URL |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `filterCount` | 32 filtres digitals (selectivitat >65 dB) | filtres | `Avant X Basic · 532101` | AutoLTE | Fitxa tècnica oficial Televés Ref. 532101 | 2026-12-06 | [Font](https://www.televes.com/en/532101-avant-x-basic-programmable-multiband-amplifier-for-terrestrial-signals.html) |
| `nominalGainDb` | 75 (reg. 0–25 dB + CAG) | dB (UHF) | `Avant X Basic · 532101` | AutoLTE | Guany i regulació UHF | 2026-12-06 | [Font](https://www.televes.com/en/532101-avant-x-basic-programmable-multiband-amplifier-for-terrestrial-signals.html) |
| `targetOutputRangeDbuv` | 90–115 (pendent 0–5 dB) | dBµV | `Avant X Basic · 532101` | AutoLTE | Nivell de sortida programable UHF | 2026-12-06 | [Font](https://www.televes.com/en/532101-avant-x-basic-programmable-multiband-amplifier-for-terrestrial-signals.html) |
| `maxOutputDbuv` | 122 (DIN 45004B) | dBµV | `Avant X Basic · 532101` | AutoLTE | Sortida màxima UHF | 2026-12-06 | [Font](https://www.televes.com/en/532101-avant-x-basic-programmable-multiband-amplifier-for-terrestrial-signals.html) |
| `noiseFigureDb` | 6 (UHF) | dB | `Avant X Basic · 532101` | AutoLTE | Figura de soroll UHF · dimensions 225 × 120 × 55 mm | 2026-12-06 | [Font](https://www.televes.com/en/532101-avant-x-basic-programmable-multiband-amplifier-for-terrestrial-signals.html) |

### `alcad-cad-804` — Alcad 9040256

- **Fitxa / catàleg PDF:** https://alcadelectronics.com/uploads/archivos/9040256i.pdf
- **Dimensions:** 215 × 218 × 45 mm

| Camp | Valor | Unitat | Document | Revisió | Ubicació | Data consulta | URL |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `filterCount` | 32 filtres digitals LTE700 (470–694 MHz) | filtres | `9040256i · CAD-804` | Mont Blanc | Fitxa tècnica Alcad CAD-804 | 2026-12-06 | [Font](https://alcadelectronics.com/en/product/dig-prog-amp-4xuhf-biii-bi-fm-mont-blanc-9040256) |
| `maxInputDbuv` | 35–95 (UHF / BIII / DAB) | dBµV | `9040256i · CAD-804` | Mont Blanc | Manual tècnic 9040256i.pdf | 2026-12-06 | [Font](https://alcadelectronics.com/uploads/archivos/9040256i.pdf) |
| `nominalGainDb` | 80 | dB (UHF / BIII / DAB) | `9040256i · CAD-804` | Mont Blanc | Manual tècnic 9040256i.pdf | 2026-12-06 | [Font](https://alcadelectronics.com/uploads/archivos/9040256i.pdf) |
| `targetOutputRangeDbuv` | 95–115 (pendent 0–10 dB) | dBµV | `9040256i · CAD-804` | Mont Blanc | Manual tècnic 9040256i.pdf | 2026-12-06 | [Font](https://alcadelectronics.com/uploads/archivos/9040256i.pdf) |
| `maxOutputDbuv` | 120 (IM3 DIN 45004B −60 dBc) · NF < 6 dB | dBµV | `9040256i · CAD-804` | Mont Blanc | Manual tècnic 9040256i.pdf · 215 × 218,4 × 45 mm | 2026-12-06 | [Font](https://alcadelectronics.com/uploads/archivos/9040256i.pdf) |

### `rover-polar-85140` — Satélite Rover 85140

- **Fitxa / catàleg PDF:** https://www.sateliterover.com/
- **Dimensions:** 210 × 150 × 45 mm

| Camp | Valor | Unitat | Document | Revisió | Ubicació | Data consulta | URL |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `filterCount` | 32 filtres digitals (>50 dB selectivitat adjacent · SAW 5G 470–694 MHz) | filtres | `POLAR · 85140` | Digital 5G | Fitxa tècnica Satélite Rover POLAR Ref. 85140 | 2026-12-06 | [Font](https://www.sateliterover.com/) |
| `maxInputDbuv` | 40–108 (UHF / DAB) | dBµV | `POLAR · 85140` | Digital 5G | Marges d’entrada terrestres | 2026-12-06 | [Font](https://www.sateliterover.com/) |
| `targetOutputRangeDbuv` | 89–109 (màx. 2×109 dBµV 6 MUX · pendent 0..−9 dB) | dBµV | `POLAR · 85140` | Digital 5G | Sortides TV / TV+SAT | 2026-12-06 | [Font](https://www.sateliterover.com/) |
| `dimensionsMm` | 210 x 150 x 45 | mm · telealimentació 0/12/24 Vcc 100 mA | `POLAR · 85140` | Digital 5G | Especificacions mecàniques | 2026-12-06 | [Font](https://www.sateliterover.com/) |

### `fagor-mmtv-evo-100c-d2` — Fagor 35586

- **Fitxa / catàleg PDF:** https://www.fagorelectronica.com/

| Camp | Valor | Unitat | Document | Revisió | Ubicació | Data consulta | URL |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `filterCount` | 10 filtres UHF (3 entrades UHF 470–694 MHz D2 + CAG) | filtres | `MMTV EVO 100 C D2 · 35586` | D2 | Catàleg i fitxa tècnica Fagor Electrónica | 2026-12-06 | [Font](https://www.fagorelectronica.com/) |
| `nominalGainDb` | 53 (reg. 30 dB → 23–53 dB UHF) | dB | `MMTV EVO 100 C D2 · 35586` | D2 | Taula d’especificacions RF | 2026-12-06 | [Font](https://www.fagorelectronica.com/) |
| `maxOutputDbuv` | 123 | dBµV | `MMTV EVO 100 C D2 · 35586` | D2 | Nivell màxim de sortida | 2026-12-06 | [Font](https://www.fagorelectronica.com/) |
| `noiseFigureDb` | 6–8 (6 dB en canals optimitzats) | dB (UHF) | `MMTV EVO 100 C D2 · 35586` | D2 | Figura de soroll UHF · previs 12/24 V 50–100 mA | 2026-12-06 | [Font](https://www.fagorelectronica.com/) |

### `ikusi-one-118` — Ikusi 2845

- **Fitxa / catàleg PDF:** https://www.ikusi.tv/
- **Dimensions:** 300 × 250 × 40 mm

| Camp | Valor | Unitat | Document | Revisió | Ubicació | Data consulta | URL |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `filterCount` | 10 filtres sintonitzables (1–5 canals per filtre) | filtres | `ONE 118 · 2845` | C48 LTE700 | Fitxa tècnica oficial Ikusi ONE 118 | 2026-12-06 | [Font](https://www.ikusi.tv/) |
| `nominalGainDb` | 35 / 55 (UHF) | dB | `ONE 118 · 2845` | C48 LTE700 | Guany UHF | 2026-12-06 | [Font](https://www.ikusi.tv/) |
| `maxOutputDbuv` | 118 | dBµV | `ONE 118 · 2845` | C48 LTE700 | Nivell de sortida TV | 2026-12-06 | [Font](https://www.ikusi.tv/) |
| `noiseFigureDb` | <6 (terrestre) | dB | `ONE 118 · 2845` | C48 LTE700 | Figura de soroll · dimensions 300 × 250 × 40 mm | 2026-12-06 | [Font](https://www.ikusi.tv/) |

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

### `ikusi-szb-148` — Ikusi 2246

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
| `ports` | Obligatori 75 Ω als ports lliures | Ω | `Catalogue Ikusi Multimedia 2017` | 2017 | p. 32 (PDF p. 34), nota al peu literal | 2026-12-04 | [Font](https://www.ikusi.tv/sites/default/files/Catalogue_Ikusi_Multimedia_2017_web.pdf) |
| `dimensionsMm` | 190 x 38 x 87 | mm | `Catalogue Ikusi Multimedia 2017` | 2017 | p. 32 (PDF p. 34) | 2026-12-04 | [Font](https://www.ikusi.tv/sites/default/files/Catalogue_Ikusi_Multimedia_2017_web.pdf) |

### `ikusi-szb-550` — Ikusi 2260

- **Fitxa / catàleg PDF:** https://www.kosmosat.gr/pdf/TRIAX®_SZB+550_Data_Sheet_EN.pdf
- **Dimensions:** 38 × 190 × 87 mm

| Camp | Valor | Unitat | Document | Revisió | Ubicació | Data consulta | URL |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `maxOutputDbuv` | 121 (IMD3 −35 dB, típic) (No s’indica el nombre de canals de la prova; es modela com a valor didàctic.) | dBµV | `Fitxa de botiga Orbita Digital · Ikusi SZB+550 (2260)` | web | Taula de característiques | 2026-12-04 | [Font](https://www.orbitadigital.com/en/amplificacion/ampli-monocanal/6986-ikusi-szb550-configurable-uhf-single-channel-amplifier-channels-21-48.html) |
| `gainRegulationRangeDb` | CAG 50 dB · regulació de sortida 30 dB (El simulador no modela el CAG: s’usa guany 50 dB regulable 30 dB (20..50).) | dB | `Fitxa de botiga Orbita Digital · Ikusi SZB+550 (2260)` | web | Taula de característiques | 2026-12-04 | [Font](https://www.orbitadigital.com/en/amplificacion/ampli-monocanal/6986-ikusi-szb550-configurable-uhf-single-channel-amplifier-channels-21-48.html) |
| `maxInputDbuv` | 40–90 | dBµV | `Fitxa de botiga Orbita Digital · Ikusi SZB+550 (2260)` | web | Taula de característiques («Entry level») | 2026-12-04 | [Font](https://www.orbitadigital.com/en/amplificacion/ampli-monocanal/6986-ikusi-szb550-configurable-uhf-single-channel-amplifier-channels-21-48.html) |
| `outputThroughLossDb` | 0.5 | dB | `Fitxa de botiga Orbita Digital · Ikusi SZB+550 (2260)` | web | Taula de característiques («Step losses» a la sortida Z) | 2026-12-04 | [Font](https://www.orbitadigital.com/en/amplificacion/ampli-monocanal/6986-ikusi-szb550-configurable-uhf-single-channel-amplifier-channels-21-48.html) |
| `returnLossZDb` | >10 | dB | `Fitxa de botiga Orbita Digital · Ikusi SZB+550 (2260)` | web | Taula de característiques (sortida Z) | 2026-12-04 | [Font](https://www.orbitadigital.com/en/amplificacion/ampli-monocanal/6986-ikusi-szb550-configurable-uhf-single-channel-amplifier-channels-21-48.html) |
| `powerSpecs` | 24 Vdc / 250 mA (típic) | Vdc / mA | `Fitxa de botiga Orbita Digital · Ikusi SZB+550 (2260)` | web | Taula de característiques | 2026-12-04 | [Font](https://www.orbitadigital.com/en/amplificacion/ampli-monocanal/6986-ikusi-szb550-configurable-uhf-single-channel-amplifier-channels-21-48.html) |
| `price` | 81.68 | EUR (PVP IVA incl.) | `Orbita Digital · ikusi-2260` | web | Fitxa de botiga | 2026-12-04 | [Font](https://www.orbitadigital.com/en/amplificacion/ampli-monocanal/6986-ikusi-szb550-configurable-uhf-single-channel-amplifier-channels-21-48.html) |

### `alcad-zg-421` — Alcad 9050039

- **Fitxa / catàleg PDF:** https://www.alcadelectronics.com/en/product/sheet/858

| Camp | Valor | Unitat | Document | Revisió | Ubicació | Data consulta | URL |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `nominalGainDb` | 50 | dB | `Alcad 905 · ZG-421` | — | Fitxa de producte «Ampli UHF adjacent G=50dB» (Code 9050039) | 2026-12-07 | [Font](https://www.alcadelectronics.com/en/product/sheet/858) |
| `freqRangeMhz` | UHF (canal a la comanda) | MHz | `Alcad 905 · ZG-421` | — | Fitxa de producte, «Description» | 2026-12-07 | [Font](https://www.alcadelectronics.com/en/product/sheet/858) |
| `zBridgeFamily` | Ponts de mescla/desmescla inclosos | — | `Alcad 905 · ZG-421` | — | Fitxa de producte, «Characteristics» | 2026-12-07 | [Font](https://www.alcadelectronics.com/en/product/sheet/858) |
| `price` | 112.15 | EUR (PVP IVA incl.) | `Orbita Digital · alcad-9050039` | — | Fitxa de botiga (EAN 8425988005694) | 2026-12-07 | [Font](https://orbitadigital.com/en/satellite-terrestrial/amplification/8889-alcad-zg-421-ampli-uhf-adjacent-50db.html) |

### `fagor-nex-645` — Fagor 34121xx

- **Fitxa / catàleg PDF:** https://www.fagorelectronica.com/site/assets/files/15850/nex645-33.pdf

| Camp | Valor | Unitat | Document | Revisió | Ubicació | Data consulta | URL |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `freqRangeMhz` | C21…69 (8 MHz) (El simulador limita el canal a C21–48 (TDT després del segon dividend digital).) | MHz | `Catàleg Fagor · Serie NEXUM` | — | p. 41, taula NEX 645 (Ref. 34121…69) | 2026-12-07 | [Font](https://www.fagorelectronica.com/site/assets/files/15850/nex645-33.pdf) |
| `nominalGainDb` | 53 | dB | `Catàleg Fagor · Serie NEXUM` | — | p. 41, taula NEX 645 | 2026-12-07 | [Font](https://www.fagorelectronica.com/site/assets/files/15850/nex645-33.pdf) |
| `gainRegulationRangeDb` | 20 (regulació manual de sortida) | dB | `Catàleg Fagor · Serie NEXUM` | — | p. 41, taula NEX 645 | 2026-12-07 | [Font](https://www.fagorelectronica.com/site/assets/files/15850/nex645-33.pdf) |
| `maxOutputDbuv` | 118 (COFDM, IMD3 −35 dB) / 125 (DIN K) | dBµV | `Catàleg Fagor · Serie NEXUM` | — | p. 41, taula NEX 645 | 2026-12-07 | [Font](https://www.fagorelectronica.com/site/assets/files/15850/nex645-33.pdf) |
| `maxInputDbuv` | 65…95 (rang operatiu) (Es pren el límit superior del rang operatiu d’entrada com a nivell màxim.) | dBµV | `Catàleg Fagor · Serie NEXUM` | — | p. 41, taula NEX 645 | 2026-12-07 | [Font](https://www.fagorelectronica.com/site/assets/files/15850/nex645-33.pdf) |
| `noiseFigureDb` | 11 | dB | `Catàleg Fagor · Serie NEXUM` | — | p. 41, taula NEX 645 | 2026-12-07 | [Font](https://www.fagorelectronica.com/site/assets/files/15850/nex645-33.pdf) |
| `adjacentRejectionDb` | 30 a fc ± 8 MHz / 60 a ± 16 MHz | dB | `Catàleg Fagor · Serie NEXUM` | — | p. 41, selectivitat | 2026-12-07 | [Font](https://www.fagorelectronica.com/site/assets/files/15850/nex645-33.pdf) |
| `returnLossZDb` | 9 | dB | `Catàleg Fagor · Serie NEXUM` | — | p. 41, taula NEX 645 | 2026-12-07 | [Font](https://www.fagorelectronica.com/site/assets/files/15850/nex645-33.pdf) |
| `powerSpecs` | 24 Vcc / 125 mA | Vdc / mA | `Catàleg Fagor · Serie NEXUM` | — | p. 41, taula NEX 645 | 2026-12-07 | [Font](https://www.fagorelectronica.com/site/assets/files/15850/nex645-33.pdf) |

### `fagor-pmd-ffn` — Fagor 84034

- **Fitxa / catàleg PDF:** https://www.fagorelectronica.com/site/assets/files/16297/accesorios.pdf

| Camp | Valor | Unitat | Document | Revisió | Ubicació | Data consulta | URL |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `zBridgeFamily` | Pas 40 mm · Sistema Nexum · F(m)–F(m) 75 Ω | mm | `Catàleg Fagor · Accesorios` | — | p. 101, «Puente mezcla-desmezcla 75 Ω F-F» (Ref. 84034) | 2026-12-07 | [Font](https://www.fagorelectronica.com/site/assets/files/16297/accesorios.pdf) |

### `ikusi-2250` — Ikusi 2250

- **Fitxa / catàleg PDF:** https://www.kosmosat.gr/pdf/TRIAX®_SZB-214_Installation_Guide_EN.pdf

| Camp | Valor | Unitat | Document | Revisió | Ubicació | Data consulta | URL |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `supplyVoltageVdc` | 24 | Vdc | `TRIAX SZB-214 Installation Guide` | — | Especificacions de la font (Ref. 2250) | 2026-12-07 | [Font](https://www.kosmosat.gr/pdf/TRIAX®_SZB-214_Installation_Guide_EN.pdf) |
| `maxOutputCurrentMa` | 4500 (Arrencada suau: +24 Vcc disponibles ~7 s després de connectar a la xarxa.) | mA | `TRIAX SZB-214 Installation Guide` | — | Especificacions de la font (Ref. 2250) | 2026-12-07 | [Font](https://www.kosmosat.gr/pdf/TRIAX®_SZB-214_Installation_Guide_EN.pdf) |
| `price` | 72.27 | EUR (PVP IVA incl.) | `tdtprofesional.com · IKU2250` | — | Fitxa de botiga | 2026-12-07 | [Font](https://tdtprofesional.com/en/24v-power-supply-for-ikusi-szb-mono-channel-headend.html) |

### `fagor-sps-523` — Fagor 69523

- **Fitxa / catàleg PDF:** https://fagorelectronica.com/site/assets/files/15845/sps523-37.pdf

| Camp | Valor | Unitat | Document | Revisió | Ubicació | Data consulta | URL |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `supplyVoltageVdc` | 24 | Vdc | `Manual SPS 523 / 610 / 620` | — | Taula de característiques (Ref. 69523) | 2026-12-07 | [Font](https://fagorelectronica.com/site/assets/files/15845/sps523-37.pdf) |
| `maxOutputCurrentMa` | 2300 | mA | `Manual SPS 523 / 610 / 620` | — | Taula de característiques (2,3 A; 65 W; 195–265 Vca) | 2026-12-07 | [Font](https://fagorelectronica.com/site/assets/files/15845/sps523-37.pdf) |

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

- **Fitxa / catàleg PDF:** https://televes.com/downloadfile/PSH01230621_0_Espanol_1271482.pdf/4005_es_ES_product_sheet_PSH01230621.pdf
- **Dimensions:** 63 × 33 × 22 mm

| Camp | Valor | Unitat | Document | Revisió | Ubicació | Data consulta | URL |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `freqRangeMhz` | 5–2200 (Documentació oficial referenciada: PLA03170214 i PSH01230621.) | MHz | `PSH01230621` | 0 | Fitxa de producte Televés Ref. 4005 | 2026-12-04 | [Font](https://www.televes.com/) |
| `variableAttenuationRangeDb` | 0–20 (inserció mín. <1,5 dB) | dB | `PSH01230621` | 0 | Taula de característiques tècniques | 2026-12-04 | [Font](https://www.televes.com/) |
| `dcPass` | Sí (entrada F femella / sortida F mascle) | boolean | `PSH01230621` | 0 | Taula de característiques tècniques | 2026-12-04 | [Font](https://www.televes.com/) |
| `price` | 13 | EUR (referència històrica maig 2003) | `PLA03170214` | 2003-05 | Tarifa Península Mayo 2003 | 2026-12-04 | [Font](https://www.televes.com/) |
| `dimensionsMm` | 63 x 33 x 22 | mm | `PSH01230621` | 0 | Fitxa de producte Ref. 4005, dades físiques (pes net 89 g) | 2026-12-07 | [Font](https://televes.com/downloadfile/PSH01230621_0_Espanol_1271482.pdf/4005_es_ES_product_sheet_PSH01230621.pdf) |

### `alcad-av-315` — Alcad 9090033

- **Fitxa / catàleg PDF:** https://www.alcadelectronics.com/uploads/archivos/CATALOGO_TARIFA_ALCAD_ES.pdf

| Camp | Valor | Unitat | Document | Revisió | Ubicació | Data consulta | URL |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `freqRangeMhz` | 5–2400 | MHz | `CATALOGO_TARIFA_ALCAD_ES` | 2025–2026 | p. 190 (Cód. 9090033) | 2026-12-04 | [Font](https://www.alcadelectronics.com/uploads/archivos/CATALOGO_TARIFA_ALCAD_ES.pdf) |
| `variableAttenuationRangeDb` | 0–18 | dB | `CATALOGO_TARIFA_ALCAD_ES` | 2025–2026 | p. 190 | 2026-12-04 | [Font](https://www.alcadelectronics.com/uploads/archivos/CATALOGO_TARIFA_ALCAD_ES.pdf) |
| `dcPass` | Sí (F femella entrada/sortida) | boolean | `CATALOGO_TARIFA_ALCAD_ES` | 2025–2026 | p. 190 | 2026-12-04 | [Font](https://www.alcadelectronics.com/uploads/archivos/CATALOGO_TARIFA_ALCAD_ES.pdf) |
| `price` | 19.65 | EUR (PVP IVA excl.) | `CATALOGO_TARIFA_ALCAD_ES` | 2025–2026 | p. 190 | 2026-12-04 | [Font](https://www.alcadelectronics.com/uploads/archivos/CATALOGO_TARIFA_ALCAD_ES.pdf) |

### `televes-4061` — Televés 4061

- **Fitxa / catàleg PDF:** https://www.televes.com/downloadfile/PSH01230625_0_Espanol_1687509.pdf/4061_es_ES_product_sheet_PSH01230625.pdf
- **Dimensions:** 12 × 29 × 12 mm

| Camp | Valor | Unitat | Document | Revisió | Ubicació | Data consulta | URL |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `ports` | 75 Ω / F mascle / bloqueig CC | Ω | `TEC05250030` | 1 | Fitxa tècnica Televés Ref. 4061 | 2026-12-04 | [Font](https://www.televes.com/) |
| `dimensionsMm` | 12 x 29 x 12 | mm | `TEC05250030` | 1 | Especificacions físiques | 2026-12-04 | [Font](https://www.televes.com/) |

### `alcad-rc-110` — Alcad 9080019

- **Fitxa / catàleg PDF:** https://www.alcadelectronics.com/uploads/archivos/CATALOGO_TARIFA_ALCAD_ES.pdf

| Camp | Valor | Unitat | Document | Revisió | Ubicació | Data consulta | URL |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `ports` | 75 Ω aïllada / F mascle | Ω | `CATALOGO_TARIFA_ALCAD_ES` | 2025–2026 | p. 190 i 203 (Cód. 9080019) | 2026-12-04 | [Font](https://www.alcadelectronics.com/uploads/archivos/CATALOGO_TARIFA_ALCAD_ES.pdf) |
| `price` | 2.95 | EUR (PVP IVA excl.) | `CATALOGO_TARIFA_ALCAD_ES` | 2025–2026 | p. 190 i 203 | 2026-12-04 | [Font](https://www.alcadelectronics.com/uploads/archivos/CATALOGO_TARIFA_ALCAD_ES.pdf) |

### `televes-543503` — Televés 543503

- **Fitxa / catàleg PDF:** https://televes.com/downloadfile/PSH01232171_0_Espanol_1671555.pdf/543503_es_ES_product_sheet_PSH01232171_543503.pdf

| Camp | Valor | Unitat | Document | Revisió | Ubicació | Data consulta | URL |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `freqRangeMhz` | 5–2400 | MHz | `TEC09210119` | 11 | Fitxa tècnica Televés Ref. 543503 | 2026-12-04 | [Font](https://www.televes.com/) |
| `insertionLossDb` | 4.3 (Aïllament > 15 dB; pas DC sortida->entrada.) | dB (pas terrestre) | `TEC09210119` | 11 | Taula de característiques tècniques | 2026-12-04 | [Font](https://www.televes.com/) |

### `ikusi-v-2t` — Ikusi 1408

- **Fitxa / catàleg PDF:** https://www.ikusi.tv/sites/default/files/Catalogue_Ikusi_Multimedia_2017_web.pdf

| Camp | Valor | Unitat | Document | Revisió | Ubicació | Data consulta | URL |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `insertionLossDb` | <=4.0 (modelat 4.0) | dB | `Catalogue Ikusi Multimedia 2017` | 2017 | p. 93 (Ref. 1408) | 2026-12-04 | [Font](https://www.ikusi.tv/sites/default/files/Catalogue_Ikusi_Multimedia_2017_web.pdf) |

### `televes-740710` — Televés 740710

- **Fitxa / catàleg PDF:** https://www.televes.com/global/740710-1-terrestrial-2-satellite-signal-combiner-3-inputs-matv-sat-sat.html
- **Dimensions:** 98 × 76 × 27 mm

| Camp | Valor | Unitat | Document | Revisió | Ubicació | Data consulta | URL |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `freqRangeMhz` | 47–790 (MATV) / 950–2400 (SAT) | MHz | `ESW201LTE · 740710` | ICT-2 | Fitxa tècnica oficial Televés Ref. 740710 | 2026-12-06 | [Font](https://www.televes.com/global/740710-1-terrestrial-2-satellite-signal-combiner-3-inputs-matv-sat-sat.html) |
| `splitterTapLossDb` | 5.5 (MATV → OUT 1/2) / ~1.0 (SAT → OUT) | dB | `ESW201LTE · 740710` | ICT-2 | Especificacions d’atenuació de pas | 2026-12-06 | [Font](https://www.televes.com/global/740710-1-terrestrial-2-satellite-signal-combiner-3-inputs-matv-sat-sat.html) |
| `adjacentRejectionDb` | >30 (MATV→SAT) / >28 (creuada) | dB | `ESW201LTE · 740710` | ICT-2 | Aïllament entre bandes | 2026-12-06 | [Font](https://www.televes.com/global/740710-1-terrestrial-2-satellite-signal-combiner-3-inputs-matv-sat-sat.html) |
| `returnLossZDb` | >10 | dB | `ESW201LTE · 740710` | ICT-2 | Pèrdues de retorn | 2026-12-06 | [Font](https://www.televes.com/global/740710-1-terrestrial-2-satellite-signal-combiner-3-inputs-matv-sat-sat.html) |
| `dimensionsMm` | 98 x 76 x 27 | mm | `ESW201LTE · 740710` | ICT-2 | Especificacions físiques · pas CC 500 mA | 2026-12-06 | [Font](https://www.televes.com/global/740710-1-terrestrial-2-satellite-signal-combiner-3-inputs-matv-sat-sat.html) |

### `televes-403201` — Televés 403201

- **Fitxa / catàleg PDF:** https://www.televes.com/en/403201-mr-medium-rejection-lte-5g-filter-with-dc-pass-47-694-mhz-ch-48-f-connector.html
- **Dimensions:** 49 × 33 × 23 mm

| Camp | Valor | Unitat | Document | Revisió | Ubicació | Data consulta | URL |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `freqRangeMhz` | 47–694 (pas) / 733–862 (rebuig) | MHz | `Televés 403201` | — | Taula «Technical specifications» | 2026-12-07 | [Font](https://www.televes.com/en/403201-mr-medium-rejection-lte-5g-filter-with-dc-pass-47-694-mhz-ch-48-f-connector.html) |
| `insertionLossDb` | 1 | dB (banda de pas) | `Televés 403201` | — | Taula «Technical specifications» | 2026-12-07 | [Font](https://www.televes.com/en/403201-mr-medium-rejection-lte-5g-filter-with-dc-pass-47-694-mhz-ch-48-f-connector.html) |
| `adjacentRejectionDb` | >20 | dB (banda 733–862 MHz) | `Televés 403201` | — | Taula «Technical specifications» | 2026-12-07 | [Font](https://www.televes.com/en/403201-mr-medium-rejection-lte-5g-filter-with-dc-pass-47-694-mhz-ch-48-f-connector.html) |
| `lteRejectionMhz` | 694 | MHz (límit superior de la banda de pas) | `Televés 403201` | — | Títol del producte «47...694 MHz (Ch.48)» | 2026-12-07 | [Font](https://www.televes.com/en/403201-mr-medium-rejection-lte-5g-filter-with-dc-pass-47-694-mhz-ch-48-f-connector.html) |
| `dcPass` | In↔Out, 300 mA màx. | boolean | `Televés 403201` | — | Taula «Technical specifications» | 2026-12-07 | [Font](https://www.televes.com/en/403201-mr-medium-rejection-lte-5g-filter-with-dc-pass-47-694-mhz-ch-48-f-connector.html) |
| `dimensionsMm` | 49 x 33 x 23 | mm | `Televés 403201` | — | Dades físiques (pes net 82 g) | 2026-12-07 | [Font](https://www.televes.com/en/403201-mr-medium-rejection-lte-5g-filter-with-dc-pass-47-694-mhz-ch-48-f-connector.html) |

### `televes-403220` — Televés 403220

- **Fitxa / catàleg PDF:** https://www.televes.com/fr/403220-filtre-lte-5g-hr-high-rejection-47-694mhz-c-48-connecteur-f.html
- **Dimensions:** 64 × 34 × 23 mm

| Camp | Valor | Unitat | Document | Revisió | Ubicació | Data consulta | URL |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `freqRangeMhz` | 47–694 (pas) / 733–862 (rebuig) | MHz | `Televés 403220` | — | Taula de característiques | 2026-12-07 | [Font](https://www.televes.com/fr/403220-filtre-lte-5g-hr-high-rejection-47-694mhz-c-48-connecteur-f.html) |
| `insertionLossDb` | 1 | dB (banda de pas) | `Televés 403220` | — | Taula de característiques | 2026-12-07 | [Font](https://www.televes.com/fr/403220-filtre-lte-5g-hr-high-rejection-47-694mhz-c-48-connecteur-f.html) |
| `adjacentRejectionDb` | >25 (La pàgina titula el producte «HR» però l’encapçalament diu «MR»; es pren el valor de la taula.) | dB (banda 733–862 MHz) | `Televés 403220` | — | Taula de característiques | 2026-12-07 | [Font](https://www.televes.com/fr/403220-filtre-lte-5g-hr-high-rejection-47-694mhz-c-48-connecteur-f.html) |
| `lteRejectionMhz` | 694 | MHz | `Televés 403220` | — | Títol del producte «47...694MHz (C.48)» | 2026-12-07 | [Font](https://www.televes.com/fr/403220-filtre-lte-5g-hr-high-rejection-47-694mhz-c-48-connecteur-f.html) |
| `dimensionsMm` | 64 x 34 x 23 | mm | `Televés 403220` | — | Dades físiques (pes net 71 g) | 2026-12-07 | [Font](https://www.televes.com/fr/403220-filtre-lte-5g-hr-high-rejection-47-694mhz-c-48-connecteur-f.html) |

### `fagor-fat-010` — Fagor 85041

- **Fitxa / catàleg PDF:** https://www.fagorelectronica.com/site/assets/files/16297/accesorios.pdf

| Camp | Valor | Unitat | Document | Revisió | Ubicació | Data consulta | URL |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `freqRangeMhz` | 5–2300 | MHz | `Catàleg Fagor · Accesorios` | — | p. 100, «Atenuador fijo» (Ref. 85041) | 2026-12-07 | [Font](https://www.fagorelectronica.com/site/assets/files/16297/accesorios.pdf) |
| `fixedAttenuationDb` | 10 | dB | `Catàleg Fagor · Accesorios` | — | p. 100, «Atenuador fijo» | 2026-12-07 | [Font](https://www.fagorelectronica.com/site/assets/files/16297/accesorios.pdf) |
| `returnLossZDb` | 10 | dB | `Catàleg Fagor · Accesorios` | — | p. 100, «Atenuador fijo» | 2026-12-07 | [Font](https://www.fagorelectronica.com/site/assets/files/16297/accesorios.pdf) |
| `dcPass` | DC Block | boolean | `Catàleg Fagor · Accesorios` | — | p. 100, «Atenuador fijo» | 2026-12-07 | [Font](https://www.fagorelectronica.com/site/assets/files/16297/accesorios.pdf) |

### `televes-543603` — Televés 543603

- **Fitxa / catàleg PDF:** https://televes.com/me/543603-easyf-3w-mini-splitter-5-2400-mhz-8-5-db-7-5-db.html
- **Dimensions:** 57 × 46 × 11 mm

| Camp | Valor | Unitat | Document | Revisió | Ubicació | Data consulta | URL |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `freqRangeMhz` | 5–2400 | MHz | `Televés 543603` | — | Taula de característiques | 2026-12-07 | [Font](https://televes.com/me/543603-easyf-3w-mini-splitter-5-2400-mhz-8-5-db-7-5-db.html) |
| `portLossDb` | S1: 8,5 \| S2: 8,5 \| S3: 5 (TERR) · 7,5 / 7,5 / 4 (SAT) | dB | `Televés 543603` | — | Taula «Through losses» | 2026-12-07 | [Font](https://televes.com/me/543603-easyf-3w-mini-splitter-5-2400-mhz-8-5-db-7-5-db.html) |
| `dcPass` | Out→In, 40 V / 300 mA (Aïllament entre sortides > 15 dB (TERR i SAT).) | boolean | `Televés 543603` | — | Taula de característiques | 2026-12-07 | [Font](https://televes.com/me/543603-easyf-3w-mini-splitter-5-2400-mhz-8-5-db-7-5-db.html) |
| `dimensionsMm` | 57 x 46 x 11 | mm | `Televés 543603` | — | Dades físiques (pes net 55 g) | 2026-12-07 | [Font](https://televes.com/me/543603-easyf-3w-mini-splitter-5-2400-mhz-8-5-db-7-5-db.html) |

### `televes-543702` — Televés 543702

- **Fitxa / catàleg PDF:** https://www.televes.com/uk/543702-434202-432902-repart4d-easyf-4w-splitter-5-2400-mhz-9-db-7-5-db.html
- **Dimensions:** 80 × 55 × 14 mm

| Camp | Valor | Unitat | Document | Revisió | Ubicació | Data consulta | URL |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `freqRangeMhz` | 5–2400 | MHz | `Televés 543702` | — | Taula de característiques | 2026-12-07 | [Font](https://www.televes.com/uk/543702-434202-432902-repart4d-easyf-4w-splitter-5-2400-mhz-9-db-7-5-db.html) |
| `splitterTapLossDb` | 9 (TERR) / 7,5 (SAT) | dB | `Televés 543702` | — | Taula «Through losses» | 2026-12-07 | [Font](https://www.televes.com/uk/543702-434202-432902-repart4d-easyf-4w-splitter-5-2400-mhz-9-db-7-5-db.html) |
| `dcPass` | Out→In, 40 V / 300 mA (Aïllament entre sortides > 17 dB (TERR) / > 15 dB (SAT).) | boolean | `Televés 543702` | — | Taula de característiques | 2026-12-07 | [Font](https://www.televes.com/uk/543702-434202-432902-repart4d-easyf-4w-splitter-5-2400-mhz-9-db-7-5-db.html) |
| `dimensionsMm` | 80 x 55 x 14 | mm | `Televés 543702` | — | Dades físiques (pes net 112 g) | 2026-12-07 | [Font](https://www.televes.com/uk/543702-434202-432902-repart4d-easyf-4w-splitter-5-2400-mhz-9-db-7-5-db.html) |

### `televes-745210` — Televés 745210

- **Fitxa / catàleg PDF:** https://televes.com/downloadfile/PSH01232610_0_Espanol_1222360.pdf/745210_es_ES_product_sheet_PSH01232610_745210.pdf
- **Dimensions:** 98 × 66 × 27 mm

| Camp | Valor | Unitat | Document | Revisió | Ubicació | Data consulta | URL |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `freqRangeMhz` | 47–790 (TERR) / 950–2400 (SAT) | MHz | `PSH01232610` | — | Especificaciones técnicas, p. 3 | 2026-12-07 | [Font](https://televes.com/downloadfile/PSH01232610_0_Espanol_1222360.pdf/745210_es_ES_product_sheet_PSH01232610_745210.pdf) |
| `splitterTapLossDb` | 1,5 (TERR → OUT) / 1,8 (SAT → OUT) | dB | `PSH01232610` | — | Especificaciones técnicas, p. 3 | 2026-12-07 | [Font](https://televes.com/downloadfile/PSH01232610_0_Espanol_1222360.pdf/745210_es_ES_product_sheet_PSH01232610_745210.pdf) |
| `adjacentRejectionDb` | >30 | dB (entre bandes) | `PSH01232610` | — | Especificaciones técnicas, p. 3 | 2026-12-07 | [Font](https://televes.com/downloadfile/PSH01232610_0_Espanol_1222360.pdf/745210_es_ES_product_sheet_PSH01232610_745210.pdf) |
| `returnLossZDb` | >10 | dB | `PSH01232610` | — | Especificaciones técnicas, p. 3 | 2026-12-07 | [Font](https://televes.com/downloadfile/PSH01232610_0_Espanol_1222360.pdf/745210_es_ES_product_sheet_PSH01232610_745210.pdf) |
| `dcPass` | Sortida → entrada SAT (alimentació LNB) | boolean | `PSH01232610` | — | Apartat «Destaca por», p. 1 | 2026-12-07 | [Font](https://televes.com/downloadfile/PSH01232610_0_Espanol_1222360.pdf/745210_es_ES_product_sheet_PSH01232610_745210.pdf) |
| `dimensionsMm` | 98 x 66 x 27 | mm | `PSH01232610` | — | Datos físicos, p. 1 (pes 188 g) | 2026-12-07 | [Font](https://televes.com/downloadfile/PSH01232610_0_Espanol_1222360.pdf/745210_es_ES_product_sheet_PSH01232610_745210.pdf) |

### `fagor-cx-75f` — Fagor 84011

- **Fitxa / catàleg PDF:** https://www.fagorelectronica.com/site/assets/files/16297/accesorios.pdf

| Camp | Valor | Unitat | Document | Revisió | Ubicació | Data consulta | URL |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `ports` | 75 Ω / F (m) | Ω | `Catàleg Fagor · Accesorios` | — | p. 101, «Carga coaxial 75 Ω F» (Ref. 84011) | 2026-12-07 | [Font](https://www.fagorelectronica.com/site/assets/files/16297/accesorios.pdf) |

### `televes-5239` — Televés 5239

- **Fitxa / catàleg PDF:** https://www.televes.com/downloadfile/PSH01230738_0_Espanol_1643569.pdf/5239_es_ES_product_sheet_PSH01230738.pdf
- **Dimensions:** 565 × 34 × 12 mm

| Camp | Valor | Unitat | Document | Revisió | Ubicació | Data consulta | URL |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `dimensionsMm` | 565 x 34 x 12 | mm | `PSH01230738` | 0 | Fitxa de producte Ref. 5239 (Soporte estándar de pared, instalación de varios módulos T12/T.0X) | 2026-12-04 | [Font](https://www.televes.com/downloadfile/PSH01230738_0_Espanol_1643569.pdf/5239_es_ES_product_sheet_PSH01230738.pdf) |

### `televes-549812` — Televés 549812

- **Fitxa / catàleg PDF:** https://www.televes.com/en/549812-t12-power-supply-24-v-2-5-a-60-w.html
- **Dimensions:** 70 × 198 × 92 mm

| Camp | Valor | Unitat | Document | Revisió | Ubicació | Data consulta | URL |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `supplyVoltageVdc` | 24 | Vdc | `TEC09220141` | 5 | Fitxa tècnica Televés Ref. 549812 | 2026-12-04 | [Font](https://www.televes.com/) |
| `maxOutputCurrentMa` | 2500 | mA (60 W) | `TEC09220141` | 5 | Taula de característiques tècniques | 2026-12-04 | [Font](https://www.televes.com/) |
| `dimensionsMm` | 70 x 198 x 92 | mm (amplada = 2 posicions T12 de 35 mm) | `PSH01232198` | 0 | Pàgina de producte Televés 549812: «Width 70 mm, Height 198 mm, Depth 92 mm»; «Can power up to 24 modules» | 2026-12-04 | [Font](https://www.televes.com/en/549812-t12-power-supply-24-v-2-5-a-60-w.html) |

### `alcad-as-125` — Alcad 9050083

- **Fitxa / catàleg PDF:** https://www.alcadelectronics.com/uploads/archivos/CATALOGO_TARIFA_ALCAD_ES.pdf

| Camp | Valor | Unitat | Document | Revisió | Ubicació | Data consulta | URL |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `supplyVoltageVdc` | 24 | Vdc | `CATALOGO_TARIFA_ALCAD_ES` | 2025–2026 | p. 182 (Cód. 9050083) | 2026-12-04 | [Font](https://www.alcadelectronics.com/uploads/archivos/CATALOGO_TARIFA_ALCAD_ES.pdf) |
| `maxOutputCurrentMa` | 1700 | mA | `CATALOGO_TARIFA_ALCAD_ES` | 2025–2026 | p. 182 | 2026-12-04 | [Font](https://www.alcadelectronics.com/uploads/archivos/CATALOGO_TARIFA_ALCAD_ES.pdf) |
| `price` | 143.1 | EUR (PVP IVA excl.) | `CATALOGO_TARIFA_ALCAD_ES` | 2025–2026 | p. 182 | 2026-12-04 | [Font](https://www.alcadelectronics.com/uploads/archivos/CATALOGO_TARIFA_ALCAD_ES.pdf) |

### `televes-5074` — Televés 5074

- **Fitxa / catàleg PDF:** https://televes.com/downloadfile/PSH01230699_1_Espanol_814126.pdf/5074_es_ES_product_sheet_PSH01230699.pdf
- **Dimensions:** 13 × 53 × 21 mm

| Camp | Valor | Unitat | Document | Revisió | Ubicació | Data consulta | URL |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `zBridgeFamily` | 40,8 mm / Mascle-Mascle / 75 Ω / T12 | mm | `TEC06230262` | 1 | Fitxa tècnica Televés Ref. 5074 | 2026-12-04 | [Font](https://www.televes.com/) |
| `dimensionsMm` | 13 x 53 x 21 | mm | `PSH01230699` | 1 | Fitxa de producte Ref. 5074, dades físiques (pes net 28 g) | 2026-12-07 | [Font](https://televes.com/downloadfile/PSH01230699_1_Espanol_814126.pdf/5074_es_ES_product_sheet_PSH01230699.pdf) |

### `ikusi-pzb-453` — Ikusi 2247

- **Fitxa / catàleg PDF:** https://www.ikusi.tv/sites/default/files/Catalogue_Ikusi_Multimedia_2017_web.pdf

| Camp | Valor | Unitat | Document | Revisió | Ubicació | Data consulta | URL |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `zBridgeFamily` | 45,3 mm / família SZB | mm | `Catalogue Ikusi Multimedia 2017` | 2017 | p. 33 (Ref. 2247) | 2026-12-04 | [Font](https://www.ikusi.tv/sites/default/files/Catalogue_Ikusi_Multimedia_2017_web.pdf) |

### `alcad-pz-010` — Alcad 9050102

- **Fitxa / catàleg PDF:** https://www.alcadelectronics.com/uploads/archivos/CATALOGO_TARIFA_ALCAD_ES.pdf

| Camp | Valor | Unitat | Document | Revisió | Ubicació | Data consulta | URL |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `price` | 4.8 | EUR (PVP IVA excl.) | `CATALOGO_TARIFA_ALCAD_ES` | 2025–2026 | p. 183 (Cód. 9050102) | 2026-12-04 | [Font](https://www.alcadelectronics.com/uploads/archivos/CATALOGO_TARIFA_ALCAD_ES.pdf) |

### `televes-214102` — Televés 214102

- **Fitxa / catàleg PDF:** https://televes.com/downloadfile/PSH01231003_0_Espanol_789056.pdf/214102_es_ES_product_sheet_PSH01231003.pdf

| Camp | Valor | Unitat | Document | Revisió | Ubicació | Data consulta | URL |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `coaxAttenuationDbPer100m` | 200 MHz: 8 \| 500 MHz: 13 \| 698 MHz: 15 \| 862 MHz: 17 \| 1000 MHz: 19 (Taula unificada (C17) a 200 / 470 / 694 / 862 / 2150 MHz: 470 i 694 MHz interpolats linealment entre els punts de la fitxa (500 i 698 MHz).) | dB/100 m (75 Ω) | `TEC05210070` | 23 | Fitxa tècnica Televés Ref. 214102 (T-100plus), taula d’atenuacions | 2026-12-04 | [Font](https://www.televes.com/) |
| `coaxAttenuationDbPer100m.2150` | 27.5 (Font secundària: la fitxa oficial només arriba a 1000 MHz (0,19 dB/m). Valor coherent amb la ref. germana 214127 (0,27 dB/m a 2150 MHz).) | dB/100 m a 2150 MHz | `tdtprofesional.com · fitxa distribuïdor T-100plus` | — | Taula d’atenuació del distribuïdor (862 MHz: 16,6 · 2150 MHz: 27,5) | 2026-12-07 | [Font](https://tdtprofesional.com/en/mpattachment/file/download/id/3373) |

### `ikusi-cci-175` — Ikusi 2522

- **Fitxa / catàleg PDF:** https://www.ikusi.tv/sites/default/files/Catalogue_Ikusi_Multimedia_2017_web.pdf

| Camp | Valor | Unitat | Document | Revisió | Ubicació | Data consulta | URL |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `coaxAttenuationDbPer100m` | 50 MHz: 4.5 \| 200 MHz: 8.4 \| 300 MHz: 10.3 \| 470 MHz: 12.8 \| 862 MHz: 17.0 (Taula unificada (C17) a 200 / 470 / 694 / 862 / 2150 MHz: 694 MHz interpolat linealment entre 470 i 862 MHz.) | dB/100 m | `Catalogue Ikusi Multimedia 2017` | 2017 | p. 92 (Ref. 2522) | 2026-12-04 | [Font](https://www.ikusi.tv/sites/default/files/Catalogue_Ikusi_Multimedia_2017_web.pdf) |
