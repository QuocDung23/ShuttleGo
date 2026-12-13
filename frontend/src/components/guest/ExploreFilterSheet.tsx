import { SymbolView } from "expo-symbols";
import { useMemo, useState, type ReactNode } from "react";
import { Modal, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { FilterChip, OwnerButton, OwnerText } from "@/components/ui/owner-ui";
import type { Venue } from "@/models/venue";
import { colors } from "@/shared/theme";

export type PriceRangeId = "lt80" | "80to120" | "gt120";

export const PRICE_RANGES: { id: PriceRangeId; label: string; min?: number; max?: number }[] = [
  { id: "lt80", label: "Dưới 80.000đ", max: 79_999 },
  { id: "80to120", label: "80.000đ – 120.000đ", min: 80_000, max: 120_000 },
  { id: "gt120", label: "Trên 120.000đ", min: 120_001 },
];

export type ExploreFilters = {
  city: string | null;
  district: string | null;
  price: PriceRangeId | null;
};

export const EMPTY_FILTERS: ExploreFilters = { city: null, district: null, price: null };

export function countActiveFilters(f: ExploreFilters) {
  return [f.city, f.district, f.price].filter(Boolean).length;
}

/** Lowest hourly price of a venue, or null when it has no price rules. */
export function minPricePerHour(venue: Venue) {
  const rules = venue.priceRules ?? [];
  return rules.length ? Math.min(...rules.map((r) => r.pricePerHour)) : null;
}

export function matchesFilters(venue: Venue, f: ExploreFilters) {
  if (f.city && venue.city !== f.city) return false;
  if (f.district && venue.district !== f.district) return false;
  if (f.price) {
    const range = PRICE_RANGES.find((r) => r.id === f.price)!;
    const price = minPricePerHour(venue);
    if (price === null) return false;
    if (range.min !== undefined && price < range.min) return false;
    if (range.max !== undefined && price > range.max) return false;
  }
  return true;
}

const byVi = (a: string, b: string) => a.localeCompare(b, "vi", { numeric: true });
const unique = (values: (string | null | undefined)[]) =>
  [...new Set(values.filter((v): v is string => !!v?.trim()))].sort(byVi);

export function ExploreFilterSheet({
  visible,
  venues,
  value,
  onApply,
  onClose,
}: {
  visible: boolean;
  venues: Venue[];
  value: ExploreFilters;
  onApply: (filters: ExploreFilters) => void;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const [draft, setDraft] = useState(value);
  const [wasVisible, setWasVisible] = useState(visible);

  // Start from the applied filters each time the sheet opens.
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) setDraft(value);
  }

  const cities = useMemo(() => unique(venues.map((v) => v.city)), [venues]);
  const districts = useMemo(
    () => unique(venues.filter((v) => !draft.city || v.city === draft.city).map((v) => v.district)),
    [venues, draft.city],
  );
  const resultCount = useMemo(
    () => venues.filter((v) => matchesFilters(v, draft)).length,
    [venues, draft],
  );

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View className="flex-1 justify-end">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Đóng bộ lọc"
          onPress={onClose}
          className="absolute inset-0"
          style={{ backgroundColor: "rgba(0,0,0,0.35)" }}
        />
        <View
          className="max-h-[85%] w-full max-w-[560px] self-center rounded-t-3xl bg-surface"
          style={{ paddingBottom: Math.max(16, insets.bottom + 8) }}
        >
          <View className="flex-row items-center justify-between px-5 pb-2 pt-4">
            <OwnerText className="font-familjen-bold text-headline">Bộ lọc</OwnerText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Đóng"
              onPress={onClose}
              hitSlop={8}
              className="h-10 w-10 items-center justify-center rounded-full active:bg-surface-container"
            >
              <SymbolView
                name={{ ios: "xmark", android: "close", web: "close" }}
                size={20}
                tintColor={colors.onSurface}
              />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 8, gap: 16 }}>
            <Section title="Tỉnh / Thành phố">
              <FilterChip
                label="Tất cả"
                selected={!draft.city}
                onPress={() => setDraft((d) => ({ ...d, city: null, district: null }))}
              />
              {cities.map((city) => (
                <FilterChip
                  key={city}
                  label={city}
                  selected={draft.city === city}
                  onPress={() =>
                    setDraft((d) =>
                      d.city === city ? { ...d, city: null, district: null } : { ...d, city, district: null },
                    )
                  }
                />
              ))}
            </Section>

            <Section title="Quận / Huyện">
              <FilterChip
                label="Tất cả"
                selected={!draft.district}
                onPress={() => setDraft((d) => ({ ...d, district: null }))}
              />
              {districts.map((district) => (
                <FilterChip
                  key={district}
                  label={district}
                  selected={draft.district === district}
                  onPress={() =>
                    setDraft((d) => ({ ...d, district: d.district === district ? null : district }))
                  }
                />
              ))}
            </Section>

            <Section title="Giá thấp nhất mỗi giờ">
              <FilterChip
                label="Tất cả"
                selected={!draft.price}
                onPress={() => setDraft((d) => ({ ...d, price: null }))}
              />
              {PRICE_RANGES.map((range) => (
                <FilterChip
                  key={range.id}
                  label={range.label}
                  selected={draft.price === range.id}
                  onPress={() =>
                    setDraft((d) => ({ ...d, price: d.price === range.id ? null : range.id }))
                  }
                />
              ))}
            </Section>
          </ScrollView>

          <View className="flex-row gap-3 px-5 pt-3">
            <OwnerButton
              outline
              title="Xóa lọc"
              className="flex-1"
              disabled={countActiveFilters(draft) === 0}
              onPress={() => setDraft(EMPTY_FILTERS)}
            />
            <OwnerButton
              title={`Xem ${resultCount} sân`}
              className="flex-[2]"
              onPress={() => onApply(draft)}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View className="gap-1">
      <OwnerText className="font-familjen-semibold text-title-sm">{title}</OwnerText>
      <View className="flex-row flex-wrap gap-x-2">{children}</View>
    </View>
  );
}
