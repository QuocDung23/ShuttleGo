import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import Animated from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  EMPTY_FILTERS,
  ExploreFilterSheet,
  PRICE_RANGES,
  countActiveFilters,
  matchesFilters,
  minPricePerHour,
  type ExploreFilters,
} from "@/components/guest/ExploreFilterSheet";
import { GuestTabBar } from "@/components/guest/GuestTabBar";
import { UnreadNotificationBadge } from "@/components/notifications/UnreadNotificationBadge";
import {
  BrandWordmark,
  ScreenFlight,
  brand,
  displayText,
  enterUp,
  fallbackCourtImage,
  heroStyle,
} from "@/components/ui/brand";
import { OwnerText } from "@/components/ui/owner-ui";
import { venueRepository } from "@/data/repositories/venueRepository";
import { useNotificationsFeed } from "@/features/notifications/hooks/useNotificationsFeed";
import type { Venue } from "@/models/venue";
import { resolveMediaUrl } from "@/shared/media";
import { colors } from "@/shared/theme";

let exploreVenueCache: Venue[] | null = null;

function normalizeSearch(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .trim();
}

function formatVnd(value: number) {
  return `${value.toLocaleString("vi-VN")}đ`;
}

function getPriceFrom(venue: Venue) {
  const min = minPricePerHour(venue);
  return min === null ? "Liên hệ" : formatVnd(min);
}

