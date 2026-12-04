import React from 'react';
import type { CatalogEquipmentModel, NodeSettings } from '../contracts';

export interface EquipmentIllustrationProps {
  model: CatalogEquipmentModel;
  settings?: NodeSettings;
  powered?: boolean;
}

export const EquipmentIllustration: React.FC<EquipmentIllustrationProps> = ({
  model,
  settings,
  powered = true,
}) => {
  const family = model.family;
  const subtype = model.subtype;

  if (family === 'antenna_uhf') {
    return (
      <svg viewBox="0 0 240 120" className="equip-illustration-svg" role="img" aria-label={model.nameCa}>
        <rect x="0" y="0" width="240" height="120" rx="8" fill="#f1f5f9" />
        {/* Mast clamp */}
        <rect x="44" y="20" width="12" height="86" rx="2" fill="#94a3b8" stroke="#334155" strokeWidth="1.5" />
        {/* Central boom */}
        <rect x="40" y="56" width="168" height="7" rx="2" fill="#cbd5e1" stroke="#334155" strokeWidth="1.5" />
        {/* Reflector grid */}
        <line x1="28" y1="24" x2="28" y2="96" stroke="#1e293b" strokeWidth="3" strokeLinecap="round" />
        <line x1="28" y1="26" x2="48" y2="42" stroke="#475569" strokeWidth="2" />
        <line x1="28" y1="94" x2="48" y2="78" stroke="#475569" strokeWidth="2" />
        {/* Dipole / Balun box */}
        <rect x="64" y="47" width="24" height="25" rx="3" fill="#e67e22" stroke="#9a3412" strokeWidth="1.5" />
        <circle cx="76" cy="76" r="4" fill="#e2e8f0" stroke="#334155" strokeWidth="1.3" />
        {/* Yagi director elements */}
        {[106, 128, 150, 172, 194].map((x, idx) => (
          <line
            key={x}
            x1={x}
            y1={30 + idx * 2}
            x2={x}
            y2={90 - idx * 2}
            stroke="#1e293b"
            strokeWidth="3"
            strokeLinecap="round"
          />
        ))}
        <text x="120" y="112" textAnchor="middle" fontSize="10" fill="#475569" fontWeight="600">
          {model.reference} · UHF 470–694 MHz
        </text>
      </svg>
    );
  }

  if (family === 'monocanal_uhf') {
    const channelText = settings?.channel ? `C${settings.channel}` : 'C--';
    const gainText = settings?.gainDb !== undefined ? `${settings.gainDb.toFixed(1)} dB` : '-- dB';
    return (
      <svg viewBox="0 0 240 120" className="equip-illustration-svg" role="img" aria-label={model.nameCa}>
        <rect x="0" y="0" width="240" height="120" rx="8" fill="#f1f5f9" />
        {/* Zamak metallic chassis */}
        <rect x="64" y="14" width="112" height="92" rx="5" fill="#e2e8f0" stroke="#334155" strokeWidth="1.8" />
        <rect x="70" y="20" width="100" height="80" rx="3" fill="#f8fafc" stroke="#94a3b8" strokeWidth="1" />
        {/* Top Z-bus F female connectors */}
        <rect x="82" y="6" width="14" height="10" rx="1.5" fill="#cbd5e1" stroke="#334155" strokeWidth="1.2" />
        <rect x="144" y="6" width="14" height="10" rx="1.5" fill="#cbd5e1" stroke="#334155" strokeWidth="1.2" />
        {/* Bottom Z-bus F female connectors */}
        <rect x="82" y="104" width="14" height="10" rx="1.5" fill="#cbd5e1" stroke="#334155" strokeWidth="1.2" />
        <rect x="144" y="104" width="14" height="10" rx="1.5" fill="#cbd5e1" stroke="#334155" strokeWidth="1.2" />
        {/* DC bus terminal */}
        <rect x="114" y="104" width="12" height="9" rx="1" fill="#f59e0b" stroke="#78350f" strokeWidth="1.2" />
        {/* Brand stripe & LED */}
        <rect x="70" y="20" width="100" height="16" rx="2" fill="#0f4c81" />
        <text x="78" y="31" fontSize="8.5" fill="#ffffff" fontWeight="700">
          {model.manufacturer} {model.reference}
        </text>
        <circle cx="160" cy="28" r="3.5" fill={powered ? '#22c55e' : '#94a3b8'} stroke="#0f172a" strokeWidth="0.8" />
        {/* Channel display & rotary dial */}
        <rect x="78" y="42" width="44" height="22" rx="2" fill="#0f172a" />
        <text x="100" y="57" textAnchor="middle" fontSize="11" fill="#38bdf8" fontWeight="700" fontFamily="monospace">
          {channelText}
        </text>
        {/* Gain potentiometer */}
        <circle cx="146" cy="53" r="10" fill="#cbd5e1" stroke="#334155" strokeWidth="1.4" />
        <line x1="146" y1="53" x2="152" y2="47" stroke="#0f172a" strokeWidth="2" strokeLinecap="round" />
        <text x="146" y="75" textAnchor="middle" fontSize="8.5" fill="#334155" fontWeight="700">
          G: {gainText}
        </text>
        {/* Port labels */}
        <text x="89" y="94" textAnchor="middle" fontSize="7.5" fill="#475569">
          OUT A/B · IN A/B
        </text>
      </svg>
    );
  }

  if (subtype === 'power_supply' || family === 'accessory_power') {
    return (
      <svg viewBox="0 0 240 120" className="equip-illustration-svg" role="img" aria-label={model.nameCa}>
        <rect x="0" y="0" width="240" height="120" rx="8" fill="#f1f5f9" />
        <rect x="66" y="16" width="108" height="86" rx="5" fill="#334155" stroke="#0f172a" strokeWidth="1.8" />
        <rect x="74" y="24" width="92" height="50" rx="3" fill="#475569" />
        <text x="120" y="42" textAnchor="middle" fontSize="10" fill="#f8fafc" fontWeight="700">
          230V~ → +24Vcc
        </text>
        <text x="120" y="57" textAnchor="middle" fontSize="9" fill="#fde68a" fontWeight="600">
          {model.reference}
        </text>
        <circle cx="154" cy="34" r="4" fill="#22c55e" />
        {/* Ventilation slots */}
        {[82, 92, 102, 112, 122, 132, 142].map((x) => (
          <line key={x} x1={x} y1="80" x2={x} y2="94" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" />
        ))}
        {/* DC out terminal */}
        <rect x="108" y="8" width="24" height="10" rx="2" fill="#f59e0b" stroke="#78350f" strokeWidth="1.2" />
      </svg>
    );
  }

  if (subtype === 'load_75ohm') {
    return (
      <svg viewBox="0 0 240 120" className="equip-illustration-svg" role="img" aria-label={model.nameCa}>
        <rect x="0" y="0" width="240" height="120" rx="8" fill="#f1f5f9" />
        {/* Hex nut */}
        <rect x="74" y="44" width="26" height="32" rx="2" fill="#94a3b8" stroke="#334155" strokeWidth="1.6" />
        {/* Threaded F male cylinder */}
        <rect x="100" y="48" width="54" height="24" rx="2" fill="#cbd5e1" stroke="#334155" strokeWidth="1.6" />
        <line x1="56" y1="60" x2="74" y2="60" stroke="#d97706" strokeWidth="3.5" strokeLinecap="round" />
        {/* 75 ohm end cap */}
        <rect x="154" y="51" width="18" height="18" rx="3" fill="#0f4c81" stroke="#0f172a" strokeWidth="1.3" />
        <text x="127" y="64" textAnchor="middle" fontSize="11" fill="#0f172a" fontWeight="700">
          75 Ω
        </text>
        <text x="120" y="100" textAnchor="middle" fontSize="9.5" fill="#475569" fontWeight="600">
          Càrrega terminal F mascle · {model.reference}
        </text>
      </svg>
    );
  }

  if (subtype === 'splitter_2way') {
    return (
      <svg viewBox="0 0 240 120" className="equip-illustration-svg" role="img" aria-label={model.nameCa}>
        <rect x="0" y="0" width="240" height="120" rx="8" fill="#f1f5f9" />
        <rect x="74" y="28" width="92" height="58" rx="4" fill="#cbd5e1" stroke="#334155" strokeWidth="1.8" />
        <rect x="112" y="16" width="16" height="12" rx="1.5" fill="#94a3b8" stroke="#334155" strokeWidth="1.2" />
        <rect x="90" y="86" width="16" height="12" rx="1.5" fill="#94a3b8" stroke="#334155" strokeWidth="1.2" />
        <rect x="134" y="86" width="16" height="12" rx="1.5" fill="#94a3b8" stroke="#334155" strokeWidth="1.2" />
        <text x="120" y="54" textAnchor="middle" fontSize="10" fill="#0f172a" fontWeight="700">
          REPARTIDOR 2D
        </text>
        <text x="120" y="70" textAnchor="middle" fontSize="9" fill="#334155">
          {model.reference}
        </text>
      </svg>
    );
  }

  if (subtype === 'attenuator_fixed' || subtype === 'attenuator_variable') {
    const val =
      subtype === 'attenuator_variable'
        ? `${settings?.attenuationDb ?? model.rfSpecs.variableAttenuationRangeDb?.[0] ?? 0} dB`
        : `${model.rfSpecs.fixedAttenuationDb ?? 0} dB`;
    return (
      <svg viewBox="0 0 240 120" className="equip-illustration-svg" role="img" aria-label={model.nameCa}>
        <rect x="0" y="0" width="240" height="120" rx="8" fill="#f1f5f9" />
        <rect x="44" y="50" width="20" height="20" rx="2" fill="#94a3b8" stroke="#334155" strokeWidth="1.4" />
        <rect x="64" y="34" width="112" height="52" rx="4" fill="#e2e8f0" stroke="#334155" strokeWidth="1.8" />
        <rect x="176" y="50" width="20" height="20" rx="2" fill="#94a3b8" stroke="#334155" strokeWidth="1.4" />
        <circle cx="120" cy="56" r="14" fill="#cbd5e1" stroke="#334155" strokeWidth="1.4" />
        <text x="120" y="60" textAnchor="middle" fontSize="10" fill="#0f172a" fontWeight="700">
          -{val}
        </text>
        <text x="120" y="104" textAnchor="middle" fontSize="9.5" fill="#475569" fontWeight="600">
          {model.nameCa} ({model.reference})
        </text>
      </svg>
    );
  }

  if (family === 'distribution_exit') {
    return (
      <svg viewBox="0 0 240 120" className="equip-illustration-svg" role="img" aria-label={model.nameCa}>
        <rect x="0" y="0" width="240" height="120" rx="8" fill="#f1f5f9" />
        <rect x="52" y="24" width="136" height="72" rx="6" fill="#ecfeff" stroke="#0e7490" strokeWidth="2" />
        <polygon points="105,45 145,60 105,75" fill="#0e7490" />
        <line x1="65" y1="60" x2="105" y2="60" stroke="#0e7490" strokeWidth="3" />
        <line x1="150" y1="40" x2="150" y2="80" stroke="#0e7490" strokeWidth="3" />
        <text x="120" y="110" textAnchor="middle" fontSize="9.5" fill="#0e7490" fontWeight="700">
          Sortida cap a xarxa de distribució RITS
        </text>
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 240 120" className="equip-illustration-svg" role="img" aria-label={model.nameCa}>
      <rect x="0" y="0" width="240" height="120" rx="8" fill="#f1f5f9" />
      <rect x="56" y="30" width="128" height="60" rx="4" fill="#e2e8f0" stroke="#334155" strokeWidth="1.6" />
      <text x="120" y="64" textAnchor="middle" fontSize="11" fill="#0f172a" fontWeight="700">
        {model.reference}
      </text>
    </svg>
  );
};
