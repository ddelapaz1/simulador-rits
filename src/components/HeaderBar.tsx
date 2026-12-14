import React, { useRef } from "react";
import { useTranslation } from "react-i18next";
import { Download, FileWarning, Redo2, Undo2, Upload } from "lucide-react";
import { downloadProjectJson } from "../state/projectStorage";
import { useProjectStore } from "../state/useProjectStore";

export type StepNumber = 1 | 2 | 3 | 4 | 5 | 6;

export interface HeaderBarProps {
  activeStep: StepNumber;
  onSelectStep: (step: StepNumber) => void;
}

const STEP_LIST: { num: StepNumber; key: string }[] = [
  { num: 1, key: "steps.step1" },
  { num: 2, key: "steps.step2" },
  { num: 3, key: "steps.step3" },
  { num: 4, key: "steps.step4" },
  { num: 5, key: "steps.step5" },
  { num: 6, key: "steps.step6" },
];

export const HeaderBar: React.FC<HeaderBarProps> = ({
  activeStep,
  onSelectStep,
}) => {
  const { t } = useTranslation();
  const {
    state,
    canUndo,
    canRedo,
    undo,
    redo,
    importProjectJson,
    clearImportError,
    dismissRecoveryBanner,
  } = useProjectStore();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const handleImportChange = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const text = await file.text();
    importProjectJson(text);
  };

  const handleTabKeyDown = (
    index: number,
    e: React.KeyboardEvent<HTMLButtonElement>,
  ) => {
    let nextIdx: number | null = null;
    if (e.key === "ArrowRight") nextIdx = (index + 1) % STEP_LIST.length;
    else if (e.key === "ArrowLeft")
      nextIdx = (index - 1 + STEP_LIST.length) % STEP_LIST.length;
    else if (e.key === "Home") nextIdx = 0;
    else if (e.key === "End") nextIdx = STEP_LIST.length - 1;

    if (nextIdx !== null) {
      e.preventDefault();
      const targetStep = STEP_LIST[nextIdx].num;
      onSelectStep(targetStep);
      tabRefs.current[nextIdx]?.focus();
    }
  };

  const studentLabel =
    state.project.student.nameOrId.trim() || t("app.studentMissing");
  const groupLabel = state.project.student.group.trim();
  const wiringCount = state.simulation.wiringErrors.length;
  const equipDiagCount = state.simulation.equipmentDiagnostics.length;
  const issueCount = wiringCount + equipDiagCount;

  return (
    <header className="app-header">
      <div className="header-top-row">
        <div className="header-brand">
          <img
            src={`${import.meta.env.BASE_URL.endsWith("/") ? import.meta.env.BASE_URL : `${import.meta.env.BASE_URL}/`}icon.svg`}
            alt=""
            className="header-logo"
            width={26}
            height={26}
          />
          <div className="header-titles">
            <div className="header-title-line">
              <strong className="app-title">{t("app.title")}</strong>
              <span className="practice-badge">
                {t("app.activePracticeBadge")}
              </span>
            </div>
            <div
              className="header-student-summary"
              data-testid="header-student-summary"
            >
              <span>
                {studentLabel}
                {groupLabel ? ` · ${groupLabel}` : ""}
              </span>
              <span className="seed-pill" title={t("step1.effectiveSeedLabel")}>
                {state.project.effectiveSeed}
              </span>
              {state.scenario.statementCode && (
                <span
                  className="seed-pill"
                  title={t("step1.statementCodeLabel")}
                  data-testid="header-statement-code"
                >
                  {state.scenario.statementCode}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="header-actions">
          <div
            className="header-reminder"
            role="status"
            data-testid="export-reminder-banner"
          >
            <FileWarning size={15} aria-hidden="true" />
            {t("app.exportReminder")}
          </div>
          <div className="header-action-group">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={undo}
              disabled={!canUndo}
              title="Ctrl+Z"
              data-testid="btn-undo"
            >
              <Undo2 size={14} aria-hidden="true" /> {t("actions.undo")}
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={redo}
              disabled={!canRedo}
              title="Ctrl+Y"
              data-testid="btn-redo"
            >
              <Redo2 size={14} aria-hidden="true" /> {t("actions.redo")}
            </button>
          </div>
          <div className="header-action-group">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => downloadProjectJson(state.project)}
              data-testid="btn-export-json"
            >
              <Download size={14} aria-hidden="true" />{" "}
              {t("actions.exportJson")}
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => fileInputRef.current?.click()}
              data-testid="btn-import-json"
            >
              <Upload size={14} aria-hidden="true" /> {t("actions.importJson")}
            </button>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportChange}
            className="visually-hidden"
            data-testid="input-import-json"
            aria-label={t("actions.importJson")}
          />
        </div>
      </div>

      <nav className="step-nav" aria-label={t("steps.navLabel")}>
        <div role="tablist" className="step-tablist">
          {STEP_LIST.map((step, idx) => {
            const isActive = activeStep === step.num;
            let badge: React.ReactNode = null;
            if (step.num === 2 && state.project.nodes.length > 0) {
              badge = (
                <span className="tab-count">{state.project.nodes.length}</span>
              );
            } else if (
              step.num === 3 &&
              (state.project.links.length > 0 || wiringCount > 0)
            ) {
              badge = (
                <span
                  className={`tab-count ${wiringCount > 0 ? "tab-count-warn" : ""}`}
                >
                  {wiringCount > 0
                    ? `!${wiringCount}`
                    : state.project.links.length}
                </span>
              );
            } else if (step.num === 5) {
              badge = (
                <span
                  className={`tab-count ${
                    state.verification.globalApplicablePass &&
                    !state.verification.hasIncompleteMontage
                      ? "tab-count-ok"
                      : issueCount > 0 ||
                          state.verification.counts.no_compleix > 0
                        ? "tab-count-warn"
                        : ""
                  }`}
                >
                  {state.verification.counts.compleix}/
                  {state.verification.counts.compleix +
                    state.verification.counts.no_compleix +
                    state.verification.counts.no_avaluable}
                </span>
              );
            }

            return (
              <button
                key={step.num}
                ref={(el) => {
                  tabRefs.current[idx] = el;
                }}
                type="button"
                role="tab"
                aria-selected={isActive}
                tabIndex={isActive ? 0 : -1}
                className={`step-tab ${isActive ? "step-tab-active" : ""}`}
                onClick={() => onSelectStep(step.num)}
                onKeyDown={(e) => handleTabKeyDown(idx, e)}
                data-testid={`step-tab-${step.num}`}
              >
                {(() => {
                  const label = t(step.key);
                  const match = /^(\d+)\.\s*(.*)$/.exec(label);
                  if (!match)
                    return <span className="step-tab-label">{label}</span>;
                  return (
                    <>
                      <span className="step-tab-num" aria-hidden="true">
                        {match[1]}
                      </span>
                      <span className="visually-hidden">{`${match[1]}. `}</span>
                      <span className="step-tab-label">{match[2]}</span>
                    </>
                  );
                })()}
                {badge}
              </button>
            );
          })}
        </div>
      </nav>

      {state.recoveredSession && (
        <div
          className="banner banner-info"
          role="status"
          data-testid="recovery-banner"
        >
          <span>{t("app.recoveryBanner")}</span>
          <button
            type="button"
            className="btn btn-secondary btn-xs"
            onClick={dismissRecoveryBanner}
            data-testid="btn-dismiss-recovery"
          >
            {t("app.dismiss")}
          </button>
        </div>
      )}

      {state.importError && (
        <div
          className="banner banner-error"
          role="alert"
          data-testid="import-error-banner"
        >
          <span>
            <strong>{t("delivery.importErrorTitle")}</strong>{" "}
            {state.importError}
          </span>
          <button
            type="button"
            className="btn btn-secondary btn-xs"
            onClick={clearImportError}
            data-testid="btn-dismiss-import-error"
          >
            {t("actions.close")}
          </button>
        </div>
      )}
    </header>
  );
};
