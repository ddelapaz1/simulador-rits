import React from 'react';
import type { CatalogEquipmentModel, NodeSettings } from '../contracts';
import { PhysicalFaceplate } from './physical/PhysicalFaceplate';

export interface EquipmentIllustrationProps {
  model: CatalogEquipmentModel;
  settings?: NodeSettings;
  powered?: boolean;
}

/** Il·lustració orientativa de la vista física (mateix dibuix que el llenç 2D). */
export const EquipmentIllustration: React.FC<EquipmentIllustrationProps> = ({
  model,
  settings,
  powered = true,
}) => (
  <div className="equip-illustration-physical">
    <PhysicalFaceplate
      model={model}
      settings={settings}
      powered={powered}
      maxWidth={220}
      maxHeight={170}
    />
  </div>
);
