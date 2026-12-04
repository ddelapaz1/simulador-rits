# Verificación normativa ICT y TDT — Simulador RITS (M0237)

- **Fecha de referencia normativa del proyecto:** `2026-12-04`
- **Perfil normativo activo en fecha base:** `ict-rd346-2025-vigente` (`2025-03-27` a `2027-02-05`)
- **Perfil normativo futuro programado:** `ict-rd346-2027-rd958` (a partir del `2027-02-06`)
- **Fuente verificada directamente:** Boletín Oficial del Estado (`https://www.boe.es`) mediante consulta directa de los textos oficiales (`BOE-A-2011-5834`, `BOE-A-2019-9513`, `BOE-A-2025-6004`, `BOE-A-2026-23177`).

---

## 1. Banda de frecuencias del servicio de TDT y adaptación de referencias UHF

### 1.1. Plan Técnico Nacional de la TDT vigente — RD 250/2025 (`BOE-A-2025-6004`)

El **Real Decreto 250/2025, de 25 de marzo**, por el que se aprueba el Plan Técnico Nacional de la Televisión Digital Terrestre (publicado en el BOE n.º 73 el `2025-03-26`, entrada en vigor el **`2025-03-27`** según su Disposición final cuarta), dispone textualmente en el **Artículo 1** del Plan Técnico Nacional de la TDT:

> *«El servicio de televisión digital terrestre se prestará en la banda de frecuencias de 470 a 694 MHz (canales radioeléctricos 21 a 48).»*

### 1.2. Referencias residuales a `862 MHz` en el RD 346/2011 y su adaptación vigente

En el texto consolidado del **Anexo I del Real Decreto 346/2011 (`BOE-A-2011-5834`)**, varios apartados no reescritos en su literalidad conservan la mención histórica **`470–862 MHz`** / **`47 MHz – 862 MHz`** (concretamente en los apartados **4.1.6**, **4.3**, **4.4.1**, **4.4.3** y **4.4.4**).

Esta mención residual debe interpretarse obligatoriamente conforme a las modificaciones posteriores vigentes:

1. **Disposición final cuarta, apartado Dos, del Real Decreto 391/2019, de 21 de junio (`BOE-A-2019-9513`, en vigor desde `2019-06-26`):**
   > *«Las especificaciones técnicas incluidas en el anexo I del Reglamento regulador de las infraestructuras comunes de telecomunicaciones para el acceso a los servicios de telecomunicación en el interior de las edificaciones que sean de aplicación a la banda de frecuencias de 470 MHz a 862 MHz, se entenderán referidas a la banda de 470 MHz a 694 MHz a partir de la entrada en vigor del Plan Técnico Nacional de la Televisión Digital Terrestre aprobado por el este Real decreto.»*
2. **Disposición final cuarta, apartado Tres, del RD 391/2019 (nueva redacción del ap. 4.1.5 del Anexo I):** exige proteger las señales de TDT frente a los servicios de comunicaciones electrónicas en la subbanda `694 MHz – 862 MHz`.
3. **Artículo 1 del Plan Técnico Nacional de la TDT y Disposición final primera del RD 250/2025 (`BOE-A-2025-6004`, en vigor desde `2025-03-27`):** confirma que la TDT ocupa únicamente `470 a 694 MHz` (canales C21–C48) y actualiza explícitamente los encabezados de las tablas de los apartados **4.4.2** y **4.5** del Anexo I a **`47 MHz – 694 MHz`**.

---

## 2. Requisitos técnicos en equipamiento de cabecera — RD 346/2011 (`BOE-A-2011-5834`), Anexo I, ap. 4.3

El apartado **4.3 (Características del equipamiento de cabecera)** del Anexo I del RD 346/2011 establece literalmente:

### 2.1. Desnivel máximo entre canales de la misma naturaleza (regla general)

> *«La diferencia de nivel, a la salida de la cabecera, entre canales de la misma naturaleza, no será superior a 3 dB.»*

- **Operador matemático:** `<= 3.0 dB` (sobre valores redondeados a `0.1 dB`, resolución de medida).
- **Alcance:** se calcula de forma separada por naturaleza de señal (p. ej., entre los canales `COFDM-TV`) como $\max(L_i) - \min(L_i)$ a la salida de la cabecera (`headend_output`), siempre que existan al menos dos canales de la misma naturaleza y no exista una ecualización planificada específica.