export function ExploreScreen() {
  const router = useRouter();
  const { unreadCount } = useNotificationsFeed();
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState("");
  const [venues, setVenues] = useState<Venue[]>(() => exploreVenueCache ?? []);
  const [loading, setLoading] = useState(exploreVenueCache === null);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [filters, setFilters] = useState<ExploreFilters>(EMPTY_FILTERS);
  const [filterOpen, setFilterOpen] = useState(false);
  const activeFilterCount = countActiveFilters(filters);

  const load = useCallback(async () => {
    try {
      setError("");
      const res = await venueRepository.list({
        status: "approved",
        limit: 100,
      });
      exploreVenueCache = res.data;
      setVenues(res.data);
    } catch {
      if (exploreVenueCache === null) {
        setError("Không thể tải danh sách sân. Vui lòng thử lại.");
      }
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(exploreVenueCache === null);
      await load();
      if (!cancelled) setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const shown = useMemo(() => {
    const q = normalizeSearch(query);
    return venues.filter(
      (venue) =>
        matchesFilters(venue, filters) &&
        (!q ||
          [venue.name, venue.address, venue.district, venue.city]
            .filter(Boolean)
            .some((field) => normalizeSearch(String(field)).includes(q))),
    );
  }, [query, venues, filters]);

  const activeChips = [
    filters.city && { key: "city", label: filters.city, clear: { city: null, district: null } },
    filters.district && { key: "district", label: filters.district, clear: { district: null } },
    filters.price && {
      key: "price",
      label: PRICE_RANGES.find((r) => r.id === filters.price)?.label ?? "",
      clear: { price: null },
    },
  ].filter(Boolean) as { key: string; label: string; clear: Partial<ExploreFilters> }[];

  const venueCountLabel = loading ? "Đang tải..." : `${shown.length} sân`;
  const area =
    venues.find((venue) => venue.district || venue.city)?.city ?? "TP. Hồ Chí Minh";

  return (
    <View className="flex-1 bg-transparent">
      <StatusBar style="dark" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void onRefresh()}
            tintColor={colors.primary}
            colors={[colors.primary]}
            progressBackgroundColor={brand.heroTop}
            title="Đang cập nhật lịch trống"
            titleColor={colors.onSurfaceVariant}
          />
        }
        contentContainerStyle={{ paddingBottom: 24 }}
      >
        {/* Hero header */}
        <Animated.View
          entering={enterUp(0)}
          style={[heroStyle, { paddingTop: insets.top + 8, paddingHorizontal: 16, paddingBottom: 24 }]}
        >
          <View className="w-full max-w-[560px] gap-4 self-center">
            <View className="flex-row items-center justify-between">
              <View className="gap-0.5">
                <View className="flex-row items-center gap-1">
                  <SymbolView
                    name={{ ios: "mappin", android: "location_on", web: "location_on" }}
                    size={14}
                    tintColor={colors.onSurfaceVariant}
                  />
                  <OwnerText tone="muted" className="text-caption">
                    {area}
                  </OwnerText>
                </View>
                <BrandWordmark size={22} />
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={unreadCount ? `Thông báo, ${unreadCount} chưa đọc` : "Thông báo"}
                onPress={() => router.push("/notifications")}
                className="relative h-12 w-12 items-center justify-center rounded-full active:bg-white/40"
              >
                <SymbolView
                  name={{ ios: "bell", android: "notifications", web: "notifications" }}
                  size={24}
                  tintColor={colors.onSurface}
                />
                <UnreadNotificationBadge count={unreadCount} />
              </Pressable>
            </View>
            <Text style={displayText}>Tối nay chơi ở đâu?</Text>
            <View className="flex-row items-center gap-2">
              <View
                className="h-14 flex-1 flex-row items-center gap-3 rounded-full px-4"
                style={{ backgroundColor: "#FFFFFF", borderWidth: 1.5, borderColor: brand.searchBorder }}
              >
                <SymbolView
                  name={{ ios: "magnifyingglass", android: "search", web: "search" }}
                  size={22}
                  tintColor={colors.onSurfaceVariant}
                />
                <TextInput
                  accessibilityLabel="Tìm sân theo tên hoặc khu vực"
                  placeholder="Tìm sân theo tên hoặc khu vực"
                  placeholderTextColor={colors.onSurfaceVariant}
                  value={query}
                  onChangeText={setQuery}
                  returnKeyType="search"
                  className="flex-1 font-familjen text-body-lg text-on-surface outline-none"
                />
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={
                  activeFilterCount ? `Bộ lọc, đang bật ${activeFilterCount}` : "Bộ lọc"
                }
                onPress={() => setFilterOpen(true)}
                className="relative h-14 w-14 items-center justify-center rounded-full active:opacity-80"
                style={{
                  backgroundColor: activeFilterCount ? brand.accent : "#FFFFFF",
                  borderWidth: 1.5,
                  borderColor: activeFilterCount ? brand.accent : brand.searchBorder,
                }}
              >
                <SymbolView
                  name={{ ios: "line.3.horizontal.decrease", android: "tune", web: "tune" }}
                  size={22}
                  tintColor={activeFilterCount ? "#FFFFFF" : colors.onSurface}
                />
                {activeFilterCount ? (
                  <View
                    className="absolute -right-0.5 -top-0.5 h-5 min-w-[20px] items-center justify-center rounded-full px-1"
                    style={{ backgroundColor: colors.onSurface }}
                  >
                    <Text style={{ color: "#FFFFFF", fontSize: 11, fontWeight: "700" }}>
                      {activeFilterCount}
                    </Text>
                  </View>
                ) : null}
              </Pressable>
            </View>
            {activeChips.length ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                {activeChips.map((chip) => (
                  <Pressable
                    key={chip.key}
                    accessibilityRole="button"
                    accessibilityLabel={`Bỏ lọc ${chip.label}`}
                    onPress={() => setFilters((f) => ({ ...f, ...chip.clear }))}
                    className="h-8 flex-row items-center gap-1 rounded-full bg-primary-container pl-3 pr-2 active:opacity-80"
                  >
                    <OwnerText tone="onPrimaryContainer" className="font-familjen-semibold text-label">
                      {chip.label}
                    </OwnerText>
                    <SymbolView
                      name={{ ios: "xmark", android: "close", web: "close" }}
                      size={14}
                      tintColor={colors.onPrimaryContainer}
                    />
                  </Pressable>
                ))}
              </ScrollView>
            ) : null}
          </View>
        </Animated.View>

        <View className="w-full max-w-[560px] gap-3 self-center px-4 pt-4">
          <Animated.View
            entering={enterUp(1)}
            style={{ flexDirection: "row", alignItems: "baseline", justifyContent: "space-between" }}
          >
            <OwnerText className="font-familjen-semibold text-title text-on-surface">
              Sân gần bạn
            </OwnerText>
            <OwnerText tone="muted" className="text-caption">
              {venueCountLabel}
            </OwnerText>
          </Animated.View>

          {loading ? (
            <View className="items-center py-6">
              <ActivityIndicator color={colors.primary} />
            </View>
          ) : error ? (
            <OwnerText tone="muted" className="text-body">
              {error}
            </OwnerText>
          ) : shown.length === 0 ? (
            <View className="items-center gap-2 px-4 py-10">
              <SymbolView
                name={{ ios: "magnifyingglass", android: "search", web: "search" }}
                size={24}
                tintColor={colors.onSurfaceVariant}
              />
              <OwnerText className="font-familjen-semibold text-title-sm">
                {venues.length === 0 ? "Chưa có sân nào được duyệt" : "Không tìm thấy sân phù hợp"}
              </OwnerText>
              <OwnerText tone="muted" className="text-center text-body">
                {venues.length === 0
                  ? "Sân mới sẽ hiện ở đây khi được duyệt."
                  : activeFilterCount
                    ? "Hãy thử từ khóa khác hoặc bỏ bớt bộ lọc."
                    : "Hãy thử từ khóa khác."}
              </OwnerText>
              {activeFilterCount ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setFilters(EMPTY_FILTERS)}
                  className="mt-1 h-10 items-center justify-center rounded-full px-4 active:opacity-70"
                >
                  <OwnerText className="font-familjen-semibold text-label" style={{ color: brand.accent }}>
                    Xóa tất cả bộ lọc
                  </OwnerText>
                </Pressable>
              ) : null}
            </View>
          ) : (
            shown.map((venue, index) => (
              <Animated.View key={venue.id} entering={enterUp(index + 2)}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Đặt sân ${venue.name}`}
                  onPress={() =>
                    router.push({
                      pathname: "/(guest)/booking",
                      params: { venueId: String(venue.id) },
                    })
                  }
                  className="active:opacity-90"
                >
                  <VenueCard venue={venue} />
                </Pressable>
              </Animated.View>
            ))
          )}
        </View>
      </ScrollView>

      <GuestTabBar active="explore" />
      <ScreenFlight />
      <ExploreFilterSheet
        visible={filterOpen}
        venues={venues}
        value={filters}
        onApply={(next) => {
          setFilters(next);
          setFilterOpen(false);
        }}
        onClose={() => setFilterOpen(false)}
      />
    </View>
  );
}

function VenueCard({ venue }: { venue: Venue }) {
  const image = resolveMediaUrl(venue.coverImageUrl) ?? fallbackCourtImage(venue.id);
  const location =
    [venue.district, venue.city].filter(Boolean).join(", ") || venue.address;
  const courtsCount = venue.courts?.length ?? 0;

  return (
    <View className="overflow-hidden rounded-3xl border border-divider bg-surface">
      <Image
        source={image}
        contentFit="cover"
        transition={200}
        accessibilityLabel={`Ảnh ${venue.name}`}
        style={{ width: "100%", aspectRatio: 16 / 7, backgroundColor: colors.primaryContainer }}
      />
      <View className="gap-2 p-4">
        <OwnerText numberOfLines={2} className="font-familjen-semibold text-title text-on-surface">
          {venue.name}
        </OwnerText>
        <OwnerText tone="muted" className="text-body">
          {location}
        </OwnerText>
        <View className="mt-2 flex-row items-center justify-between gap-2">
          <OwnerText className="font-familjen-semibold text-title-sm text-on-surface">
            Từ {getPriceFrom(venue)} / giờ
          </OwnerText>
          <View className="rounded-full bg-primary-container px-3 py-1.5">
            <OwnerText tone="onPrimaryContainer" className="font-familjen-semibold text-caption">
              {courtsCount > 0 ? `${courtsCount} sân` : "Sân"}
            </OwnerText>
          </View>
        </View>
      </View>
    </View>
  );
}
