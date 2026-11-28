// Deep import: only this icon font is bundled (the package root pulls in every icon font).
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { ComponentProps } from 'react';
import type { ColorValue } from 'react-native';

export type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

export function Icon(props: { name: IconName | string; size?: number; color: ColorValue }) {
  return <MaterialCommunityIcons name={props.name as IconName} size={props.size ?? 22} color={props.color as string} />;
}