### 2.2. Limitación y excepción de centrales amplificadoras y amplificadores de banda ancha

> *«Con carácter general, queda limitado el uso de cualquier tipo de central amplificadora o amplificador de banda ancha a las edificaciones en las que el número de tomas servidas desde la cabecera sea inferior a 30. Se permitirá el uso de este tipo de equipos en edificaciones con un mayor número de tomas, siempre que los equipos sean capaces de garantizar que, entre canales de la misma banda, la diferencia de nivel a la salida de la cabecera será inferior a 3dB (en los canales de la misma naturaleza).»*

De esta redacción se desprenden tres reglas operativas diferenciadas:
1. **Regla general (`< 30` tomas):** Si la instalación utiliza `broadband_uhf` o `programmable_uhf` y el número de tomas servidas es `< 30`, cumple la regla general (`broadband_outlet_limit_general`).
2. **Excepción `>= 30` tomas — desnivel estricto (`< 3 dB`):** Cuando el número de tomas es `>= 30`, la norma exige que la diferencia de nivel a salida de cabecera sea **estrictamente inferior a `3 dB`** (`< 3.0 dB`), a diferencia de la regla general (`<= 3.0 dB`). En consecuencia, un desnivel de `3.0 dB` cumple la regla general (`<= 3.0 dB`), pero **incumple** la excepción de banda ancha para `>= 30` tomas (`< 3.0 dB`).
3. **Excepción `>= 30` tomas — garantía documental del fabricante:** La redacción exige que *«los equipos sean capaces de garantizar»* dicho comportamiento. En el simulador, esta condición se verifica mediante la propiedad documental de catálogo `guaranteesUnder3DbOver30Outlets === true`. Si falta la evidencia documental en el catálogo (`undefined` o `false`), la regla se marca como `no_avaluable` y nunca se da por cumplida automáticamente.

### 2.3. Ecualización por diseño

> *«En el caso de que, por las características de la red, fuera necesaria una ecualización, la tolerancia de 3dB se aplicará sobre la misma (sólo para servicios de TV).»*

- Cuando el escenario declara una pendiente de ecualización prevista (`plannedEqualizationTiltDb > 0` en la banda `470–694 MHz`), la regla `headend_tilt_ecualization` evalúa la dispersión residual respecto a la curva de ecualización prevista (`<= 3.0 dB`) en sustitución de la regla plana `headend_tilt_general`.

### 2.4. Características eléctricas en la salida de cabecera (tabla del ap. 4.3)

La tabla del apartado 4.3 del Anexo I fija a la salida del equipamiento de cabecera:

| Parámetro (literal ap. 4.3) | Unidad | Banda `47 MHz – 862 MHz` (entendida `47–694 MHz` para TDT) | Banda `950 MHz - 2.150 MHz` |
| --- | --- | --- | --- |
| Impedancia | $\Omega$ | `75` | `75` |
| Pérdida de retorno en equipos con mezcla tipo «Z» | dB | `≥ 6` | `–` |
| Pérdida de retorno en equipos sin mezcla | dB | `≥ 10` | `≥ 6` |
| Nivel máximo de trabajo/salida | dBµV | `120 analógico 113 digital` | `110` |

- **Regla dinámica evaluada en Fase 1:** Nivel máximo de salida digital `<= 113.0 dBµV` (`headend_max_level_digital`).
- **Parámetro informativo en Fase 1:** Pérdida de retorno en cabecera (`≥ 6 dB` con mezcla tipo «Z»; `≥ 10 dB` sin mezcla), no simulada dinámicamente en RF escalar de Fase 1 (aunque las terminaciones de `75 Ω` en puertos Z abiertos sí se verifican en montaje).

---

## 3. Apartados 4.4.2 y 4.5 del Anexo I — Separación estricta por vigencia normativa

**No se mezclan textos de vigencias distintas.** A fecha de referencia `2026-12-04`, la redacción vigente es la dada por el **RD 250/2025**, mientras que la modificación aprobada por el **RD 958/2026** no entra en vigor hasta el **`2027-02-06`**.

### 3.1. Redacción VIGENTE a `2026-12-04` (`ict-rd346-2025-vigente`: `2025-03-27` a `2027-02-05`)

