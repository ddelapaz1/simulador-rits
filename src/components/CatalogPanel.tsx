import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getActivePhase1Catalog } from '../catalog';
import type { CatalogEquipmentModel } from '../contracts';
import { PhysicalFaceplate } from './physical/PhysicalFaceplate';
import { CATALOG_DRAG_MIME } from './RitsCanvas';

export interface CatalogPanelProps {
  onAddEquipment: (modelId: string) => void;
  onSelectLinkComponent: (model: CatalogEquipmentModel) => void;
  onOpenDatasheet: (model: CatalogEquipmentModel) => void;
}

type CatalogGroupKey =
  | 'antennas'
  | 'racks'
  | 'broadband'
  | 'monocanal'
  | 'power'
  | 'mixers'
  | 'bridges_cabling'
  | 'loads'
  | 'other';

const GROUP_ORDER: CatalogGroupKey[] = [
  'antennas',
  'racks',
  'broadband',
  'monocanal',
  'power',
  'mixers',
  'bridges_cabling',
  'loads',
  'other',
];

const OPEN_GROUPS_STORAGE_KEY = 'rits.catalogOpenGroups';

function resolveGroupKey(model: CatalogEquipmentModel): CatalogGroupKey {
  if (model.rackSpec) return 'racks';
  if (model.family === 'antenna_uhf') return 'antennas';
  if (model.family === 'broadband_uhf' || model.family === 'programmable_uhf') return 'broadband';
  if (model.family === 'monocanal_uhf') return 'monocanal';
  if (model.subtype === 'power_supply') return 'power';
  if (model.subtype === 'splitter_2way') return 'mixers';
  if (
    model.subtype === 'coax_rg6' ||
    model.subtype === 'bridge_z' ||
    model.subtype === 'bridge_dc'
  ) {
    return 'bridges_cabling';
  }
  if (model.subtype === 'load_75ohm') return 'loads';
  return 'other';
}

