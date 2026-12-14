<img src="assets/icon.svg" width="64" height="64" alt="">

# Simulador RITS · Capçaleres ICT TDT (M0237)

Simulador didáctico estático sin backend para el módulo profesional **M0237 Infraestructures comunes de telecomunicació en habitatges i edificis** (FP). Permite al alumnado leer el enunciado de la práctica, seleccionar libremente equipos comerciales y didácticos, montarlos y cablearlos en 2D dentro del RITS con simbología normalizada UNE-EN 60617, medir niveles UHF con comparador A/B, verificar el cumplimiento normativo (RD 346/2011 y RD 250/2025) y exportar un informe técnico A4 en PDF junto con el proyecto en JSON.

- **URL pública (GitHub Pages):** https://ddelapaz1.github.io/simulador-rits/
- **Estado actual:** **Fase 1 completada y desplegada** (núcleo vertical con Práctica 1 en catalán). Ver [docs/progreso.md](docs/progreso.md) para el alcance de Fases 2 y 3.

---

## Instalación y comandos

Requisitos: **Node.js ≥ 22** y **npm ≥ 10**. (Opcional: `swift` en macOS para renderizado local de páginas PDF a PNG).

```bash
npm install
npm run dev          # Servidor de desarrollo Vite en local
npm run typecheck    # Comprobación estricta TypeScript (tsc --noEmit)
npm run lint         # Análisis estático ESLint sobre src/, tests/ y scripts/
npm test             # Batería de pruebas unitarias e integración (Vitest)
npm run build        # Compilación de producción en ./dist (base configurable via VITE_BASE_PATH)
npm run test:e2e     # Pruebas E2E de aula en Chromium y Firefox a 1366×768 (Playwright)
npm run docs:fuentes # Regenera docs/fuentes.md a partir de src/catalog/
npm run pdf:samples  # Genera los 4 PDFs de ejemplo en docs/evidencias-fase1/pdfs/
```

---

## Despliegue en GitHub Pages

El proyecto compila a estático puro con ruta base configurable en `vite.config.ts` (`VITE_BASE_PATH || './'`) y enrutado hash (`#/...`).

El flujo [.github/workflows/deploy-pages.yml](.github/workflows/deploy-pages.yml) ejecuta automáticamente en cada push a `main`:
1. `npm ci`
2. `npm run typecheck && npm run lint`
3. `npm test`
4. `VITE_BASE_PATH=/simulador-rits/ npm run build`
5. Publicación de `./dist` mediante `actions/configure-pages@v5`, `actions/upload-pages-artifact@v3` y `actions/deploy-pages@v4`.

No utiliza claves ni servicios externos en tiempo de ejecución.

---

## Arquitectura del repositorio

```text
├── docs/
│   ├── decisiones.md        # Decisiones de arquitectura, fórmulas e interpretaciones normativas
│   ├── fuentes.md           # Procedencia verificada de fichas oficiales y campos didácticos
│   ├── glossari.md          # Glosario técnico bilingüe catalán-castellano
│   ├── normativa.md         # Verificación literal del BOE (RD 346/2011, RD 250/2025, RD 958/2026)
│   └── progreso.md          # Estado por fases y pendientes para revisión docente
├── public/fonts/            # Fuentes TTF DejaVuSans incrustadas en los PDFs (soporte l·l, Ω, µ)
├── reglas/perfil-ict.yaml   # Perfil normativo declarativo versionado por vigencia
├── scripts/                 # Generadores de docs/fuentes.md, PDFs de muestra y render PNG Swift
├── src/
│   ├── contracts/           # Esquemas TypeScript versionados (proyecto, catálogo, RF, ICT)
│   ├── curriculum/          # Criterios literales M0237 (RA2–RA6) en catalán
│   ├── symbols/             # Primitivas vectoriales normalizadas UNE-EN 60617
│   ├── domain/              # Motor RF puro, validador F/Z/CC, perfil ICT, variantes y SHA-256
│   ├── catalog/             # Catálogo comercial (Televés, Ikusi, Alcad) + modelos didácticos
│   ├── scenarios/           # Enunciados, soluciones de referencia y fixtures
│   ├── i18n/                # Diccionarios catalán (activo) y castellano (preparado Fase 3)
│   ├── state/               # Store con deshacer/rehacer, autoguardado localStorage y JSON I/O
│   ├── components/          # Editor 2D (@xyflow/react), medidor comparador, verificación y entrega
│   └── pdf/                 # Exportador PDF A4 vectorial en cliente/Node (pdf-lib + fontkit)
└── tests/                   # Pruebas unitarias (domain, catalog, ui, pdf) y E2E Playwright
```

---

## Manual breu d'aula (en català)

