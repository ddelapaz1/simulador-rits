# Progreso del proyecto — Simulador RITS (M0237)

Última actualización: 2026-12-05

## Estado por fases
- **Fase 1 (Núcleo vertical con Práctica 1):** **Completada** (pendiente de revisión docente de normativa y fichas antes de iniciar Fase 2).
- **Fase 2 (Banda ancha, central programable, prácticas 2–4, modo docente, presupuesto ampliado):** Pendiente (bloqueada hasta confirmación docente tras Fase 1).
- **Fase 3 (Traducción al castellano, práctica 5 LTE/5G, figura de ruido/C/N en interfaz y vista 3D):** Pendiente.

## Tareas Fase 1 (Completadas)
- [x] Inspección inicial del repositorio (`assets/icon.svg`, `README.md`) y entorno macOS/Node 22.
- [x] Verificación normativa literal en el BOE (`RD 346/2011`, `RD 250/2025`, `RD 391/2019`, `RD 958/2026`) → [docs/normativa.md](normativa.md) y [reglas/perfil-ict.yaml](../reglas/perfil-ict.yaml).
- [x] Arquitectura, contratos versionados (`src/contracts/`), currículo M0237 (`src/curriculum/m0237.ts`), simbología UNE-EN 60617 (`src/symbols/iec60617.ts`) y glosario (`docs/glossari.md`).
- [x] Motor RF puro, validador F/Z/CC/lazos RF, evaluador ICT en 3 capas, variantes por alumno y huella SHA-256 canónica (`src/domain/`), con pruebas paso a paso y casos límite obligatorios (`tests/domain/`).
- [x] Catálogo verificado Fase 1 con 26 equipos (19 comerciales Televés/Ikusi/Alcad + 7 didácticos), generador automático de [docs/fuentes.md](fuentes.md) y Práctica 1 verificada sobre 60 variantes de alumno (`src/catalog/`, `src/scenarios/`, `tests/catalog/`).
- [x] Interfaz completa en catalán en 6 pasos para `1366 × 768` con editor 2D (`@xyflow/react`), asistente de cableado por clic/teclado, medidor con comparador A/B y trazas, verificación en 3 capas, presupuesto `[D]` y persistencia `localStorage` + JSON (`src/i18n/`, `src/state/`, `src/components/`).
- [x] Exportador PDF A4 vectorial en catalán (`src/pdf/`) con `DejaVuSans.ttf` incrustada (`l·l`, `Ω`, `µ`), esquema normalizado con leyenda, espectros vectoriales, tablas con cabecera repetida y 4 PDFs de muestra renderizados a PNG (`docs/evidencias-fase1/`).
- [x] Pruebas E2E Playwright en Chromium y Firefox a `1366 × 768` (flujo completo Apte/No apte, flujo solo teclado, recarga `localStorage` y PDF incompleto).
- [x] Flujo GitHub Actions y despliegue estático en GitHub Pages.

## Mejoras tras la primera revisión docente (2026-12-04)
- [x] Vista física con carátulas vectoriales de los equipos (Televés T.12, fuente 549812, Ikusi SZB, didácticos) y conmutador Física/Esquema.
- [x] Soporte con carril Televés 5239 (y carril didáctico) obligatorio antes de los módulos; montaje contiguo por posiciones.
- [x] Puentes Z de medida fija (solo entre contiguos, en ambos sentidos) y puentes de alimentación en cadena con control de consumo máximo de la fuente.
- [x] Contratos 1.1.0, pruebas de dominio (`tests/domain/rackMounting.test.ts`), UI y E2E actualizadas.

## Mejoras tras la segunda revisión docente (2026-12-05)
- [x] Puentes Z Televés alineados exactamente con los conectores F y arnés de alimentación sobre los conectores PWR.
- [x] Puentes Z en diagonal y opción «Canviar posició» (botón derecho) que gira la cadena del bus.
- [x] Cargas de 75 Ω roscadas sobre el conector en la vista física (y roscado automático al soltarlas sobre un F libre).
- [x] Módulos T12 FM/DAB (509012), banda III/DAB (508312) y FI satélite (508012).
- [x] Catálogo en submenús desplegables y colocación de equipos arrastrándolos al lienzo.
- [x] Fallo «desaparece el esquema al arrastrar en la vista física»: el lienzo controlado no devolvía a React Flow las medidas de los nodos (`measured`); corregido (pendiente de confirmación en el aula, no se reproducía en las pruebas automáticas).
- [x] Antenas FM (Televés 1201), DAB (Televés 1050), FM + DAB (Iskra DAB+FM F) y parabólica QSD85 + LNB (Televés 7903 + 7475), con aviso de banda incompatible.
- [x] Cable coaxial RG-6 realista en la vista física (cubierta blanca, curva natural y conectores F de compresión roscados).
- [x] Salida a distribución como tubo corrugado con dos cables (MATV + SAT1 y MATV + SAT2) y error si falta el segundo cable (red duplicada, RD 346/2011). La verificación incluye la regla «dos coaxiales MATV+SAT1 / MATV+SAT2» aunque no haya parabólicas.
- [x] Recinto RITS en la vista física: antenas en el exterior y cables por la canalización de enlace superior (tubo corrugado + pasamuros).
- [x] Animación de roscado (≈ 1 s, sentido horario) al conectar una carga de 75 Ω sobre un conector F.

## Alcance pendiente para fases posteriores
### Fase 2 (pendiente de autorización tras revisión docente)
- Incorporar amplificadores de banda ancha y centrales programables al catálogo activo de la interfaz.
- Implementar prácticas 2 (*Senyal fort a l'entrada*), 3 (*Recepció homogènia amb banda ampla*, incluida variante ≥ 30 tomas) y 4 (*Localització i reparació d'avaries* con formulario previo de hipótesis y secuencia de intervención).
- Añadir la acción «Substituir» conservando enlaces compatibles.
- Habilitar la ruta `#/docent` (importación y recalculo de JSON del alumno, comprobación de huella SHA-256, visualización de soluciones de referencia y averías por semilla).
- Completar revisión de precios de tarifa comercial verificables frente a los precios didácticos `[D]`.

### Fase 3 (pendiente)
- Activar selector de idioma catalán/castellano (`src/i18n/locales/es.ts`) conservando el proyecto abierto.
- Implementar práctica 5 de filtrado LTE/5G (`> 694 MHz`, `[D]`).
- Mostrar estimación de figura de ruido (Friis) y C/N por canal (`[D]`).
- Añadir pestaña bajo demanda «Vista 3D» de solo lectura sincronizada con el 2D (`[O]`).

## Puntos abiertos para revisión docente al cierre de Fase 1
1. Confirmar en `docs/normativa.md` y `reglas/perfil-ict.yaml` la interpretación operativa de los apartados `4.3`, `4.4.2` y `4.5` del Anexo I del RD 346/2011 (vigencia actual `2026-12-04` con DF 1ª del RD 250/2025 y perfil futuro `2027-02-06` del RD 958/2026).
2. Validar en `docs/fuentes.md` los parámetros marcados en `unknownFields` como estimación didáctica por ausencia en fichas oficiales (pérdidas de paso en bus Z de Televés 509812 y salida Z en Ikusi SZB-148, pérdidas de inserción de puentes Z `0,2 dB` y nivel máximo de entrada `85 dBµV`), así como los precios didácticos `[D]` de Televés e Ikusi.
3. Confirmar la terminología catalana adoptada en `docs/glossari.md`.
