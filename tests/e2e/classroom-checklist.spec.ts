import fs from 'node:fs';
import path from 'node:path';
import { expect, test, type Download, type Page } from '@playwright/test';

const SCREENSHOTS_DIR = path.resolve('docs/evidencias-fase1/screenshots');

async function readDownloadBuffer(download: Download): Promise<Buffer> {
  const filePath = await download.path();
  if (!filePath) throw new Error('Download path missing');
  return fs.readFileSync(filePath);
}

async function addModel(page: Page, modelId: string): Promise<void> {
  const button = page.getByTestId(`btn-add-model-${modelId}`);
  if (!(await button.isVisible())) {
    // El catàleg està organitzat en submenús desplegables: s'obre el grup de l'equip.
    await page
      .getByTestId(`catalog-card-${modelId}`)
      .locator('xpath=ancestor::div[contains(@class,"catalog-group")][1]//button[contains(@class,"catalog-group-toggle")]')
      .click();
  }
  await button.click();
}

async function openCatalogGroupByKeyboard(page: Page, groupKey: string): Promise<void> {
  await tabUntilFocused(page, `catalog-group-toggle-${groupKey}`, 200);
  const expanded = await page.getByTestId(`catalog-group-toggle-${groupKey}`).getAttribute('aria-expanded');
  if (expanded !== 'true') await page.keyboard.press('Enter');
}

async function selectNodeByClick(page: Page, nodeId: string): Promise<void> {
  const node = page.getByTestId(`rits-node-${nodeId}`);
  await node.scrollIntoViewIfNeeded();
  await node.click({ force: true });
  await expect(page.getByTestId('inspector-panel')).toBeVisible();
}

async function createWire(
  page: Page,
  opts: {
    srcNode: string;
    srcPort: string;
    dstNode: string;
    dstPort: string;
    linkType: 'coax_rg6' | 'bridge_z' | 'direct_f' | 'dc_power';
    catalogModelId?: string;
    lengthMeters?: number;
  },
): Promise<void> {
  await page.getByTestId('wiring-source-node').selectOption(opts.srcNode);
  await page.getByTestId('wiring-source-port').selectOption(opts.srcPort);
  await page.getByTestId('wiring-target-node').selectOption(opts.dstNode);
  await page.getByTestId('wiring-target-port').selectOption(opts.dstPort);
  await page.getByTestId('wiring-link-type').selectOption(opts.linkType);
  if (opts.catalogModelId) {
    await page.getByTestId('wiring-cable-model').selectOption(opts.catalogModelId);
  }
  if (opts.lengthMeters !== undefined) {
    await page.getByTestId('wiring-length').fill(String(opts.lengthMeters));
  }
  await page.getByTestId('btn-create-link').click();
}

async function tabUntilFocused(
  page: Page,
  targetTestId: string,
  maxTabs = 120,
  direction: 'forward' | 'backward' = 'forward',
): Promise<void> {
  const key = direction === 'backward' ? 'Shift+Tab' : 'Tab';
  for (let i = 0; i < maxTabs; i++) {
    const activeTestId = await page.evaluate(
      () => document.activeElement?.getAttribute('data-testid') ?? '',
    );
    if (activeTestId === targetTestId) return;
    await page.keyboard.press(key);
  }
  throw new Error(`Could not reach [data-testid="${targetTestId}"] within ${maxTabs} Tabs`);
}

