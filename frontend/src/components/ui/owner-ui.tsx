import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { Children, isValidElement, useState, type PropsWithChildren, type ReactNode } from 'react';
import {
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type TextProps,
} from 'react-native';
import Animated from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { enterUp } from '@/components/ui/brand';
import { colors } from '@/shared/theme';

type SymbolName = SymbolViewProps['name'];

export const ownerColors = {
  page: colors.background,
  card: colors.surface,
  ink: colors.onSurface,
  muted: colors.onSurfaceVariant,
  border: colors.divider,
  stroke: colors.outline,
  accent: colors.primary,
  accentSoft: colors.primaryContainer,
  accentInk: colors.onPrimaryContainer,
  onAccent: colors.onPrimary,
  shuttle: colors.shuttle,
  blue: colors.slotPendingBackground,
  blueInk: colors.slotPendingForeground,
  green: colors.slotAvailableBackground,
  greenInk: colors.slotAvailableForeground,
  greenOutline: colors.slotAvailableOutline,
  gray: colors.slotBookedBackground,
  container: colors.surfaceContainer,
  containerLow: colors.surfaceContainerLow,
  containerHigh: colors.surfaceContainerHigh,
  error: colors.error,
  scrim: colors.scrim,
};

const textToneClass = {
  default: 'text-on-surface',
  muted: 'text-on-surface-variant',
  primary: 'text-primary',
  onPrimary: 'text-on-primary',
  onPrimaryContainer: 'text-on-primary-container',
  pending: 'text-slot-pending-foreground',
  available: 'text-slot-available-foreground',
} as const;

type OwnerTextTone = keyof typeof textToneClass;

/** Staggers each direct child into place (the design's screen entrance). */
function Staggered({ children }: PropsWithChildren) {
  let index = 0;
  return (
    <>
      {Children.map(children, (child) => {
        if (!isValidElement(child)) return child;
        const i = Math.min(index++, 8);
        return <Animated.View entering={enterUp(i)}>{child}</Animated.View>;
      })}
    </>
  );
}

export function OwnerPage({ children, scroll = true, spacious = false }: PropsWithChildren<{ scroll?: boolean; spacious?: boolean }>) {
  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-transparent">
      {scroll ? (
        <ScrollView
          contentContainerClassName={`w-full max-w-screen-sm self-center px-4 ${spacious ? 'gap-6 pb-6 pt-3' : 'gap-3.5 pb-[22px] pt-2'}`}
          showsVerticalScrollIndicator={false}>
          <Staggered>{children}</Staggered>
        </ScrollView>
      ) : children}
    </SafeAreaView>
  );
}

/** Large title header of tab pages (design TopAppBar "medium"). */
export function OwnerPageTitle({ title, right }: { title: string; right?: ReactNode }) {
  return (
    <View className="-mx-1 pt-1">
      <View className="h-16 flex-row items-center justify-end">{right}</View>
      <OwnerText className="px-1 pb-0 font-familjen-bold text-headline">{title}</OwnerText>
    </View>
  );
}

export function OwnerText({ className = '', tone = 'default', style, ...props }: TextProps & { className?: string; tone?: OwnerTextTone }) {
  return (
    <Text
      className={`font-familjen ${textToneClass[tone]} ${className}`}
      style={[{ includeFontPadding: false }, style]}
      {...props}
    />
  );
}

export function OwnerIconButton({
  icon,
  label,
  onPress,
  tint = colors.onSurfaceVariant,
  outlined = false,
}: {
  icon: SymbolName;
  label: string;
  onPress?: () => void;
  tint?: string;
  outlined?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className={`h-12 w-12 items-center justify-center rounded-full active:bg-surface-container ${outlined ? 'border border-outline' : ''}`}>
      <SymbolView name={icon} size={24} tintColor={tint} />
    </Pressable>
  );
}

/** Small top app bar with a back arrow (design TopAppBar "small"). */
export function OwnerHeader({ title, back, right, onBack }: { title: string; back?: boolean; right?: ReactNode; onBack?: () => void }) {
  return (
    <View className="h-16 flex-row items-center gap-1 bg-transparent px-1">
      {back ? (
        <OwnerIconButton
          label="Quay lại"
          icon={{ ios: 'arrow.left', android: 'arrow_back', web: 'arrow_back' }}
          onPress={onBack}
        />
      ) : <View className="w-3" />}
      <OwnerText numberOfLines={1} className="flex-1 font-familjen-semibold text-title">{title}</OwnerText>
      {right}
    </View>
  );
}

const STATUS_CHIP = {
  pending: { label: 'Chờ duyệt', bg: 'bg-slot-pending-background', fg: colors.slotPendingForeground, icon: { ios: 'clock', android: 'schedule', web: 'schedule' } },
  confirmed: { label: 'Đã xác nhận', bg: 'bg-primary-container', fg: colors.onPrimaryContainer, icon: { ios: 'checkmark', android: 'check', web: 'check' } },
  cancelled: { label: 'Đã hủy', bg: 'bg-error-container', fg: colors.onErrorContainer, icon: { ios: 'xmark', android: 'close', web: 'close' } },
  done: { label: 'Hoàn thành', bg: 'bg-slot-booked-background', fg: '#857A72', icon: { ios: 'checkmark', android: 'check', web: 'check' } },
  expired: { label: 'Hết hạn giữ chỗ', bg: 'bg-slot-booked-background', fg: '#857A72', icon: { ios: 'clock.badge.xmark', android: 'timer_off', web: 'timer_off' } },
} as const satisfies Record<string, { label: string; bg: string; fg: string; icon: SymbolName }>;