Introducida por la **Disposición final primera del Real Decreto 250/2025 (`BOE-A-2025-6004`)**, publicada el `2025-03-26` y vigente desde el `2025-03-27`:

#### Apartado 4.4.2 (Respuesta amplitud/frecuencia en canal)
> *«4.4.2 Respuesta amplitud/frecuencia en canal.»*
> - Banda de frecuencia: `47 MHz -694 MHz` (y `950 MHz -2.150 MHz`).
> - Para `COFDM-DAB, COFDM-TV, COFDM 256QAM-TV`: **`±3 dB en toda la banda`** (no evaluado dinámicamente en Fase 1 por tratarse de rizado intrabanda de canal).

#### Apartado 4.5 (Niveles de calidad para los servicios de radiodifusión sonora y de televisión)
> *«En cualquier caso, las señales distribuidas a cada toma de usuario deberán reunir las siguientes características:»*

- **Nivel `COFDM-TV` en toma de usuario (`47 MHz – 694 MHz`):** **`47-70 (1)` dBµV** (`between [47.0, 70.0]`).
- **Nota `(1)` literal:**
  > *«(1) Para las modulaciones digitales los niveles se refieren al valor de la potencia en todo el ancho de banda del canal.»*
- **Otros parámetros de `COFDM-TV` en la tabla 4.5 vigente (no evaluados dinámicamente en Fase 1):**
  - `C/N COFDM TV`: `≥ 25 dB`
  - `Relación portadora/interferencias a frecuencia única COFDM-TV`: `≥ 10 dB (3)`
  - `Relación de intermodulación (4) COFDM-TV`: `≥ 30 dB (3)` (nota `(3)`: *«Para modulaciones 64 QAM 2/3.»*; nota `(4)`: intermodulación de tercer orden).
  - `BER COFDM-TV (5)`: `9 x 10^-5` (medido a la entrada del decodificador de Reed-Solomon).
  - `MER COFDM TV`: `≥ 21 dB en toma (2)`
  - `MER COFDM-256QAM TV (DVB-T2)`: `≥ 22 dB en toma (2)`
- **Errata literal en nota `(2)` de la DF 1.ª del RD 250/2025:**
  > *«(2): Para MER COFDM-64QAM TVE el valor aconsejable en toma es 22 dB. Por otra parte, si se tiene en cuenta la influencia de la instalación receptora en su conjunto, el valor mínimo para el MER en antena es 23 dB. Para MER COFDM-256QAM TV el valor aconsejable en toma es de 23 dB y en antena de 24dB.»*
  *(Obsérvese la errata literal `TVE` en lugar de `TV` en el texto publicado en el BOE el `2025-03-26`.)*

---

### 3.2. Redacción FUTURA desde `2027-02-06` (`ict-rd346-2027-rd958`: `2027-02-06` en adelante)

Introducida por la **Disposición final tercera del Real Decreto 958/2026, de 4 de noviembre (`BOE-A-2026-23177`)**, publicado en el BOE n.º 276 el **`2026-11-05`**.

- **Entrada en vigor (Disposición final séptima del RD 958/2026):**
  > *«El presente Real Decreto entrará en vigor a los tres meses a contar desde el día siguiente al de su publicación en el «Boletín Oficial del Estado».»*
  Computados 3 meses desde el `2026-11-06`, la entrada en vigor se produce el **`2027-02-06`**.
- **Cambios respecto a la redacción del RD 250/2025:**
  1. En **4.4.2**, incorpora `DAB+`: `COFDM-DAB/DAB+, COFDM-TV, COFDM 256QAM-TV` (`± 3 dB en toda la banda`).
  2. En **4.5**, actualiza `Nivel DAB/DAB+ Radio` (`30-70 (1) dBµV`), `C/N COFDM-DAB/DAB+` (`≥ 18 dB`), añade `BER COFDM RADIO DAB/DAB+` (`5 x 10^-4`, nota `(7)`: antes de descodificación convolucional Viterbi), y **mantiene sin cambios `Nivel COFDM-TV`: `47-70 (1)` dBµV**.
  3. En la **nota `(2)`**, corrige la errata tipográfica de `TVE` a `TV`:
     > *«(2) Para MER COFDM-64QAM TV el valor aconsejable en toma es 22 dB. Por otra parte, si se tiene en cuenta la influencia de la instalación receptora en su conjunto, el valor mínimo para el MER en antena es 23 dB. Para MER COFDM-256QAM TV el valor aconsejable en toma es de 23 dB y en antena de 24dB.»*