test.describe('Llista de comprovació d’aula (1366×768 · Chromium & Firefox)', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
  });

  test('1. Flux complet Pràctica 1: muntatge, rebuig incompatible, calibratge, comparador A/B, Apte/No apte, PDF i JSON', async ({
    page,
  }, testInfo) => {
    const saveShots = testInfo.project.name === 'chromium';
    if (saveShots) {
      fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true });
    }

    // Pas 1: Identificació alumne i canvi de llavor efectiva
    await expect(page.getByTestId('step-1-page')).toBeVisible();
    const initialSeed = await page.getByTestId('effective-seed-display').textContent();
    await page.getByTestId('input-student-name').fill('Laura Garcia E2E');
    await page.getByTestId('input-student-group').fill('2n STI A');
    const studentSeed = await page.getByTestId('effective-seed-display').textContent();
    expect(studentSeed).not.toBe(initialSeed);
    expect(studentSeed).toContain('P01-2026-');

    if (saveShots) {
      await page.screenshot({ path: path.join(SCREENSHOTS_DIR, 'step1-enunciat.png') });
    }

    // Pas 2: Muntar equips des del catàleg
    await page.getByTestId('btn-start-build').click();
    await expect(page.getByTestId('step-2-page')).toBeVisible();

    await addModel(page, 'televes-149221'); // ant-1
    // Sense bastidor no es pot muntar cap mòdul T12
    await addModel(page, 'televes-509812');
    await expect(page.getByTestId('mount-error-banner')).toContainText('5239');
    await addModel(page, 'televes-5239');   // rack-1 (suport amb carril)
    await addModel(page, 'televes-549812'); // psu-1 (posicions 1-2)
    await addModel(page, 'televes-509812'); // mono-1
    await addModel(page, 'televes-509812'); // mono-2
    await addModel(page, 'televes-509812'); // mono-3
    await addModel(page, 'televes-509812'); // mono-4
    await addModel(page, 'televes-4061');   // load-1
    await addModel(page, 'televes-4061');   // load-2
    await addModel(page, 'rits-dist-out');  // rits-1
    await addModel(page, 'televes-543503'); // rep-1 (repartidor: dos cables de sortida)

    await page.getByTestId('btn-fit-view').click();

    // Assignar canals C22, C28, C35 i C44 als quatre monocanals
    for (const [nodeId, ch] of [
      ['mono-1', '22'],
      ['mono-2', '28'],
      ['mono-3', '35'],
      ['mono-4', '44'],
    ] as const) {
      await selectNodeByClick(page, nodeId);
      await page.getByTestId('inspector-channel-select').selectOption(ch);
    }

    // Pas 3: Cablejar i comprovar rebuig d'enllaç incompatible (RF amb DC)
    await page.getByTestId('step-tab-3').click();
    await expect(page.getByTestId('wiring-source-node')).toBeVisible();

    await page.getByTestId('wiring-source-node').selectOption('ant-1');
    await page.getByTestId('wiring-source-port').selectOption('rf_out');
    await page.getByTestId('wiring-target-node').selectOption('psu-1');
    await page.getByTestId('wiring-target-port').selectOption('dc_out');
    await page.getByTestId('btn-create-link').click();
    await expect(page.getByTestId('wiring-error-banner')).toBeVisible();

    if (saveShots) {
      await page.screenshot({ path: path.join(SCREENSHOTS_DIR, 'step3-cablejat-error.png') });
    }

    // Cablejat complet vàlid de la capçalera en Z + càrregues 75 Ω + alimentació 24 Vcc
    await createWire(page, {
      srcNode: 'ant-1',
      srcPort: 'rf_out',
      dstNode: 'mono-1',
      dstPort: 'rf_in_a',
      linkType: 'coax_rg6',
      catalogModelId: 'televes-214102',
      lengthMeters: 5,
    });
    await createWire(page, {
      srcNode: 'mono-1',
      srcPort: 'rf_in_b',
      dstNode: 'mono-2',
      dstPort: 'rf_in_a',
      linkType: 'bridge_z',
      catalogModelId: 'televes-5074',
    });
    await createWire(page, {
      srcNode: 'mono-2',
      srcPort: 'rf_in_b',
      dstNode: 'mono-3',
      dstPort: 'rf_in_a',
      linkType: 'bridge_z',
      catalogModelId: 'televes-5074',
    });
    await createWire(page, {
      srcNode: 'mono-3',
      srcPort: 'rf_in_b',
      dstNode: 'mono-4',
      dstPort: 'rf_in_a',
      linkType: 'bridge_z',
      catalogModelId: 'televes-5074',
    });
    await createWire(page, {
      srcNode: 'mono-4',
      srcPort: 'rf_in_b',
      dstNode: 'load-1',
      dstPort: 'rf_term',
      linkType: 'direct_f',
    });
    await createWire(page, {
      srcNode: 'load-2',
      srcPort: 'rf_term',
      dstNode: 'mono-1',
      dstPort: 'rf_out_a',
      linkType: 'direct_f',
    });
    await createWire(page, {
      srcNode: 'mono-1',
      srcPort: 'rf_out_b',
      dstNode: 'mono-2',
      dstPort: 'rf_out_a',
      linkType: 'bridge_z',
      catalogModelId: 'televes-5074',
    });
    await createWire(page, {
      srcNode: 'mono-2',
      srcPort: 'rf_out_b',
      dstNode: 'mono-3',
      dstPort: 'rf_out_a',
      linkType: 'bridge_z',
      catalogModelId: 'televes-5074',
    });
    await createWire(page, {
      srcNode: 'mono-3',
      srcPort: 'rf_out_b',
      dstNode: 'mono-4',
      dstPort: 'rf_out_a',
      linkType: 'bridge_z',
      catalogModelId: 'televes-5074',
    });
    // Sortida duplicada (RD 346/2011): repartidor → cable 1 (MATV+SAT1) i cable 2 (MATV+SAT2)
    await createWire(page, {
      srcNode: 'mono-4',
      srcPort: 'rf_out_b',
      dstNode: 'rep-1',
      dstPort: 'rf_in',
      linkType: 'coax_rg6',
      catalogModelId: 'televes-214102',
      lengthMeters: 1,
    });
    for (const [srcPort, dstPort] of [
      ['rf_out_1', 'rf_in'],
      ['rf_out_2', 'rf_in_2'],
    ] as const) {
      await createWire(page, {
        srcNode: 'rep-1',
        srcPort,
        dstNode: 'rits-1',
        dstPort,
        linkType: 'coax_rg6',
        catalogModelId: 'televes-214102',
        lengthMeters: 1,
      });
    }
    // Alimentació en cadena amb ponts entre equips contigus: font → mono-1 → mono-2 → mono-3 → mono-4
    await createWire(page, {
      srcNode: 'psu-1',
      srcPort: 'dc_out',
      dstNode: 'mono-1',
      dstPort: 'dc_in',
      linkType: 'dc_power',
    });
    for (const [a, b] of [
      ['mono-1', 'mono-2'],
      ['mono-2', 'mono-3'],
      ['mono-3', 'mono-4'],
    ] as const) {
      await createWire(page, { srcNode: a, srcPort: 'dc_in', dstNode: b, dstPort: 'dc_in', linkType: 'dc_power' });
    }

    await expect(page.getByTestId('wiring-errors-badge')).toHaveCount(0);
    await page.getByTestId('btn-toggle-wiring-assistant').click();
    await page.getByTestId('btn-fit-view').click();

    if (saveShots) {
      await page.screenshot({ path: path.join(SCREENSHOTS_DIR, 'step2-editor2d.png') });
    }

    // Pas 4: Mesurar sortida i calibrar guanys dels 4 monocanals fins a 96,0 dBµV
    await page.getByTestId('step-tab-4').click();
    await expect(page.getByTestId('step-4-page')).toBeVisible();

    const muxNodes = [
      { muxId: 'RGE1', nodeId: 'mono-1' },
      { muxId: 'MPE2', nodeId: 'mono-2' },
      { muxId: 'MAUT', nodeId: 'mono-3' },
      { muxId: 'MPE5', nodeId: 'mono-4' },
    ];
    const deltas = new Map<string, number>();
    for (const { muxId, nodeId } of muxNodes) {
      const cellText = await page.getByTestId(`meter-row-${muxId}`).locator('td').nth(2).textContent();
      const measured = parseFloat((cellText ?? '').replace(',', '.'));
      deltas.set(nodeId, 96.0 - measured);
    }

    await page.getByTestId('step-tab-2').click();
    await page.getByTestId('btn-fit-view').click();
    for (const { nodeId } of muxNodes) {
      await selectNodeByClick(page, nodeId);
      const currentVal = parseFloat(await page.getByTestId('inspector-gain-input').inputValue());
      const nextVal = Math.round((currentVal + (deltas.get(nodeId) ?? 0)) * 2) / 2;
      await page.getByTestId('inspector-gain-input').fill(String(nextVal));
    }

    // Tornar a Pas 4: comprovar espectre simulat, comparador A/B, traça i registre de mesura
    await page.getByTestId('step-tab-4').click();
    await expect(page.getByTestId('spectrum-didactic-label')).toContainText('Espectre simulat');
    await page.getByTestId('toggle-compare-ab').check();
    await expect(page.getByTestId('meter-point-b')).toBeVisible();
    await expect(page.getByTestId('meter-agg-power-b')).toBeVisible();

    await page.getByTestId('btn-trace-RGE1').click();
    await expect(page.getByTestId('trace-panel-RGE1')).toBeVisible();

    await page.getByTestId('btn-record-measurement').click();
    await expect(page.getByTestId('measurement-recorded-banner')).toBeVisible();

    if (saveShots) {
      await page.screenshot({ path: path.join(SCREENSHOTS_DIR, 'step4-mesurador-ab.png') });
    }

    // Pas 5: Verificació Apte
    await page.getByTestId('step-tab-5').click();
    await expect(page.getByTestId('step-5-page')).toBeVisible();
    await page.getByTestId('btn-run-verification').click();
    await expect(page.getByTestId('verification-global-status')).toContainText(
      'Compleix tots els requisits aplicables',
    );
    await expect(page.getByTestId('count-no-compleix')).toContainText('0');
    await expect(page.getByTestId('budget-section')).toBeVisible();

    if (saveShots) {
      await page.screenshot({ path: path.join(SCREENSHOTS_DIR, 'step5-verificacio-apte.png') });
    }

    // Pas 6: Observacions amb l·l, registre d'accions, descàrrega de PDF i JSON
    await page.getByTestId('step-tab-6').click();
    await expect(page.getByTestId('step-6-page')).toBeVisible();
    await page
      .getByTestId('textarea-observations')
      .fill("Instal·lació col·lectiva calibrada en paral·lel sense reflexions als ports Z.");

    const [pdfDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('btn-download-pdf').click(),
    ]);
    const pdfBuf = await readDownloadBuffer(pdfDownload);
    expect(pdfBuf.subarray(0, 5).toString('ascii')).toBe('%PDF-');
    expect(pdfBuf.length).toBeGreaterThan(50_000);

    const [jsonDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('btn-export-json-delivery').click(),
    ]);
    const jsonBuf = await readDownloadBuffer(jsonDownload);
    const parsed = JSON.parse(jsonBuf.toString('utf-8')) as {
      fingerprintSha256: string;
      effectiveSeed: string;
      nodes: unknown[];
    };
    expect(parsed.effectiveSeed).toBe(studentSeed);
    expect(parsed.fingerprintSha256).toMatch(/^[0-9a-f]{64}$/);
    expect(parsed.nodes.length).toBe(11);

    if (saveShots) {
      await page.screenshot({ path: path.join(SCREENSHOTS_DIR, 'step6-lliurar.png') });
    }

    // Provocar un fallament realista (guany màxim a MPE2 -> >113 dBµV i desnivell >3 dB)
    await page.getByTestId('step-tab-2').click();
    await selectNodeByClick(page, 'mono-2');
    await page.getByTestId('inspector-gain-input').fill('50');
    await page.getByTestId('step-tab-5').click();
    await expect(page.getByTestId('verification-global-status')).toContainText(
      'No compleix algun requisit aplicable',
    );
    await expect(page.getByTestId('count-no-compleix')).not.toContainText('0 No compleix');

    if (saveShots) {
      await page.screenshot({ path: path.join(SCREENSHOTS_DIR, 'step5-verificacio-fallit.png') });
    }
  });

  test('2. Muntar, cablejar i mesurar la Pràctica 1 només amb teclat', async ({ page }) => {
    // Navegar per les pestanyes amb fletxes del teclat
    await tabUntilFocused(page, 'step-tab-1');
    await page.keyboard.press('ArrowRight');
    await expect(page.getByTestId('step-2-page')).toBeVisible();

    // Afegir antena, bastidor, monocanal i sortida RITS només amb Tab + Enter
    // (els grups del catàleg es despleguen amb Enter)
    await openCatalogGroupByKeyboard(page, 'antennas');
    await tabUntilFocused(page, 'btn-add-model-televes-149221');
    await page.keyboard.press('Enter');
    await openCatalogGroupByKeyboard(page, 'racks');
    await tabUntilFocused(page, 'btn-add-model-televes-5239', 200);
    await page.keyboard.press('Enter');
    await openCatalogGroupByKeyboard(page, 'monocanal');
    await tabUntilFocused(page, 'btn-add-model-televes-509812', 200);
    await page.keyboard.press('Enter');
    await openCatalogGroupByKeyboard(page, 'other');
    await tabUntilFocused(page, 'btn-add-model-rits-dist-out');
    await page.keyboard.press('Enter');

    await expect(page.getByTestId('rits-node-ant-1')).toBeVisible();
    await expect(page.getByTestId('rits-node-mono-1')).toBeVisible();
    await expect(page.getByTestId('rits-node-rits-1')).toBeVisible();

    // Obrir assistent de cablejat per teclat i connectar ant-1 -> mono-1
    await tabUntilFocused(page, 'btn-toggle-wiring-assistant');
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('wiring-source-node')).toBeVisible();

    await tabUntilFocused(page, 'wiring-source-node');
    await page.keyboard.type('ant-1');
    await expect(page.getByTestId('wiring-source-node')).toHaveValue('ant-1');
    await tabUntilFocused(page, 'wiring-target-node');
    await page.keyboard.type('mono-1');
    await expect(page.getByTestId('wiring-target-node')).toHaveValue('mono-1');
    await tabUntilFocused(page, 'btn-create-link');
    await page.keyboard.press('Enter');

    await expect(page.locator('.links-list-details summary')).toContainText('(1)');

    // Saltar al mesurador per teclat des de la barra de pestanyes (roving tabindex al tab actiu step-tab-2)
    await tabUntilFocused(page, 'step-tab-2', 180, 'backward');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await expect(page.getByTestId('step-4-page')).toBeVisible();

    await tabUntilFocused(page, 'toggle-compare-ab');
    await page.keyboard.press('Space');
    await expect(page.getByTestId('meter-point-b')).toBeVisible();
    await expect(page.getByTestId('meter-mux-table')).toBeVisible();
  });

  test('3. Recarregar la pàgina a meitat de muntatge i recuperar el treball', async ({ page }) => {
    await page.getByTestId('input-student-name').fill('Alumne Recàrrega');
    await page.getByTestId('input-student-group').fill('2n STI B');
    await page.getByTestId('btn-start-build').click();

    await addModel(page, 'televes-149221');
    await addModel(page, 'televes-5239');
    await addModel(page, 'televes-509812');
    await addModel(page, 'televes-549812');
    await page.getByTestId('step-tab-3').click();
    await createWire(page, {
      srcNode: 'ant-1',
      srcPort: 'rf_out',
      dstNode: 'mono-1',
      dstPort: 'rf_in_a',
      linkType: 'coax_rg6',
      catalogModelId: 'televes-214102',
      lengthMeters: 8,
    });

    await page.reload();

    await expect(page.getByTestId('recovery-banner')).toBeVisible();
    await expect(page.getByTestId('header-student-summary')).toContainText('Alumne Recàrrega');
    await expect(page.getByTestId('step-tab-2')).toContainText('4');
    await page.getByTestId('step-tab-3').click();
    await expect(page.locator('.links-list-details summary')).toContainText('(1)');
  });

  test('4. Generar i descarregar PDF amb un muntatge sense acabar', async ({ page }) => {
    await page.getByTestId('input-student-name').fill('Alumne Incomplet E2E');
    await page.getByTestId('btn-start-build').click();

    await addModel(page, 'televes-149221');
    await addModel(page, 'televes-5239');
    await addModel(page, 'televes-509812');

    await page.getByTestId('step-tab-6').click();
    await expect(page.getByTestId('step-6-page')).toBeVisible();

    const [pdfDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('btn-download-pdf').click(),
    ]);
    const pdfBuf = await readDownloadBuffer(pdfDownload);
    expect(pdfBuf.subarray(0, 5).toString('ascii')).toBe('%PDF-');
    expect(pdfBuf.length).toBeGreaterThan(50_000);
  });
});
