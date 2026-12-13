import type { Href } from 'expo-router';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { Pressable, View } from 'react-native';

import { OwnerText, ownerColors, ownerIcons } from '@/components/ui/owner-ui';

type AccountMenuItem = { icon: SymbolViewProps['name']; title: string; path: Href };

export function AccountMenu({ items, onNavigate }: { items: readonly AccountMenuItem[]; onNavigate: (path: Href) => void }) {
  return (
    <View className="overflow-hidden rounded-3xl border border-divider bg-surface">
      {items.map(({ icon, title, path }) => (
        <Pressable
          key={title}
          accessibilityRole="button"
          onPress={() => onNavigate(path)}
          className="min-h-14 flex-row items-center gap-4 px-4 active:bg-surface-container"
        >
          <SymbolView name={icon} size={24} tintColor={ownerColors.muted} />
          <OwnerText className="flex-1 text-body-lg">{title}</OwnerText>
          <SymbolView name={ownerIcons.chevron} size={20} tintColor={ownerColors.muted} />
        </Pressable>
      ))}
    </View>
  );
}
