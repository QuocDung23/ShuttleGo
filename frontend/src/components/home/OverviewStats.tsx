import { SymbolView } from 'expo-symbols';
import { Pressable, View } from 'react-native';

import { OwnerText, ownerColors } from '@/components/ui/owner-ui';

export function OverviewStats({
  bookedHours,
  onOpenSchedule,
}: {
  bookedHours: number;
  onOpenSchedule: () => void;
}) {
  const hoursLabel = `${bookedHours.toLocaleString('vi-VN')} giờ đã đặt`;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Lịch hôm nay, ${hoursLabel}`}
      onPress={onOpenSchedule}
      className="min-h-[76px] flex-row items-center gap-3 rounded-2xl border border-divider bg-surface-container-low px-4 py-3 active:bg-surface-container"
    >
      <View className="h-10 w-10 items-center justify-center rounded-xl bg-primary-container">
        <SymbolView
          name={{ ios: 'calendar', android: 'calendar_month', web: 'calendar_month' }}
          size={20}
          tintColor={ownerColors.accentInk}
        />
      </View>
      <View className="flex-1 gap-0.5">
        <OwnerText className="font-familjen-semibold text-title-sm">Lịch hôm nay</OwnerText>
        <OwnerText tone="muted" className="text-body">{hoursLabel}</OwnerText>
      </View>
      <SymbolView
        name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
        size={18}
        tintColor={ownerColors.muted}
      />
    </Pressable>
  );
}
