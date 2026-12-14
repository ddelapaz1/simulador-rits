import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { PdfFontBuffers } from '../pdf/types';
import {
  buildExportFilename,
  downloadProjectJson,
  triggerBlobDownload,
} from '../state/projectStorage';
import { useProjectStore } from '../state/useProjectStore';

let cachedFontsPromise: Promise<PdfFontBuffers> | null = null;

async function loadPdfFonts(): Promise<PdfFontBuffers> {
  if (!cachedFontsPromise) {
    cachedFontsPromise = (async () => {
      const base = import.meta.env.BASE_URL.endsWith('/')
        ? import.meta.env.BASE_URL
        : `${import.meta.env.BASE_URL}/`;
      const [regRes, boldRes] = await Promise.all([
        fetch(`${base}fonts/DejaVuSans.ttf`),
        fetch(`${base}fonts/DejaVuSans-Bold.ttf`),
      ]);
      if (!regRes.ok || !boldRes.ok) {
        throw new Error(`No s'han pogut carregar les fonts TTF (${regRes.status}/${boldRes.status}).`);
      }
      const [regBuf, boldBuf] = await Promise.all([regRes.arrayBuffer(), boldRes.arrayBuffer()]);
      return {
        regular: new Uint8Array(regBuf),
        bold: new Uint8Array(boldBuf),
      };
    })().catch((err) => {
      cachedFontsPromise = null;
      throw err;
    });
  }
  return cachedFontsPromise;
}

