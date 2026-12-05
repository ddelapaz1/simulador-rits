# Decisiones de arquitectura, normativa y contratos

## 2026-12-04 — Vista física, bastidor con carril y montaje contiguo
- **Decisión:** El lienzo muestra por defecto una **vista física** con carátulas vectoriales a escala (1,5 px/mm) de cada equipo (Televés T.12, Ikusi SZB, fuente, antena, cargas…); la vista esquemática UNE-EN 60617 se conserva como alternativa y en el PDF.
- **Decisión:** Los módulos con `rackMount` (monocanales T.12 y fuente 549812 → sistema `T12`; Ikusi SZB y didácticos → sistema `DID`) **solo pueden añadirse si antes hay un soporte con carril compatible** (Televés 5239, 16 posiciones de 35 mm; carril didáctico de 12 × 38 mm). Se encajan en la primera posición libre contigua y se pueden desplazar posición a posición (arrastre o teclado).
- **Decisión:** Los **puentes Z son de medida fija**: solo son válidos entre equipos contiguos del mismo soporte y en el mismo bus (entrada↔entrada o salida↔salida). Se aceptan en ambos sentidos (puente «girado»), que invierte el sentido de la señal.
- **Decisión:** La **alimentación pasa en puente de módulo a módulo** (`did-pont-pwr`, solo entre contiguos). La suma de consumos de la cadena se compara con la corriente máxima de la fuente; si la supera es un **error** que indica añadir una segunda fuente. Dos fuentes en la misma cadena se marcan como «fuentes en paralelo».
- **Motivo:** Reproducir el montaje real de cabeceras T.12 (soporte 5239 + puentes Z + puentes de alimentación). La capacidad de 16 posiciones del 5239 se deriva de su anchura (565 mm / 35 mm) y el puente de alimentación es didáctico: no se ha encontrado ficha oficial (la Ref. 422110 es un cable adaptador).
- **Contratos:** `schemaVersion` 1.1.0 (`PlacedNode.mount`, `RackSpec`, `RackMountSpec`); los JSON 1.0.0 se siguen importando, pero los módulos sin bastidor se marcan con error de montaje.

## 2026-12-04 — Stack tecnológico y compatibilidad con GitHub Pages
- **Decisión:** React 18 + TypeScript estricto + Vite 6 con `base` configurable (`VITE_BASE_PATH || './'`) y enrutado hash (`#/...`).
- **Motivo:** Despliegue estático sin servidor en GitHub Pages (`ddelapaz1.github.io/simulador-rits`), sin claves externas y con carga fluida en equipos de aula (1366 × 768).
- **Bibliotecas seleccionadas:** `@xyflow/react` v12 para el editor 2D; `pdf-lib` + `@pdf-lib/fontkit` con fuente `DejaVuSans.ttf` / `DejaVuSans-Bold.ttf` incrustada (soporte completo de `l·l`, `ç`, `Ω`, `µ`, `≤`, `≥`) y primitivas vectoriales compartidas; `i18next` + `react-i18next` para catalán desde Fase 1 (con estructura preparada para castellano en Fase 3); `yaml` para lectura del perfil declarativo `reglas/perfil-ict.yaml`; `@noble/hashes` (SHA-256 síncrono) para huella reproducible tanto en navegador como en Node/Vitest.

## 2026-12-04 — Simbología normalizada en esquema 2D y PDF
- **Decisión:** Se adopta simbología esquemática basada en **UNE-EN 60617 / IEC 60617** (antena, amplificador triangular con bloque selectivo e indicador `Z` para monocanales, amplificador `BA` para banda ancha, central `P` para programable, atenuador fijo y variable con flecha, filtro pasabanda/rechazo LTE, repartidor 2D, resistencia terminal de `75 Ω` con retorno, convertidor CA/CC y símbolo de salida troncal RITS).
- **Motivo:** Separar explícitamente la vista esquemática normalizada (entregable en el PDF y lienzo 2D con leyenda) de la ilustración técnica realista mostrada en el inspector y catálogo (`src/symbols/iec60617.ts`).

