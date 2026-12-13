import { ScrollView } from "react-native";

import { FilterChip } from "@/components/ui/owner-ui";
import type { RevenueFilter } from "@/models/revenue";

export function RevenueFilters({
  filters,
  value,
  onChange,
}: {
  filters: RevenueFilter[];
  value: RevenueFilter;
  onChange: (filter: RevenueFilter) => void;
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      className="-mx-4"
      contentContainerClassName="gap-2 px-4"
    >
      {filters.map((item) => (
        <FilterChip key={item} label={item} selected={value === item} onPress={() => onChange(item)} />
      ))}
    </ScrollView>
  );
}
