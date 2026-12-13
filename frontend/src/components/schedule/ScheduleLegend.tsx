import { View } from "react-native";

import { OwnerText } from "@/components/ui/owner-ui";
import { colors } from "@/shared/theme";

const items = [
  { label: "Còn trống", style: { backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.primary } },
  { label: "Đang chọn", style: { backgroundColor: colors.shuttle, borderWidth: 2, borderColor: colors.primary } },
  { label: "Chờ duyệt", style: { backgroundColor: colors.slotPendingBackground } },
  { label: "Đã đặt", style: { backgroundColor: colors.slotBookedBackground } },
];

export function ScheduleLegend() {
  return (
    <View className="shrink-0 flex-row flex-wrap gap-4 px-4 pb-3 pt-2">
      {items.map(({ label, style }) => (
        <View key={label} className="flex-row items-center gap-2">
          <View style={[{ width: 14, height: 14, borderRadius: 4 }, style]} />
          <OwnerText tone="muted" className="text-caption">
            {label}
          </OwnerText>
        </View>
      ))}
    </View>
  );
}