## 2026-12-04 — Conversión opcional de intensidad de campo a tensión en 75 Ω
- **Decisión:** El motor RF acepta preferentemente tensión en bornes (`dBµV`) sobre antena de referencia con ganancia declarada en `dBi`. Opcionalmente, cuando un escenario aporte intensidad de campo $E$ ($\text{dB}\mu\text{V/m}$), se convierte a tensión útil sobre carga adaptada de $R = 75\,\Omega$ mediante:
  $$V_{\text{dB}\mu\text{V}} = E_{\text{dB}\mu\text{V/m}} + G_{\text{dBi}} - 20\log_{10}(f_{\text{MHz}}) + 31{,}53$$
- **Justificación física:** A partir de la potencia recibida por apertura isotrópica $P_r = \frac{E^2}{Z_0} \cdot \frac{\lambda^2 G_i}{4\pi}$ (con $Z_0 = 120\pi\,\Omega$, $\lambda = c/f$) y $V_L = \sqrt{P_r R}$ para $R = 75\,\Omega$, resulta $20\log_{10}\!\left(\frac{c \cdot 10^{-6}}{1\,\text{m}} \sqrt{\frac{75}{4\pi \cdot 120\pi}}\right) = 20\log_{10}(37{,}7124) \approx +31{,}53\,\text{dB}$.

## 2026-12-04 — Separación de redacciones normativas BOE y fecha de vigencia
- **Decisión:** Para la fecha base `2026-12-04`, el perfil activo por defecto es `ict-rd346-2025-vigente`, que incorpora el Plan Técnico TDT (`RD 250/2025`, banda `470–694 MHz`, C21–48) y la redacción vigente de los apartados `4.4.2` y `4.5` del Anexo I del `RD 346/2011` modificada por la DF 1ª del `RD 250/2025`.
- **Perfil futuro:** Se deja definida en `reglas/perfil-ict.yaml` la versión `ict-rd346-2027-rd958` con entrada en vigor el `2027-02-06` (`RD 958/2026`, DF 3ª y DF 7ª, publicado el `2026-11-05`), sin mezclar redacciones de vigencias distintas.

## 2026-12-04 — Campos desconocidos en fichas comerciales y modelo didáctico
- **Decisión:** Ningún campo técnico ausente en las fichas oficiales consultadas se inventa. Todo parámetro necesario para la simulación que no figure publicado (p. ej., pérdida de paso de salida Z en el módulo Televés 509812 o nivel máximo de entrada por canal en módulos que solo declaran salida máx. EN 50083) se registra en `unknownFields`, se documenta en `docs/fuentes.md` y usa un valor explícito del perfil didáctico etiquetado como `Estimació didàctica` en el medidor, en la traza y en el PDF.
- **Reducción multicanal:** Cuando una ficha comercial de banda ancha/amplificador no especifica tabla o fórmula propia de reducción multicanal, se aplica el modelo didáctico explícito $L_{\max,\text{eff}} = L_{\max} - 7{,}5\log_{10}(N - 1)$ para $N \ge 2$ canales, marcado como `Estimació didàctica`.

## 2026-12-04 — Modelo de puertos F, puentes Z y terminaciones de 75 Ω
- **Decisión:** Cada módulo monocanal dispone de 4 puertos RF (`rf_in_a`, `rf_in_b` en bus de entrada; `rf_out_a`, `rf_out_b` en bus de salida) y 1 puerto de alimentación (`dc_in`). El tipo de enlace `bridge_z` valida pertenencia a la misma familia física (`T12`, `SZB`, `ALCAD_ZG`, `DID_Z`) y rechaza uniones entre familias distintas o puertos sin familia Z (`F/Z incompatible`). Las terminaciones `75 Ω` (`televes-4061`, `alcad-rc-110`) usan conector `F_male` y enlace `direct_f` sobre puertos `F_female` libres.