---

## 4. Cuadro resumen operativo de reglas normativas

| Regla | Norma | Apartado | Redacción literal breve | Vigencia | Valor | Unidad | Punto de evaluación | Operador | Interpretación operativa |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Banda TDT UHF | RD 250/2025 (`BOE-A-2025-6004`) | Plan Técnico TDT, Art. 1 | «banda de frecuencias de 470 a 694 MHz (canales radioeléctricos 21 a 48)» | Desde `2025-03-27` | `470–694` (`C21–C48`) | MHz / canal | Captación y cabecera | `between` | Sustituye en la práctica las menciones históricas a `862 MHz` para TDT (junto con DF 4.2 RD 391/2019). |
| `headend_max_level_digital` | RD 346/2011 (`BOE-A-2011-5834`) | Anexo I, ap. 4.3 (tabla) | «Nivel máximo de trabajo/salida: 120 analógico 113 digital» | Permanente (con banda TDT `470–694 MHz`) | `113.0` | dBµV | `headend_output` | `<=` | Todo canal digital (`COFDM-TV`) medido a la salida de cabecera (redondeado a `0.1 dB`) debe ser `<= 113.0 dBµV`. |
| `headend_tilt_general` | RD 346/2011 (`BOE-A-2011-5834`) | Anexo I, ap. 4.3 | «La diferencia de nivel, a la salida de la cabecera, entre canales de la misma naturaleza, no será superior a 3 dB.» | Permanente | `3.0` | dB | `headend_output` | `<=` | Sin ecualización planificada, $\max(L_i) - \min(L_i)$ entre canales de igual naturaleza (redondeado a `0.1 dB`) `<= 3.0 dB`. |
| `headend_tilt_ecualization` | RD 346/2011 (`BOE-A-2011-5834`) | Anexo I, ap. 4.3 | «fuera necesaria una ecualización, la tolerancia de 3dB se aplicará sobre la misma (sólo para servicios de TV).» | Permanente | `3.0` | dB | `headend_output` | `<=` | Si existe `plannedEqualizationTiltDb > 0`, el desnivel residual respecto a la curva prevista es `<= 3.0 dB`. |
| `broadband_outlet_limit_general` | RD 346/2011 (`BOE-A-2011-5834`) | Anexo I, ap. 4.3 | «limitado el uso de cualquier tipo de central amplificadora o amplificador de banda ancha a [...] inferior a 30» | Permanente | `30` | tomas | `headend_output` | `<` | Si se usa `broadband_uhf` o `programmable_uhf` y `totalOutletsServed < 30`, cumple la regla general; si `>= 30`, pasa a régimen de excepción (`no_aplica` aquí). |
| `broadband_tilt_exception_30_plus` | RD 346/2011 (`BOE-A-2011-5834`) | Anexo I, ap. 4.3 | «en edificaciones con un mayor número de tomas [...] diferencia de nivel a la salida de la cabecera será inferior a 3dB» | Permanente | `3.0` | dB | `headend_output` | `<` | Para banda ancha/central con `totalOutletsServed >= 30`, el desnivel redondeado debe ser **estrictamente** `< 3.0 dB` (`3.0 dB` falla). |
| `broadband_doc_guarantee_30_plus` | RD 346/2011 (`BOE-A-2011-5834`) | Anexo I, ap. 4.3 | «siempre que los equipos sean capaces de garantizar que [...] será inferior a 3dB» | Permanente | `true` | booleano | `headend_output` | `boolean` | Para banda ancha/central con `>= 30` tomas, exige `guaranteesUnder3DbOver30Outlets === true` en catálogo; en ausencia de prueba documental pasa a `no_avaluable`. |
| `outlet_level_cofdm_tv` (vigente) | RD 346/2011 mod. DF 1.ª RD 250/2025 | Anexo I, ap. 4.5 | «Nivel COFDM-TV: 47-70 (1)» | `2025-03-27` a `2027-02-05` | `47.0 – 70.0` | dBµV | `user_outlet` | `between` | Potencia en todo el ancho de banda del canal en cada toma entre `47.0` y `70.0 dBµV`; si el escenario carece de pérdidas de red (`outletLossProfiles`), resulta `no_avaluable`. |
| `outlet_level_cofdm_tv` (futura) | RD 346/2011 mod. DF 3.ª RD 958/2026 | Anexo I, ap. 4.5 | «Nivel COFDM-TV.: 47-70 (1)» | Desde `2027-02-06` | `47.0 – 70.0` | dBµV | `user_outlet` | `between` | Mantiene `47.0 – 70.0 dBµV`; incorpora `DAB/DAB+` y corrige la errata de nota `(2)`. |
| Pérdida de retorno en cabecera *(informativa Fase 1)* | RD 346/2011 (`BOE-A-2011-5834`) | Anexo I, ap. 4.3 (tabla) | «Pérdida de retorno en equipos con mezcla tipo «Z» ≥ 6 / sin mezcla ≥ 10» | Permanente | `6` / `10` | dB | `headend_output` | `>=` | No evaluada dinámicamente en RF escalar Fase 1; en montaje se verifican las terminaciones de `75 Ω` en puertos Z abiertos. |
| Calidad digital en toma (`C/N`, `MER`, `BER`, `IMD3`, `4.4.2`) *(informativa Fase 1)* | RD 250/2025 DF 1.ª / RD 958/2026 DF 3.ª | Anexo I, ap. 4.4.2 y 4.5 | `C/N ≥ 25 dB`, `MER ≥ 21 dB` (`≥ 22` DVB-T2), `BER ≤ 9×10^-5`, `IMD3 ≥ 30 dB`, `±3 dB` en banda | Según vigencia | Varios | dB / tasa | `user_outlet` | `>=` / `<=` | Listados en `unevaluatedInPhase1` del perfil; no evaluados dinámicamente hasta la ampliación de ruido/calidad en Fase 3. |

