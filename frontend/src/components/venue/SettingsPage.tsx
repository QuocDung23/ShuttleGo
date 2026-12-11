import type { PropsWithChildren } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';

import { OwnerButton, OwnerHeader, OwnerPage } from '@/components/ui/owner-ui';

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
  return (
    <OwnerPage scroll={false}>
      <KeyboardAvoidingView
        className="flex-1"
        behavior={
          Platform.OS === 'ios' ? 'padding' : Platform.OS === 'android' ? 'height' : undefined
        }
      >
        <OwnerHeader title={title} back onBack={onBack} />
        <ScrollView
          className="flex-1"
          keyboardShouldPersistTaps="handled"
          contentContainerClassName="w-full max-w-screen-sm self-center gap-3.5 px-4 pb-[18px] pt-2"
        >
          {children}
        </ScrollView>
        {showSave ? (
          <View className="items-center border-t border-divider bg-background px-4 pb-3.5 pt-3">
            <OwnerButton
              title={saveTitle}
              onPress={onSave}
              disabled={disabled}
              className="w-[95%]"
            />
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </OwnerPage>
  );
}