function readOpenGroups(): Set<CatalogGroupKey> {
  try {
    const raw = window.localStorage.getItem(OPEN_GROUPS_STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return new Set(
      Array.isArray(parsed)
        ? (parsed.filter((k) => GROUP_ORDER.includes(k as CatalogGroupKey)) as CatalogGroupKey[])
        : [],
    );
  } catch {
    return new Set();
  }
}

function isLinkOnlyModel(model: CatalogEquipmentModel): boolean {
  if (model.rackSpec) return false;
  return (
    model.subtype === 'coax_rg6' ||
    model.subtype === 'bridge_z' ||
    model.subtype === 'bridge_dc' ||
    model.ports.length === 0
  );
}

export const CatalogPanel: React.FC<CatalogPanelProps> = ({
  onAddEquipment,
  onSelectLinkComponent,
  onOpenDatasheet,
}) => {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const [openGroups, setOpenGroups] = useState<Set<CatalogGroupKey>>(readOpenGroups);
  const searching = query.trim().length > 0;

  const toggleGroup = (key: CatalogGroupKey) => {
    setOpenGroups((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      try {
        window.localStorage.setItem(OPEN_GROUPS_STORAGE_KEY, JSON.stringify([...next]));
      } catch {
        // Preferència de comoditat: s'ignora si l'emmagatzematge no està disponible.
      }
      return next;
    });
  };

  const catalog = useMemo(() => getActivePhase1Catalog(), []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return catalog;
    return catalog.filter(
      (item) =>
        item.reference.toLowerCase().includes(q) ||
        item.nameCa.toLowerCase().includes(q) ||
        item.manufacturer.toLowerCase().includes(q) ||
        item.descriptionCa.toLowerCase().includes(q),
    );
  }, [catalog, query]);

  const groups: { key: CatalogGroupKey; label: string; items: CatalogEquipmentModel[] }[] =
    useMemo(
      () =>
        GROUP_ORDER.map((key) => ({
          key,
          label: t(`catalog.families.${key}`),
          items: filtered.filter((m) => resolveGroupKey(m) === key),
        })).filter((g) => g.items.length > 0 || (!searching && g.key === 'broadband')),
      [filtered, t, searching],
    );

  return (
    <aside className="catalog-panel" aria-label={t('catalog.title')} data-testid="catalog-panel">
      <div className="panel-section-header">
        <h2 className="sidebar-title">{t('catalog.title')}</h2>
        <div className="search-box">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('catalog.searchPlaceholder')}
            aria-label={t('catalog.searchPlaceholder')}
            data-testid="catalog-search"
          />
        </div>
      </div>

      <div className="catalog-list">
        {groups.length === 0 && (
          <p className="empty-hint" data-testid="catalog-empty">
            {t('catalog.emptyResults')}
          </p>
        )}

        {groups.map((group) => {
          const open = searching || openGroups.has(group.key);
          return (
          <div key={group.key} className={`catalog-group${open ? ' catalog-group-open' : ''}`}>
            <h3 className="catalog-group-title">
              <button
                type="button"
                className="catalog-group-toggle"
                aria-expanded={open}
                aria-controls={`catalog-group-${group.key}`}
                onClick={() => toggleGroup(group.key)}
                disabled={searching}
                data-testid={`catalog-group-toggle-${group.key}`}
              >
                <span className="catalog-group-chevron" aria-hidden="true">
                  {open ? '▾' : '▸'}
                </span>
                <span className="catalog-group-label">{group.label}</span>
                <span className="catalog-group-count">{group.items.length}</span>
              </button>
            </h3>
            <div className="catalog-cards" id={`catalog-group-${group.key}`} hidden={!open}>
              {group.items.length === 0 && (
                <p className="empty-hint">{t('catalog.groupComingSoon')}</p>
              )}
              {group.items.map((item) => {
                const linkOnly = isLinkOnlyModel(item);
                return (
                  <article
                    key={item.id}
                    className={`catalog-card${linkOnly ? '' : ' catalog-card-draggable'}`}
                    data-testid={`catalog-card-${item.id}`}
                    draggable={!linkOnly}
                    onDragStart={
                      linkOnly
                        ? undefined
                        : (e) => {
                            e.dataTransfer.setData(CATALOG_DRAG_MIME, item.id);
                            e.dataTransfer.effectAllowed = 'copy';
                          }
                    }
                    title={linkOnly ? undefined : t('catalog.dragHint')}
                  >
                    <div className="catalog-card-top">
                      <div className={`catalog-thumb${linkOnly ? '' : ' catalog-thumb-physical'}`} aria-hidden="true">
                        {linkOnly ? (
                          <svg viewBox="0 0 44 34" width={40} height={30}>
                            {item.subtype === 'bridge_z' ? (
                              <path
                                d="M 8 10 L 36 10 L 36 24 L 8 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="3"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            ) : (
                              <path
                                d="M 5 22 Q 16 8 24 18 T 39 14"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2.6"
                                strokeLinecap="round"
                              />
                            )}
                          </svg>
                        ) : (
                          <PhysicalFaceplate model={item} maxWidth={52} maxHeight={66} />
                        )}
                      </div>
                      <div className="catalog-card-meta">
                        <div className="catalog-card-name">{item.nameCa}</div>
                        <div className="catalog-card-ref">
                          {item.manufacturer} · {item.reference}
                        </div>
                        <div className="catalog-badges">
                          <span
                            className={`badge ${
                              item.isDidactic ? 'badge-didactic' : 'badge-commercial'
                            }`}
                          >
                            {item.isDidactic
                              ? t('catalog.badgeDidactic')
                              : t('catalog.badgeCommercial')}
                          </span>
                          {linkOnly && (
                            <span className="badge badge-neutral">
                              {t('catalog.linkComponentBadge')}
                            </span>
                          )}
                          {item.price && (
                            <span className="price-chip">
                              {item.price.amountEur.toFixed(2)} €{' '}
                              {item.price.isDidactic ? t('catalog.didacticPriceTag') : ''}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="catalog-card-actions">
                      <button
                        type="button"
                        className="btn btn-secondary btn-xs"
                        onClick={() => onOpenDatasheet(item)}
                        data-testid={`btn-datasheet-${item.id}`}
                      >
                        {t('actions.datasheet')}
                      </button>
                      {linkOnly ? (
                        <button
                          type="button"
                          className="btn btn-primary btn-xs"
                          onClick={() => onSelectLinkComponent(item)}
                          data-testid={`btn-use-link-${item.id}`}
                        >
                          {t('actions.useInWiring')}
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-primary btn-xs"
                          onClick={() => onAddEquipment(item.id)}
                          data-testid={`btn-add-model-${item.id}`}
                        >
                          + {t('actions.addToRits')}
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
          );
        })}
      </div>
    </aside>
  );
};