1. **1. Enunciat:** Introdueix el teu nom o identificador i el teu grup per generar la teva **llavor efectiva** personalitzada. Llegeix els múltiplexs UHF obligatoris, la consigna de sortida (`96,0 ± 1,5 dBµV`), les pèrdues de les preses extremes i els criteris M0237 treballats.
2. **2. Muntar:** Afegeix des del catàleg (esquerra) l'antena UHF, els mòduls amplificadors monocanal, les càrregues terminals de `75 Ω`, la font d'alimentació de `+24 Vcc` i la sortida troncal RITS. Pots consultar la **Fitxa tècnica** de cada equip en qualsevol moment. Fes clic sobre cada equip per ajustar-ne el canal UHF (C21–C48) i el guany a l'inspector dret.
3. **3. Cablejar:** Connecta els ports arrossegant al llenç o amb l'**Assistent accessible de cablejat** (també operable 100 % amb teclat). Tria cable coaxial RG-6, **pont Z** compatible amb la família dels mòduls o alimentació CC de `24 V`. Pots roscar qualsevol càrrega F de `75 Ω` a qualsevol port F femella lliure, independentment del fabricant. Les preses IEC requereixen càrregues IEC. El sistema rebutja automàticament enllaços F/Z incompatibles, encreuaments RF/CC, ports ocupats i llaços RF.
4. **4. Mesurar:** Connecta el mesurador virtual a la sortida de l'antena, als ports intermedis o a la sortida de capçalera. Activa **Comparar A / B** per veure les diferències en dB sobre el mateix eix i desplega la **Traça pas a pas** de cada múltiplex. Recorda que es tracta d'un **espectre simulat (estimació didàctica)**.
5. **5. Verificar:** Revisa els resultats en tres capes (*Objectius de l'enunciat*, *Funcionament de l'equip* i *Reglament ICT*) i el pressupost estimat de material `[D]`.
6. **6. Lliurar:** Redacta les teves observacions tècniques, comprova la **llavor efectiva** i l'**empremta SHA-256**, i descarrega tant l'**informe PDF A4** com el **fitxer JSON** (el navegador desa automàticament la sessió local, però cal exportar ambdós fitxers per entregar-los al professorat).

> **Mode docent (`#/docent`):** Previst a la **Fase 2** (pendent d'implementació després de la revisió docent de la Fase 1). Permetrà importar el JSON de l'alumnat, verificar la coherència de la seva empremta SHA-256 i inspeccionar solucions de referència i avaries per llavor.

---

## Guía para ampliar el simulador

### Añadir un modelo al catálogo (`src/catalog/`)
1. Añade un objeto `CatalogEquipmentModel` en el módulo de su familia (`antennas.ts`, `monocanals.ts`, `passives.ts` o `accessories.ts`), usando las plantillas de `portTemplates.ts`.
2. Para modelos comerciales, consigna únicamente cifras verificadas en la ficha oficial e incluye entradas en `provenance` (documento, revisión, página/tabla, URL y fecha). Todo parámetro necesario ausente en ficha se declara en `unknownFields` con su valor didáctico explícito.
3. Para modelos ficticios de aula, usa referencia `DID-...` y `isDidactic: true`.
4. Ejecuta `npm run docs:fuentes && npm test` para actualizar `docs/fuentes.md` y validar el catálogo.

### Añadir un escenario o variante de práctica (`src/scenarios/`)
1. Crea un archivo `PracticeScenario` (`phase`, `baseSeed`, `referenceAntennaGainDbi`, `totalOutletsServed`, `muxes`, `outletLossProfiles`, `curriculumCriteriaIds` desde `src/curriculum/m0237.ts`).
2. Regístralo en `src/scenarios/index.ts` dentro de `SCENARIOS` / `SCENARIOS_BY_ID`.
3. Añade un builder de solución de referencia y un test de ≥ 50 variantes de alumno en `tests/catalog/`.

### Añadir o versionar reglas ICT (`reglas/perfil-ict.yaml` y `src/domain/ict/evaluator.ts`)
1. Contrasta el texto literal y fecha de vigencia en el BOE y documéntalo en `docs/normativa.md`.
2. Añade un nuevo bloque de vigencia en `reglas/perfil-ict.yaml` (`validFrom` / `validTo`) sin mezclar redacciones de fechas distintas.
3. Implementa la evaluación en `src/domain/ict/evaluator.ts` respetando el paso de redondeo del perfil y añade las pruebas de frontera en `tests/domain/ictProfile.test.ts`.

### Añadir averías (preparado en motor para Fase 2)
El motor RF (`src/domain/rf/simulator.ts`) ya soporta `ProjectDocument.activeFaults` con los tipos `faulty_connector`, `cut_cable`, `failed_module`, `failed_psu`, `faulty_z_bridge` y `altered_config` verificados en `tests/domain/rfEngine.test.ts`.
