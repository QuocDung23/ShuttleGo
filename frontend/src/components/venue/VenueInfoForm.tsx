import { Image } from 'expo-image';
import { useState } from 'react';
import { SymbolView } from 'expo-symbols';
import { View } from 'react-native';

import { OwnerButton, OwnerInput, OwnerText } from '@/components/ui/owner-ui';
import { pickVenueImage } from '@/components/venue/pickVenueImage';
import { resolveMediaUrl } from '@/shared/media';
import { colors } from '@/shared/theme';
import type { OwnerSetupVenueInfo } from '@/features/venue/ownerSetupContext';

export function VenueInfoForm({
  value,
  onChange,
}: {
  value: OwnerSetupVenueInfo;
  onChange: (patch: Partial<OwnerSetupVenueInfo>) => void;
}) {
  const [pickingCover, setPickingCover] = useState(false);

  const selectCoverImage = async () => {
    setPickingCover(true);
    const coverImageUrl = await pickVenueImage({ aspect: [16, 7], width: 1280 });
    if (coverImageUrl) onChange({ coverImageUrl });
    setPickingCover(false);
  };

  return (
    <>
      <View className="gap-2">
      <View
        className="items-center justify-center gap-1 overflow-hidden rounded-2xl bg-primary-container"
        style={{ aspectRatio: 16 / 7 }}
      >
        {value.coverImageUrl.trim() ? (
          <Image
            source={{ uri: resolveMediaUrl(value.coverImageUrl) ?? undefined }}
            contentFit="cover"
            style={{ width: '100%', height: '100%', borderRadius: 16 }}
          />
        ) : (
          <>
            <SymbolView
              name={{ ios: 'photo', android: 'image', web: 'image' }}
              size={24}
              tintColor={colors.onPrimaryContainer}
            />
            <OwnerText tone="onPrimaryContainer" className="text-caption">
              Ảnh bìa sân · tỉ lệ 16:7
            </OwnerText>
          </>
        )}
      </View>
      <OwnerButton
        title={pickingCover ? 'Đang mở thư viện...' : value.coverImageUrl ? 'Đổi ảnh bìa' : 'Thêm ảnh'}
        outline
        icon={{ ios: 'photo.badge.plus', android: 'add_photo_alternate', web: 'add_photo_alternate' }}
        disabled={pickingCover}
        onPress={() => void selectCoverImage()}
      />
      </View>
      <View className="gap-4">
      <OwnerInput label="Tên sân" value={value.name} onChangeText={(name) => onChange({ name })} />
      <OwnerInput
        label="Địa chỉ"
        value={value.address}
        onChangeText={(address) => onChange({ address })}
      />
      <OwnerInput
        label="Quận / huyện"
        value={value.district}
        onChangeText={(district) => onChange({ district })}
      />
      <OwnerInput
        label="Thành phố"
        value={value.city}
        onChangeText={(city) => onChange({ city })}
      />
      <OwnerInput
        label="Số điện thoại liên hệ"
        value={value.phone}
        onChangeText={(phone) => onChange({ phone })}
        keyboardType="phone-pad"
      />
      <OwnerInput
        label="Mô tả ngắn"
        value={value.description}
        onChangeText={(description) => onChange({ description })}
      />
      </View>
    </>
  );
}
