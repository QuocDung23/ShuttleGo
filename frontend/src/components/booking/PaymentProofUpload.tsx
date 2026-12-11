import { Image } from 'expo-image';
import { File } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { Platform, Pressable, View } from 'react-native';

import { OwnerText } from '@/components/ui/owner-ui';
import { ApiError } from '@/data/api/client';
import { bookingRepository } from '@/data/repositories/bookingRepository';
import { colors } from '@/shared/theme';

export function PaymentProofUpload({ bookingId, disabled, proofId, onProofChange, onBusyChange }: {
  bookingId: number;
  disabled: boolean;
  proofId: string | null;
  onProofChange: (id: string | null) => void;
  onBusyChange: (busy: boolean) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [asset, setAsset] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [error, setError] = useState('');

  const upload = async (selected: ImagePicker.ImagePickerAsset) => {
    const file = Platform.OS === 'web' ? selected.file : new File(selected.uri);
    if (!file || file.size === 0) {
      setAsset(null);
      setError('Không đọc được ảnh đã chọn. Vui lòng chọn lại ảnh.');
      return;
    }
    if (file.type !== 'image/png' && file.type !== 'image/jpeg') {
      setAsset(null);
      setError('Chọn ảnh định dạng JPG hoặc PNG.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setAsset(null);
      setError('Ảnh vượt quá 10 MB. Vui lòng chọn ảnh nhỏ hơn.');
      return;
    }

    setAsset(selected);
    const form = new FormData();
    form.append('image', file);
    setUploading(true);
    const result = await bookingRepository.uploadPaymentProof(bookingId, form);
    onProofChange(result.proofId);
  };

  const select = async (retry = false) => {
    if (disabled || busy) return;
    setBusy(true);
    onBusyChange(true);
    try {
      const selected = retry ? asset : (await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        preferredAssetRepresentationMode: ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible,
      })).assets?.[0];
      if (!selected) return;
      setError('');
      onProofChange(null);
      await upload(selected);
    } catch (cause) {
      setError(cause instanceof ApiError
        ? cause.message
        : 'Không tải được ảnh. Vui lòng thử lại hoặc chọn ảnh khác.');
    } finally {
      setUploading(false);
      setBusy(false);
      onBusyChange(false);
    }
  };

  return (
    <View className="gap-2">
      <OwnerText className="font-familjen-semibold text-body text-guest-on-surface">
        Ảnh biên lai chuyển khoản
      </OwnerText>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: disabled || busy, busy }}
        accessibilityLabel={asset ? 'Đổi ảnh' : 'Tải ảnh biên lai'}
        disabled={disabled || busy}
        onPress={() => void select()}
        className={`min-h-[86px] flex-row items-center gap-3 rounded-2xl border p-3 active:opacity-75 ${
          error ? 'border-error bg-error-container' : proofId ? 'border-guest-outline bg-guest-surface' : 'border-dashed border-outline bg-guest-surface'
        }`}
      >
        {asset ? (
          <Image source={asset.uri} accessibilityLabel="Ảnh biên lai đã chọn"
            contentFit="cover" style={{ width: 54, height: 54, borderRadius: 10 }} />
        ) : (
          <View className="h-12 w-12 items-center justify-center rounded-xl bg-primary-container">
            <SymbolView name={{ ios: 'photo.badge.plus', android: 'add_photo_alternate', web: 'add_photo_alternate' }}
              size={22} tintColor={colors.primary} />
          </View>
        )}
        <View className="flex-1 gap-0.5">
          <OwnerText className="font-familjen-semibold text-body text-guest-on-surface">
            {uploading ? 'Đang tải ảnh...' : busy ? 'Đang chuẩn bị ảnh...' : proofId ? 'Biên lai đã tải lên' : 'Tải ảnh biên lai'}
          </OwnerText>
          <OwnerText className="text-caption text-guest-on-surface-variant">
            {proofId ? 'Chạm để đổi ảnh' : 'JPG hoặc PNG, tối đa 10 MB'}
          </OwnerText>
        </View>
      </Pressable>
      {error ? (
        <OwnerText accessibilityLiveRegion="polite" className="text-body-sm text-error">{error}</OwnerText>
      ) : null}
      {error && asset ? (
        <Pressable accessibilityRole="button" disabled={disabled || busy}
          onPress={() => void select(true)} className="min-h-11 justify-center self-start px-1">
          <OwnerText tone="primary" className="font-familjen-semibold">Thử tải lại</OwnerText>
        </Pressable>
      ) : null}
    </View>
  );
}
