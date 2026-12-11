import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { OwnerText } from '@/components/ui/owner-ui';
import { colors } from '@/shared/theme';

export type PillTab = {
  key: string;
  label: string;
  icon: SymbolViewProps['name'];
  activeIcon?: SymbolViewProps['name'];
  badge?: number;
  /** Stable id for UI tests (XCUITest / Espresso). */
  testID?: string;
  onPress: () => void;
};

/**
 * Floating pill navigation: the active tab expands into a filled pill with its
 * label, the others are icon-only circles (label exposed to screen readers).
 */
export function PillTabBar({ tabs, activeKey }: { tabs: PillTab[]; activeKey: string | undefined }) {
  const insets = useSafeAreaInsets();

  return (
    <View className="px-4 pt-2" style={{ paddingBottom: Math.max(insets.bottom, 16) }}>
      <View
        accessibilityRole="tablist"
        accessibilityLabel="Điều hướng chính"
        className="w-full max-w-[500px] flex-row items-center justify-between gap-1 self-center rounded-full border border-divider bg-surface p-1.5"
        style={{
          shadowColor: '#0E0F12',
          shadowOpacity: 0.1,
          shadowRadius: 12,
          shadowOffset: { width: 0, height: 8 },
          elevation: 6,
        }}
      >
        {tabs.map((tab) => {
          const selected = tab.key === activeKey;
          const badge = tab.badge && tab.badge > 0 ? (tab.badge > 99 ? '99+' : String(tab.badge)) : null;

          if (selected) {
            return (
              <Pressable
                key={tab.key}
                testID={tab.testID}
                accessibilityRole="tab"
                accessibilityState={{ selected: true }}
                onPress={tab.onPress}
                className="h-12 flex-row items-center gap-2 rounded-full bg-primary px-[18px]"
              >
                <SymbolView name={tab.activeIcon ?? tab.icon} size={22} tintColor={colors.onPrimary} />
                <OwnerText numberOfLines={1} tone="onPrimary" className="font-familjen-semibold text-label">
                  {tab.label}
                </OwnerText>
              </Pressable>
            );
          }

          return (
            <Pressable
              key={tab.key}
              testID={tab.testID}
              accessibilityRole="tab"
              accessibilityState={{ selected: false }}
              accessibilityLabel={badge ? `${tab.label}, ${badge} mục mới` : tab.label}
              onPress={tab.onPress}
              className="h-12 w-12 items-center justify-center rounded-full active:bg-surface-container"
            >
              <SymbolView name={tab.icon} size={24} tintColor={colors.onSurface} />
              {badge ? (
                <View className="absolute right-1 top-1.5 h-[18px] min-w-[18px] items-center justify-center rounded-full bg-error px-[5px]">
                  <OwnerText tone="onPrimary" className="font-familjen-semibold text-[11px] leading-[18px]">
                    {badge}
                  </OwnerText>
                </View>
              ) : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