---

## 5. Discrepancias detectadas respecto a valores de partida y precauciones de aplicación

1. **Mención residual `862 MHz` en ap. 4.3, 4.4.1, 4.4.3, 4.4.4 y 4.1.6 frente a `694 MHz` vigente:**
   - El texto consolidado del RD 346/2011 mantiene encabezados de tabla `47 MHz – 862 MHz` en `4.3` y `4.4.1`/`4.4.3`, mientras que **RD 391/2019 DF 4.2** y **RD 250/2025 Art. 1 y DF 1.ª** restringen el servicio TDT a **`470–694 MHz` (C21–C48)** y actualizan las tablas `4.4.2` y `4.5` a `47 MHz – 694 MHz`. El simulador solo considera válidos para TDT los canales `21..48` (`474–690 MHz`).
2. **Distinción estricta entre `<= 3 dB` (general) y `< 3 dB` (excepción banda ancha `>= 30` tomas):**
   - El párrafo 3.º del ap. 4.3 del Anexo I usa explícitamente expresiones distintas: *«no será superior a 3 dB»* (`<= 3.0 dB`) para la regla general de cabecera, frente a *«será inferior a 3dB»* (`< 3.0 dB` estricto) para autorizar centrales/banda ancha en `>= 30` tomas. El evaluador respeta ambos operadores exactos tras redondear a `0.1 dB`.
3. **Errata tipográfica en nota `(2)` del ap. 4.5 en RD 250/2025 vs RD 958/2026:**
   - En `BOE-A-2025-6004` DF 1.ª figura literalmente `COFDM-64QAM TVE`; en `BOE-A-2026-23177` DF 3.ª (en vigor el `2027-02-06`) se corrige a `COFDM-64QAM TV`. Ambos perfiles se mantienen estrictamente separados por fecha en `reglas/perfil-ict.yaml`.
4. **Límites de catálogo inferiores a los límites normativos:**
   - Aunque la ICT permite hasta `113.0 dBµV` a la salida de cabecera, un equipo comercial concreto puede declarar un límite inferior (p. ej., `112.0 dBµV` en hoja técnica o reducido por retroceso multicanal). Por ello la verificación separa la capa de operación de equipo (`equipment_operation`) de la capa normativa ICT (`ict_regulation`).
