import { Ionicons } from '@expo/vector-icons';
import React from 'react';

/** Native icon: Ionicons font is bundled in the app, so it renders fine.
 *  Web uses Icon.web.tsx (inline SVG, no font dependency). */
export function Icon({
  name,
  size = 20,
  color = '#FFFFFF',
}: {
  name: string;
  size?: number;
  color?: string;
}) {
  return <Ionicons name={name as never} size={size} color={color} />;
}
