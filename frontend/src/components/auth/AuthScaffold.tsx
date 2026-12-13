import { Image } from "expo-image";
import { SymbolView } from "expo-symbols";
import type { PropsWithChildren, ReactNode } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import Animated from "react-native-reanimated";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import {
  BrandWordmark,
  ScreenFlight,
  brand,
  brandImages,
  displayText,
  enterUp,
  heroGradient,
} from "@/components/ui/brand";
import { OwnerText, ownerColors } from "@/components/ui/owner-ui";
import { fontFamilies } from "@/shared/theme";

/**
 * Auth page frame. Without `hero` it is a plain page; with `hero` the top of the
 * page becomes the design's peach gradient header (running under the status
 * bar), and `sheet` lays the form on a rounded sheet that overlaps it.
 */
export function AuthScaffold({
  children,
  footer,
  hero,
  sheet = false,
}: PropsWithChildren<{ footer?: ReactNode; hero?: ReactNode; sheet?: boolean }>) {
  const insets = useSafeAreaInsets();

  if (!hero) {
    return (
      <SafeAreaView className="flex-1 bg-transparent">
        <KeyboardAvoidingView
          className="flex-1"
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <ScrollView
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerClassName="w-full max-w-[480px] grow self-center px-6 pb-6 pt-3"
          >
            <Animated.View entering={enterUp(0)}>{children}</Animated.View>
            {footer ? (
              <Animated.View entering={enterUp(1)} style={{ marginTop: "auto", paddingTop: 32 }}>
                {footer}
              </Animated.View>
            ) : null}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    );
  }

  return (
    <View className="flex-1 bg-transparent">
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ flexGrow: 1 }}
          style={sheet ? { backgroundImage: heroGradient } : undefined}
        >
          <View
            style={{
              backgroundImage: heroGradient,
              paddingTop: insets.top,
              overflow: "hidden",
              flexShrink: 0,
            }}
          >
            <View className="w-full max-w-[480px] self-center">{hero}</View>
          </View>
          <View
            style={[
              { flexGrow: 1, flexShrink: 0 },
              sheet
                ? {
                    marginTop: -24,
                    backgroundColor: brand.sheet,
                    borderTopLeftRadius: 28,
                    borderTopRightRadius: 28,
                  }
                : null,
            ]}
          >
            <View
              className="w-full max-w-[480px] grow self-center px-4 pt-6"
              style={{ paddingBottom: Math.max(28, insets.bottom + 12) }}
            >
              <Animated.View entering={enterUp(1)}>{children}</Animated.View>
              {footer ? (
                <Animated.View entering={enterUp(2)} style={{ marginTop: "auto", gap: 8, paddingTop: 32 }}>
                  {footer}
                </Animated.View>
              ) : null}
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
      <ScreenFlight />
    </View>
  );
}

/** Login hero: wordmark, big title and the faded shuttlecock photo. */
export function AuthBrandHero({
  title,
  description,
}: {
  title: string;
  description?: string;
}) {
  return (
    <View style={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 48, gap: 28 }}>
      <Image
        source={brandImages.shuttleWatermark}
        contentFit="contain"
        accessible={false}
        style={{
          position: "absolute",
          top: -40,
          right: -60,
          width: 300,
          height: 337,
          opacity: 0.22,
          mixBlendMode: "multiply",
          filter: "grayscale(0.4)",
        }}
      />
      <BrandWordmark size={28} />
      <View style={{ gap: 8 }}>
        <Text
          style={{
            fontFamily: fontFamilies.bold,
            fontSize: 44,
            lineHeight: 48,
            letterSpacing: -1.6,
            color: "#1F1A17",
          }}
        >
          {title}
        </Text>
        {description ? (
          <Text style={{ fontFamily: fontFamilies.regular, fontSize: 16, lineHeight: 24, color: "#6E625A" }}>
            {description}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

/** Hero with a back button and a large title (register, OTP). */
export function AuthBackHero({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <View style={{ paddingLeft: 8, paddingRight: 16, paddingBottom: 24, gap: 4 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Quay lại"
        onPress={onBack}
        className="h-12 w-12 items-center justify-center rounded-full active:bg-white/40"
      >
        <SymbolView
          name={{ ios: "arrow.left", android: "arrow_back", web: "arrow_back" }}
          size={24}
          tintColor={ownerColors.ink}
        />
      </Pressable>
      <Text style={[displayText, { paddingLeft: 8 }]}>{title}</Text>
    </View>
  );
}

export function AuthBackHeader({
  title,
  onBack,
}: {
  title: string;
  onBack: () => void;
}) {
  return (
    <View className="mb-10 h-12 flex-row items-center">
      <Pressable
        accessibilityRole="button"
        onPress={onBack}
        className="-ml-3 h-12 w-12 items-center justify-center"
      >
        <SymbolView
          name={{
            ios: "chevron.left",
            android: "arrow_back",
            web: "arrow_back",
          }}
          size={22}
          tintColor={ownerColors.ink}
        />
      </Pressable>
      <OwnerText className="font-familjen-semibold text-title-sm">
        {title}
      </OwnerText>
    </View>
  );
}

export function AuthTitle({
  title,
  description,
}: {
  title: string;
  description?: ReactNode;
}) {
  return (
    <View className="gap-3">
      <OwnerText className="font-familjen-bold text-headline-lg">
        {title}
      </OwnerText>
      {description ? (
        <OwnerText tone="muted" className="text-body-lg">
          {description}
        </OwnerText>
      ) : null}
    </View>
  );
}
