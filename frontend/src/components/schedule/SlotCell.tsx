import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { Pressable, Text, View, type StyleProp, type ViewStyle } from "react-native";

import { colors, fontFamilies } from "@/shared/theme";

export type SlotCellStatus = "available" | "selected" | "pending" | "booked";

const BOOKED_INK = "#857A72";

const STATES = {
  available: { bg: colors.surface, ink: colors.onSurface, border: colors.primary, borderWidth: 1.5, icon: null },
  selected: {
    bg: colors.shuttle,
    ink: colors.onShuttle,
    border: colors.primary,
    borderWidth: 2,
    icon: { ios: "checkmark", android: "check", web: "check" },
  },
  pending: {
    bg: colors.slotPendingBackground,
    ink: colors.slotPendingForeground,
    border: "transparent",
    borderWidth: 1.5,
    icon: { ios: "clock", android: "schedule", web: "schedule" },
  },
  booked: {
    bg: colors.slotBookedBackground,
    ink: BOOKED_INK,
    border: "transparent",
    borderWidth: 1.5,
    icon: { ios: "lock", android: "lock", web: "lock" },
  },
} as const;

/** Time slot cell from the design system (time on top, price/status below). */
export function SlotCell({
  time,
  sub,
  status,
  onPress,
  disabled,
  style,
  testID,
}: {
  time: string;
  sub: string;
  status: SlotCellStatus;
  onPress?: () => void;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}) {
  const st = STATES[status];
  // NativeWind v4 drops function-style `style` on native Pressable; use a plain array.
  const [pressed, setPressed] = useState(false);
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={`${time}, ${sub}`}
      accessibilityState={{ disabled, selected: status === "selected" }}
      disabled={disabled}
      onPress={onPress}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      style={[
        {
          minHeight: 56,
          borderRadius: 12,
          paddingVertical: 8,
          paddingHorizontal: 4,
          alignItems: "center",
          justifyContent: "center",
          gap: 2,
          backgroundColor: st.bg,
          borderColor: st.border,
          borderWidth: st.borderWidth,
          opacity: pressed ? 0.85 : 1,
        },
        style,
      ]}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
        {st.icon ? <SymbolView name={st.icon} size={14} tintColor={st.ink} /> : null}
        <Text style={{ fontFamily: fontFamilies.semibold, fontSize: 14, lineHeight: 20, color: st.ink }}>{time}</Text>
      </View>
      <Text
        numberOfLines={1}
        style={{ fontFamily: fontFamilies.medium, fontSize: 12, lineHeight: 16, color: st.ink }}
      >
        {sub}
      </Text>
    </Pressable>
  );
}
