import type { PropsWithChildren } from 'react';
import { ScrollView, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { enterUp } from '@/components/ui/brand';
import { OwnerButton, OwnerHeader, OwnerPage } from '@/components/ui/owner-ui';
import { colors } from '@/shared/theme';

export function SettingsPage({
  title,
  saveTitle,
  onBack,
  onSave,
  disabled = false,
  showSave = true,
  children,
}: PropsWithChildren<{
  title: string;
  saveTitle: string;
  onBack: () => void;
  onSave: () => void;
  disabled?: boolean;
  showSave?: boolean;
}>) {
  const insets = useSafeAreaInsets();
  return (
    <OwnerPage scroll={false}>
      <OwnerHeader title={title} back onBack={onBack} />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerClassName="w-full max-w-screen-sm self-center px-4 pb-6 pt-2"
      >
        <Animated.View entering={enterUp(0)} style={{ gap: 24 }}>
          {children}
        </Animated.View>
      </ScrollView>
      {showSave ? (
        <Animated.View
          entering={enterUp(1)}
          style={{
            borderTopWidth: 1,
            borderTopColor: colors.divider,
            backgroundColor: colors.surface,
            paddingHorizontal: 16,
            paddingTop: 12,
            paddingBottom: Math.max(16, insets.bottom + 8),
          }}
        >
          <View className="w-full max-w-screen-sm self-center">
            <OwnerButton title={saveTitle} onPress={onSave} disabled={disabled} />
          </View>
        </Animated.View>
      ) : null}
    </OwnerPage>
  );
}
