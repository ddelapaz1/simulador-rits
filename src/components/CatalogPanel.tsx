import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  CATALOG_BY_ID,
  formatReference,
  getActivePhase1Catalog,
  getCatalogSystems,
  getCompatibility,
  isSplitterSubtype,
  type CatalogCompatibility,
  type CatalogSystemKey,
} from '../catalog';
import type { CatalogEquipmentModel } from '../contracts';
import { keySpecChips } from './catalogSpecs';
import { CompareModal } from './CompareModal';
import { PhysicalFaceplate } from './physical/PhysicalFaceplate';
import { CATALOG_DRAG_MIME } from './RitsCanvas';

export interface CatalogPanelProps {
  onAddEquipment: (modelId: string) => void;
  onSelectLinkComponent: (model: CatalogEquipmentModel) => void;
  onOpenDatasheet: (model: CatalogEquipmentModel) => void;
  /** Model de l'equip seleccionat al llenç, per ressaltar elements compatibles (D20). */
  selectedModel?: CatalogEquipmentModel | null;
  /** Models que ja fa servir el projecte (equips i enllaços), per al grup fix (D22). */
  usedModelIds?: string[];
}

type KindFilter = 'all' | 'commercial' | 'didactic';
type CardScope = 'main' | 'fav' | 'used';

const FAVORITES_STORAGE_KEY = 'rits.catalogFavorites';
const MAX_COMPARE = 3;
const SYSTEM_OPTIONS: CatalogSystemKey[] = ['T12', 'SZB', 'ALCAD_ZG', 'FAGOR_NEX', 'DID_Z', 'DID'];

function readFavorites(): Set<string> {
  try {
    const raw = window.localStorage.getItem(FAVORITES_STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string' && id in CATALOG_BY_ID) : []);
  } catch {
    return new Set();
  }
}

function writeFavorites(ids: Set<string>): void {
  try {
    window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify([...ids]));
  } catch {
    // Preferència de comoditat: s'ignora si l'emmagatzematge no està disponible.
  }
}

type CatalogGroupKey =
  | 'antennas'
  | 'racks'
  | 'broadband'
  | 'programmable'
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
  'programmable',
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
  if (model.family === 'antenna') return 'antennas';
  if (model.family === 'programmable') return 'programmable';
  if (model.family === 'broadband') return 'broadband';
  if (model.family === 'monocanal') return 'monocanal';
  if (model.subtype === 'power_supply') return 'power';
  if (isSplitterSubtype(model.subtype) || model.subtype === 'mixer_matv_sat') return 'mixers';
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

type PinnedGroupKey = 'favorites' | 'used';
const PINNED_OPEN_STORAGE_KEY = 'rits.catalogPinnedOpen';