export type OwnerStatus = keyof typeof STATUS_CHIP;

/** Booking status pill with icon (design StatusChip). */
export function StatusChip({ status, label }: { status: OwnerStatus; label?: string }) {
  const chip = STATUS_CHIP[status];
  return (
    <View className={`min-h-7 flex-row items-center gap-1 self-start rounded-full px-3 ${chip.bg}`}>
      <SymbolView name={chip.icon} size={16} tintColor={chip.fg} />
      <Text style={{ color: chip.fg, includeFontPadding: false }} className="font-familjen-semibold text-label">
        {label ?? chip.label}
      </Text>
    </View>
  );
}

/** Design FilterChip: 32px, 8px radius; selected shows a check on container. */
export function FilterChip({ label, selected = false, onPress }: { label: string; selected?: boolean; onPress?: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      hitSlop={{ top: 8, bottom: 8 }}
      className={`my-2 h-8 flex-row items-center gap-2 rounded-lg border ${selected ? 'border-transparent bg-primary-container pl-2 pr-4' : 'border-outline px-4'}`}>
      {selected ? (
        <SymbolView name={{ ios: 'checkmark', android: 'check', web: 'check' }} size={18} tintColor={colors.onPrimaryContainer} />
      ) : null}
      <OwnerText tone={selected ? 'onPrimaryContainer' : 'muted'} className="font-familjen-semibold text-label">{label}</OwnerText>
    </Pressable>
  );
}

/** Row with an icon and muted text (calendar / receipt lines on booking cards). */
export function IconLine({ icon, children }: PropsWithChildren<{ icon: SymbolName }>) {
  return (
    <View className="flex-row items-center gap-1.5">
      <SymbolView name={icon} size={16} tintColor={colors.onSurfaceVariant} />
      <OwnerText tone="muted" className="flex-1 text-body">{children}</OwnerText>
    </View>
  );
}

export const ownerIcons = {
  calendar: { ios: 'calendar', android: 'calendar_month', web: 'calendar_month' },
  receipt: { ios: 'doc.text', android: 'receipt_long', web: 'receipt_long' },
  chat: { ios: 'message', android: 'chat_bubble_outline', web: 'chat_bubble_outline' },
  check: { ios: 'checkmark', android: 'check', web: 'check' },
  chevron: { ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' },
  logout: { ios: 'rectangle.portrait.and.arrow.right', android: 'logout', web: 'logout' },
  stadium: { ios: 'sportscourt', android: 'stadium', web: 'stadium' },
} as const satisfies Record<string, SymbolName>;

export function OwnerCard({ children, className = '' }: PropsWithChildren<{ className?: string }>) {
  return <View className={`gap-3 rounded-3xl border border-divider bg-surface p-4 ${className}`}>{children}</View>;
}

export function OwnerButton({ title, onPress, outline = false, disabled = false, className = '', icon, testID }: { title: string; onPress?: () => void; outline?: boolean; disabled?: boolean; className?: string; icon?: SymbolName; testID?: string }) {
  const tint = disabled ? colors.onSurfaceVariant : outline ? colors.primary : colors.onPrimary;
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      className={`min-h-12 flex-row items-center justify-center gap-2 rounded-full px-5 ${disabled ? 'bg-slot-booked-background' : outline ? 'border border-outline bg-surface active:bg-surface-container' : 'bg-primary active:opacity-90'} ${className}`}>
      {icon ? <SymbolView name={icon} size={20} tintColor={tint} /> : null}
      {/* Colour set inline: the tone class did not update on web when `disabled` flipped. */}
      <OwnerText style={{ color: tint }} className="font-familjen-semibold text-label">{title}</OwnerText>
    </Pressable>
  );
}

export function OwnerChip({ title, selected = false, onPress }: { title: string; selected?: boolean; onPress?: () => void }) {
  return (
    <Pressable onPress={onPress} className="min-h-[34px] items-center justify-center rounded-xl bg-primary-container px-4">
      <OwnerText tone={selected ? 'onPrimaryContainer' : 'default'} className="font-familjen-semibold text-caption">{title}</OwnerText>
    </Pressable>
  );
}

/** Outlined text field: label sits inside the 56px field, above the value. */
export function OwnerInput({ label, onFocus, onBlur, ...props }: TextInputProps & { label: string }) {
  const [focused, setFocused] = useState(false);
  return (
    <View
      className={`min-h-14 justify-center rounded-lg bg-surface px-3 py-1.5 ${focused ? 'border-2 border-primary' : 'border border-outline'}`}>
      <OwnerText tone={focused ? 'primary' : 'muted'} className="text-caption">{label}</OwnerText>
      <TextInput
        className="p-0 font-familjen text-body-lg text-on-surface outline-none"
        placeholderTextColor={ownerColors.muted}
        onFocus={(event) => {
          setFocused(true);
          onFocus?.(event);
        }}
        onBlur={(event) => {
          setFocused(false);
          onBlur?.(event);
        }}
        {...props}
      />
    </View>
  );
}
