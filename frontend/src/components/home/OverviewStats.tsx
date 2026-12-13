import { View } from "react-native";

import { OwnerText } from "@/components/ui/owner-ui";

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <View className="flex-1 gap-1 rounded-3xl border border-divider bg-surface p-4">
      <OwnerText tone="muted" className="text-caption">
        {label}
      </OwnerText>
      <OwnerText className="font-familjen-bold text-headline">{value}</OwnerText>
    </View>
  );
}

export function OverviewStats({
  pendingCount,
  occupancyLabel,
}: {
  pendingCount: number;
  occupancyLabel: string;
}) {
  return (
    <View className="flex-row gap-2">
      <Stat label="Đơn chờ duyệt" value={pendingCount} />
      <Stat label="Hôm nay đã kín" value={occupancyLabel} />
    </View>
  );
}
