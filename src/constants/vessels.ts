import type { VesselShape } from '../engine/types';

export interface VesselSpec {
  id: VesselShape;
  name: string;
  description: string;
  cost: number;
}

/** Unlockable vessel (bottle) shape skins, bought with coins in the shop. */
export const VESSELS: VesselSpec[] = [
  { id: 'classic', name: 'Classic Bottle', description: 'Rounded bottle with a soft shoulder', cost: 0 },
  { id: 'soda', name: 'Soda Bottle', description: 'Tall fizzy bottle with a narrow neck', cost: 200 },
  { id: 'jar', name: 'Jam Jar', description: 'Wide jar with a chunky rim', cost: 300 },
  { id: 'goblet', name: 'Goblet', description: 'Elegant stemmed glass', cost: 450 },
];