/** Grups fixos desplegats. Per defecte: preferits oberts i «usats al projecte» plegat. */
function readPinnedOpen(): Set<PinnedGroupKey> {
  try {
    const raw = window.localStorage.getItem(PINNED_OPEN_STORAGE_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return new Set(parsed.filter((k): k is PinnedGroupKey => k === 'favorites' || k === 'used'));
      }
    }
  } catch {
    // Preferència de comoditat: s'ignora si l'emmagatzematge no està disponible.
  }
  return new Set<PinnedGroupKey>(['favorites']);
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
  selectedModel = null,
  usedModelIds = [],
}) => {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const [manufacturer, setManufacturer] = useState<string>('all');
  const [system, setSystem] = useState<CatalogSystemKey | 'all'>('all');
  const [kind, setKind] = useState<KindFilter>('all');
  const [openGroups, setOpenGroups] = useState<Set<CatalogGroupKey>>(readOpenGroups);
  const [favorites, setFavorites] = useState<Set<string>>(readFavorites);
  const [pinnedOpen, setPinnedOpen] = useState<Set<PinnedGroupKey>>(readPinnedOpen);

  const togglePinned = (key: PinnedGroupKey) => {
    setPinnedOpen((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      try {
        window.localStorage.setItem(PINNED_OPEN_STORAGE_KEY, JSON.stringify([...next]));
      } catch {
        // Preferència de comoditat: s'ignora si l'emmagatzematge no està disponible.
      }
      return next;
    });
  };
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);

  const searching = query.trim().length > 0;
  const filtering = searching || manufacturer !== 'all' || system !== 'all' || kind !== 'all';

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

  const toggleFavorite = (id: string) => {
    setFavorites((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      writeFavorites(next);
      return next;
    });
  };

  const toggleCompare = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= MAX_COMPARE) return prev;
      return [...prev, id];
    });
  };

  const catalog = useMemo(() => getActivePhase1Catalog(), []);
  const manufacturers = useMemo(
    () => [...new Set(catalog.map((m) => m.manufacturer))].sort((a, b) => a.localeCompare(b, 'ca')),
    [catalog],
  );

  const systemCatalog = useMemo(() => {
    if (system === 'all') return catalog;
    const members = catalog.filter((item) => getCatalogSystems(item).includes(system));
    return catalog.filter((item) => {
      if (item.subtype !== 'load_75ohm') return members.includes(item);
      return members.some((member) => getCompatibility(member, item) === 'compatible');
    });
  }, [catalog, system]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return systemCatalog.filter((item) => {
      if (manufacturer !== 'all' && item.manufacturer !== manufacturer) return false;
      if (kind === 'commercial' && item.isDidactic) return false;
      if (kind === 'didactic' && !item.isDidactic) return false;
      if (!q) return true;
      return (
        item.reference.toLowerCase().includes(q) ||
        (item.commercialName ?? '').toLowerCase().includes(q) ||
        item.nameCa.toLowerCase().includes(q) ||
        item.manufacturer.toLowerCase().includes(q) ||
        item.descriptionCa.toLowerCase().includes(q)
      );
    });
  }, [systemCatalog, query, manufacturer, kind]);

  const groups: { key: CatalogGroupKey; label: string; items: CatalogEquipmentModel[] }[] =
    useMemo(
      () =>
        GROUP_ORDER.map((key) => ({
          key,
          label: t(`catalog.families.${key}`),
          items: filtered.filter((m) => resolveGroupKey(m) === key),
        })).filter((g) => g.items.length > 0),
      [filtered, t],
    );

  const usedModels = useMemo(
    () =>
      [...new Set(usedModelIds)]
        .map((id) => CATALOG_BY_ID[id])
        .filter((m): m is CatalogEquipmentModel => Boolean(m && m.activeInPhase1)),
    [usedModelIds],
  );
  const favoriteModels = useMemo(
    () => catalog.filter((m) => favorites.has(m.id)),
    [catalog, favorites],
  );

  const compatibilityOf = (item: CatalogEquipmentModel): CatalogCompatibility =>
    selectedModel ? getCompatibility(selectedModel, item) : 'neutral';

  const compareModels = compareIds.map((id) => CATALOG_BY_ID[id]).filter(Boolean);

  const renderCard = (item: CatalogEquipmentModel, scope: CardScope) => {
    const linkOnly = isLinkOnlyModel(item);
    // Només les targetes del grup principal porten els identificadors de prova «nets».
    const tid = (base: string) => (scope === 'main' ? `${base}-${item.id}` : `${base}-${scope}-${item.id}`);
    const compat = compatibilityOf(item);
    const chips = keySpecChips(item);
    const isFav = favorites.has(item.id);
    const inCompare = compareIds.includes(item.id);
    const compareDisabled = !inCompare && compareIds.length >= MAX_COMPARE;
    return (
      <article
        key={`${scope}-${item.id}`}
        className={`catalog-card${linkOnly ? '' : ' catalog-card-draggable'}${
          compat === 'compatible' ? ' catalog-card-compatible' : compat === 'incompatible' ? ' catalog-card-incompatible' : ''
        }`}
        data-testid={tid('catalog-card')}
        data-compat={compat}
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
              {item.manufacturer} · {formatReference(item)}
            </div>
            {chips.length > 0 && (
              <div className="catalog-key-specs" data-testid={tid('catalog-keyspecs')}>
                {chips.map((chip) => (
                  <span key={chip} className="catalog-key-spec">
                    {chip}
                  </span>
                ))}
              </div>
            )}
            <div className="catalog-badges">
              <span className={`badge ${item.isDidactic ? 'badge-didactic' : 'badge-commercial'}`}>
                {item.isDidactic ? t('catalog.badgeDidactic') : t('catalog.badgeCommercial')}
              </span>
              {linkOnly && <span className="badge badge-neutral">{t('catalog.linkComponentBadge')}</span>}
              {compat === 'compatible' && <span className="badge badge-ok">{t('catalog.compatible')}</span>}
              {compat === 'incompatible' && <span className="badge badge-error">{t('catalog.incompatible')}</span>}
              {item.price && (
                <span className="price-chip">
                  {item.price.amountEur.toFixed(2)} € {item.price.isDidactic ? t('catalog.didacticPriceTag') : ''}
                </span>
              )}
            </div>
          </div>
          <button
            type="button"
            className={`catalog-fav-btn${isFav ? ' catalog-fav-btn-on' : ''}`}
            aria-pressed={isFav}
            aria-label={isFav ? t('catalog.unfavorite', { name: item.nameCa }) : t('catalog.favorite', { name: item.nameCa })}
            title={isFav ? t('catalog.unfavoriteShort') : t('catalog.favoriteShort')}
            onClick={() => toggleFavorite(item.id)}
            data-testid={tid('btn-fav')}
          >
            {isFav ? '★' : '☆'}
          </button>
        </div>

        <div className="catalog-card-actions">
          <button
            type="button"
            className="btn btn-secondary btn-xs"
            onClick={() => onOpenDatasheet(item)}
            data-testid={tid('btn-datasheet')}
          >
            {t('actions.datasheet')}
          </button>
          <label className={`catalog-compare-toggle${compareDisabled ? ' is-disabled' : ''}`}>
            <input
              type="checkbox"
              checked={inCompare}
              disabled={compareDisabled}
              onChange={() => toggleCompare(item.id)}
              data-testid={tid('chk-compare')}
            />
            {t('catalog.compare')}
          </label>
          {linkOnly ? (
            <button
              type="button"
              className="btn btn-primary btn-xs"
              onClick={() => onSelectLinkComponent(item)}
              data-testid={tid('btn-use-link')}
            >
              {t('actions.useInWiring')}
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-primary btn-xs"
              onClick={() => onAddEquipment(item.id)}
              data-testid={tid('btn-add-model')}
            >
              + {t('actions.addToRits')}
            </button>
          )}
        </div>
      </article>
    );
  };

  const pinnedGroups: { key: 'favorites' | 'used'; label: string; items: CatalogEquipmentModel[]; scope: CardScope }[] =
    filtering
      ? []
      : [
          { key: 'favorites' as const, label: t('catalog.families.favorites'), items: favoriteModels, scope: 'fav' as const },
          { key: 'used' as const, label: t('catalog.families.used'), items: usedModels, scope: 'used' as const },
        ].filter((g) => g.items.length > 0);

  return (
    <aside className="catalog-panel" aria-label={t('catalog.title')} data-testid="catalog-panel">
      <div className="panel-section-header catalog-panel-header">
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
        <div className="catalog-filters" role="group" aria-label={t('catalog.filtersLabel')}>
          <select
            value={manufacturer}
            onChange={(e) => setManufacturer(e.target.value)}
            aria-label={t('catalog.filterManufacturer')}
            data-testid="catalog-filter-manufacturer"
          >
            <option value="all">{t('catalog.allManufacturers')}</option>
            {manufacturers.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
          <select
            value={system}
            onChange={(e) => setSystem(e.target.value as CatalogSystemKey | 'all')}
            aria-label={t('catalog.filterSystem')}
            data-testid="catalog-filter-system"
          >
            <option value="all">{t('catalog.allSystems')}</option>
            {SYSTEM_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {t(`catalog.systems.${s}`)}
              </option>
            ))}
          </select>
          <select
            value={kind}
            onChange={(e) => setKind(e.target.value as KindFilter)}
            aria-label={t('catalog.filterKind')}
            data-testid="catalog-filter-kind"
          >
            <option value="all">{t('catalog.kindAll')}</option>
            <option value="commercial">{t('catalog.kindCommercial')}</option>
            <option value="didactic">{t('catalog.kindDidactic')}</option>
          </select>
          {filtering && (
            <button
              type="button"
              className="btn btn-secondary btn-xs"
              onClick={() => {
                setQuery('');
                setManufacturer('all');
                setSystem('all');
                setKind('all');
              }}
              data-testid="catalog-filter-clear"
            >
              {t('catalog.clearFilters')}
            </button>
          )}
        </div>
        {selectedModel && (
          <p className="catalog-compat-hint" data-testid="catalog-compat-hint">
            {t('catalog.compatHint', { name: selectedModel.nameCa })}
          </p>
        )}
      </div>

      <div className="catalog-list">
        {pinnedGroups.map((group) => {
          const open = pinnedOpen.has(group.key);
          return (
            <div
              key={group.key}
              className={`catalog-group catalog-group-pinned${open ? ' catalog-group-open' : ''}`}
              data-testid={`catalog-group-${group.key}`}
            >
              <h3 className="catalog-group-title catalog-group-title-pinned">
                <button
                  type="button"
                  className="catalog-group-toggle"
                  aria-expanded={open}
                  aria-controls={`catalog-pinned-${group.key}`}
                  onClick={() => togglePinned(group.key)}
                  data-testid={`catalog-group-toggle-${group.key}`}
                >
                  <span className="catalog-group-chevron" aria-hidden="true">
                    {open ? '▾' : '▸'}
                  </span>
                  <span className="catalog-group-label">{group.label}</span>
                  <span className="catalog-group-count">{group.items.length}</span>
                </button>
              </h3>
              {open && (
                <div className="catalog-cards" id={`catalog-pinned-${group.key}`}>
                  {group.items.map((item) => renderCard(item, group.scope))}
                </div>
              )}
            </div>
          );
        })}

        {groups.length === 0 && (
          <p className="empty-hint" data-testid="catalog-empty">
            {t('catalog.emptyResults')}
          </p>
        )}

        {groups.map((group) => {
          const open = filtering || openGroups.has(group.key);
          return (
            <div key={group.key} className={`catalog-group${open ? ' catalog-group-open' : ''}`}>
              <h3 className="catalog-group-title">
                <button
                  type="button"
                  className="catalog-group-toggle"
                  aria-expanded={open}
                  aria-controls={`catalog-group-${group.key}`}
                  onClick={() => toggleGroup(group.key)}
                  disabled={filtering}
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
                {group.items.map((item) => renderCard(item, 'main'))}
              </div>
            </div>
          );
        })}
      </div>

      {compareIds.length > 0 && (
        <div className="catalog-compare-tray" role="region" aria-label={t('compare.trayLabel')} data-testid="compare-tray">
          <span>{t('compare.trayCount', { count: compareIds.length, max: MAX_COMPARE })}</span>
          <div className="catalog-compare-tray-actions">
            <button type="button" className="btn btn-secondary btn-xs" onClick={() => setCompareIds([])}>
              {t('compare.clear')}
            </button>
            <button
              type="button"
              className="btn btn-primary btn-xs"
              disabled={compareIds.length < 2}
              onClick={() => setCompareOpen(true)}
              data-testid="btn-open-compare"
            >
              {t('compare.open')}
            </button>
          </div>
        </div>
      )}

      {compareOpen && compareModels.length > 0 && (
        <CompareModal
          models={compareModels}
          onClose={() => setCompareOpen(false)}
          onRemove={(id) => {
            const next = compareIds.filter((x) => x !== id);
            setCompareIds(next);
            if (next.length < 2) setCompareOpen(false);
          }}
        />
      )}
    </aside>
  );
};
