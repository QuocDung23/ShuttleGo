import { Image, type ImageContentPosition } from 'expo-image';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  BrandWordmark,
  SplashOverlay,
  brand,
  brandImages,
  enterFromRight,
  enterUp,
} from '@/components/ui/brand';
import { fontFamilies } from '@/shared/theme';

const PAGES: { title: string; body: string; position: ImageContentPosition }[] = [
  {
    title: 'Tìm sân gần bạn',
    body: 'Xem sân quanh khu vực của bạn, giá theo giờ và số sân còn trống tối nay.',
    position: { top: '45%', left: '50%' },
  },
  {
    title: 'Xem lịch trống theo giờ',
    body: 'Lịch từng sân luôn được cập nhật. Bạn không cần gọi điện hay nhắn tin để hỏi giờ trống.',
    position: 'center',
  },
  {
    title: 'Đặt sân trong vài chạm',
    body: 'Chọn giờ, xác nhận và chờ chủ sân duyệt. Bạn sẽ nhận thông báo ngay khi đơn được xác nhận.',
    position: { top: '40%', left: '50%' },
  },
];

// NativeWind v4 wraps Pressable and drops function-style `style` on native, so track
// the pressed state ourselves and always pass a plain style object.
function PrimaryButton({ title, onPress }: { title: string; onPress: () => void }) {
  const [pressed, setPressed] = useState(false);
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      style={{
        minHeight: 48,
        borderRadius: 999,
        backgroundColor: brand.accent,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 24,
        opacity: pressed ? 0.88 : 1,
      }}
    >
      <Text style={{ fontFamily: fontFamilies.semibold, fontSize: 16, lineHeight: 22, color: brand.ink }}>
        {title}
      </Text>
    </Pressable>
  );
}

function TextButton({ title, onPress }: { title: string; onPress: () => void }) {
  const [pressed, setPressed] = useState(false);
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      style={{
        minHeight: 48,
        paddingHorizontal: 16,
        borderRadius: 999,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: pressed ? 'rgba(255,138,31,0.12)' : 'transparent',
      }}
    >
      <Text style={{ fontFamily: fontFamilies.semibold, fontSize: 14, lineHeight: 20, color: brand.accent }}>
        {title}
      </Text>
    </Pressable>
  );
}

export function OnboardingScreen({
  final = false,
  initialStep,
}: {
  final?: boolean;
  initialStep?: number;
}) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [idx, setIdx] = useState(final ? 2 : (initialStep ?? 0));
  const [ready, setReady] = useState(final || initialStep !== undefined);
  const last = idx === 2;
  const page = PAGES[idx];

  return (
    <View style={{ flex: 1, backgroundColor: brand.ink, paddingTop: insets.top }}>
      <StatusBar style="light" />
      {ready ? (
        <View style={{ flex: 1, width: '100%', maxWidth: 480, alignSelf: 'center' }}>
          {/* Top bar */}
          <Animated.View
            entering={enterUp(0)}
            style={{
              height: 56,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingLeft: 20,
              paddingRight: 8,
            }}
          >
            <BrandWordmark size={22} color={brand.text} accent={brand.accent} />
            {!last ? <TextButton title="Bỏ qua" onPress={() => router.replace('/login')} /> : null}
          </Animated.View>

          {/* Photo card */}
          <Animated.View
            entering={enterUp(1)}
            style={{
              flex: 1,
              minHeight: 0,
              marginTop: 8,
              marginHorizontal: 16,
              borderRadius: 28,
              backgroundColor: brand.inkCard,
              borderWidth: 1,
              borderColor: brand.inkBorder,
              overflow: 'hidden',
            }}
          >
            {PAGES.map((p, i) => (
              <Image
                key={i}
                source={brandImages.onboarding[i]}
                contentFit="cover"
                contentPosition={p.position}
                transition={300}
                accessibilityIgnoresInvertColors
                style={{ position: 'absolute', inset: 0, opacity: i === idx ? 1 : 0 }}
              />
            ))}
          </Animated.View>

          {/* Copy: re-mounted per page so it slides in from the right */}
          <View
            key={idx}
            style={{ paddingTop: 28, paddingHorizontal: 20, gap: 10, minHeight: 150 }}
          >
            <Animated.Text
              entering={enterFromRight(0)}
              style={{
                fontFamily: fontFamilies.bold,
                fontSize: 36,
                lineHeight: 40,
                letterSpacing: -1.2,
                color: brand.text,
              }}
            >
              {page.title}
            </Animated.Text>
            <Animated.Text
              entering={enterFromRight(1)}
              style={{ fontFamily: fontFamilies.regular, fontSize: 16, lineHeight: 24, color: brand.muted }}
            >
              {page.body}
            </Animated.Text>
          </View>

          {/* Dots + actions */}
          <Animated.View
            entering={enterUp(3)}
            style={{
              paddingTop: 16,
              paddingHorizontal: 16,
              paddingBottom: Math.max(28, insets.bottom + 12),
              gap: 16,
            }}
          >
            <View style={{ flexDirection: 'row', gap: 8, paddingLeft: 4 }}>
              {[0, 1, 2].map((i) => (
                <Pressable
                  key={i}
                  accessibilityRole="button"
                  accessibilityLabel={`Trang ${i + 1}`}
                  accessibilityState={{ selected: i === idx }}
                  hitSlop={10}
                  onPress={() => setIdx(i)}
                  style={{
                    width: i === idx ? 24 : 8,
                    height: 8,
                    borderRadius: 999,
                    backgroundColor: i === idx ? brand.accent : brand.inkDot,
                  }}
                />
              ))}
            </View>
            {!last ? (
              <>
                <PrimaryButton title="Tiếp tục" onPress={() => setIdx(Math.min(2, idx + 1))} />
                <View style={{ height: 48 }} />
              </>
            ) : (
              <>
                <PrimaryButton title="Tạo tài khoản" onPress={() => router.push('/register')} />
                <TextButton title="Tôi đã có tài khoản" onPress={() => router.replace('/login')} />
              </>
            )}
          </Animated.View>
        </View>
      ) : null}
      <SplashOverlay onDone={() => setReady(true)} />
    </View>
  );
}