export const DeliveryPanel: React.FC = () => {
  const { t } = useTranslation();
  const { state, catalogMap, updateObservations, importProjectJson } = useProjectStore();
  const { project, scenario, simulation, verification } = state;

  const [pdfBusy, setPdfBusy] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [copiedFp, setCopiedFp] = useState(false);
  const [importOkMsg, setImportOkMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const previewFingerprintRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  useEffect(() => {
    if (
      previewUrl &&
      previewFingerprintRef.current &&
      previewFingerprintRef.current !== project.fingerprintSha256
    ) {
      previewFingerprintRef.current = null;
      setPreviewUrl(null);
    }
  }, [previewUrl, project.fingerprintSha256]);

  const buildPdfBytes = async (): Promise<Uint8Array> => {
    const [fonts, { generateReportPdf }] = await Promise.all([
      loadPdfFonts(),
      import('../pdf/generateReportPdf'),
    ]);
    return generateReportPdf({
      project,
      scenario,
      catalogMap,
      simulation,
      verification,
      fonts,
    });
  };

  const handleDownloadPdf = async () => {
    setPdfBusy(true);
    setPdfError(null);
    try {
      const bytes = await buildPdfBytes();
      const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
      triggerBlobDownload(blob, buildExportFilename(project, 'pdf'));
    } catch (err) {
      setPdfError(err instanceof Error ? err.message : t('delivery.pdfError'));
    } finally {
      setPdfBusy(false);
    }
  };

  const handlePreviewPdf = async () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      previewFingerprintRef.current = null;
      setPreviewUrl(null);
      return;
    }
    setPdfBusy(true);
    setPdfError(null);
    try {
      const bytes = await buildPdfBytes();
      const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      previewFingerprintRef.current = project.fingerprintSha256;
      setPreviewUrl(url);
    } catch (err) {
      setPdfError(err instanceof Error ? err.message : t('delivery.pdfError'));
    } finally {
      setPdfBusy(false);
    }
  };

  const handleCopyFingerprint = async () => {
    try {
      await navigator.clipboard.writeText(project.fingerprintSha256);
      setCopiedFp(true);
      setTimeout(() => setCopiedFp(false), 2000);
    } catch {
      // Clipboard might be restricted in headless contexts
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setImportOkMsg(null);
    const text = await file.text();
    const res = importProjectJson(text);
    if (res.ok) {
      setImportOkMsg(t('delivery.importSuccess'));
    }
  };

  return (
    <section className="step-page" aria-labelledby="delivery-title" data-testid="step-6-page">
      <div className="delivery-grid">
        {/* Identity & Fingerprint */}
        <div className="panel-card">
          <h1 id="delivery-title" className="page-title">
            {t('delivery.title')}
          </h1>

          <div className="identity-summary-box">
            <div className="kv-row">
              <span>{t('step1.studentNameLabel')}:</span>
              <strong>{project.student.nameOrId || t('app.studentMissing')}</strong>
            </div>
            <div className="kv-row">
              <span>{t('step1.studentGroupLabel')}:</span>
              <strong>{project.student.group || '—'}</strong>
            </div>
            <div className="kv-row">
              <span>{t('step1.effectiveSeedLabel')}:</span>
              <code data-testid="delivery-seed">{project.effectiveSeed}</code>
            </div>
            {scenario.statementCode && (
              <div className="kv-row">
                <span>{t('step1.statementCodeLabel')}:</span>
                <code data-testid="delivery-statement-code">{scenario.statementCode}</code>
              </div>
            )}
            <div className="kv-row">
              <span>{t('step1.ictProfileLabel')}:</span>
              <span>
                {project.ictProfileId} ({project.statementDate})
              </span>
            </div>
          </div>

          <div className="fingerprint-box">
            <div className="fingerprint-header">
              <strong>{t('delivery.fingerprintLabel')}</strong>
              <button
                type="button"
                className="btn btn-secondary btn-xs"
                onClick={handleCopyFingerprint}
                data-testid="btn-copy-fingerprint"
              >
                {copiedFp ? t('actions.copied') : t('actions.copyFingerprint')}
              </button>
            </div>
            <code className="fingerprint-hash" data-testid="delivery-fingerprint">
              {project.fingerprintSha256}
            </code>
          </div>

          <div className="form-field">
            <label htmlFor="delivery-observations">{t('delivery.observationsLabel')}</label>
            <p className="caption-muted">{t('delivery.observationsPrompt')}</p>
            <textarea
              id="delivery-observations"
              rows={5}
              value={project.observations}
              onChange={(e) => updateObservations(e.target.value)}
              placeholder={t('delivery.observationsPlaceholder')}
              data-testid="textarea-observations"
            />
          </div>
        </div>

        {/* Export PDF & JSON */}
        <div className="panel-card">
          <h2 className="card-title">{t('delivery.pdfSectionTitle')}</h2>
          <p className="caption-muted">{t('delivery.pdfAlwaysAvailable')}</p>

          <div className="export-actions-stack">
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleDownloadPdf}
              disabled={pdfBusy}
              data-testid="btn-download-pdf"
            >
              {pdfBusy ? t('delivery.pdfGenerating') : t('actions.downloadPdf')}
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handlePreviewPdf}
              disabled={pdfBusy}
              data-testid="btn-preview-pdf"
            >
              {previewUrl ? t('actions.hidePreview') : t('actions.previewPdf')}
            </button>
          </div>

          {pdfError && (
            <div className="alert alert-error" role="alert" data-testid="pdf-error-alert">
              {pdfError}
            </div>
          )}

          {previewUrl && (
            <div className="pdf-preview-frame-box">
              <iframe
                src={previewUrl}
                title={t('delivery.pdfSectionTitle')}
                className="pdf-preview-iframe"
                data-testid="pdf-preview-iframe"
              />
            </div>
          )}

          <hr className="divider" />

          <h2 className="card-title">{t('delivery.jsonSectionTitle')}</h2>
          <div className="inline-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => downloadProjectJson(project)}
              data-testid="btn-export-json-delivery"
            >
              {t('actions.exportJson')}
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => fileInputRef.current?.click()}
              data-testid="btn-import-json-delivery"
            >
              {t('actions.importJson')}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleImportFile}
              className="visually-hidden"
              data-testid="input-import-json-delivery"
              aria-label={t('actions.importJson')}
            />
          </div>

          {importOkMsg && (
            <div className="banner banner-success" role="status">
              {importOkMsg}
            </div>
          )}
        </div>
      </div>

      {/* Chronological Action Log */}
      <div className="panel-card" data-testid="action-log-section">
        <h2 className="card-title">
          {t('delivery.actionLogTitle')} ({project.actionLog.length})
        </h2>
        {project.actionLog.length === 0 ? (
          <p className="caption-muted">{t('delivery.actionLogEmpty')}</p>
        ) : (
          <div className="table-scroll">
            <table className="data-table compact-table" data-testid="action-log-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Data / Hora</th>
                  <th>Tipus d'acció</th>
                  <th>Descripció</th>
                </tr>
              </thead>
              <tbody>
                {project.actionLog.map((entry, idx) => (
                  <tr key={entry.id}>
                    <td className="num-cell">{idx + 1}</td>
                    <td className="num-cell">
                      {new Date(entry.timestamp).toLocaleString('ca-ES', {
                        hour12: false,
                      })}
                    </td>
                    <td>
                      <span className="badge badge-neutral">
                        {t(`delivery.actionTypes.${entry.type}`)}
                      </span>
                    </td>
                    <td>{entry.summaryCa}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
};
