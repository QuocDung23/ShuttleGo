import { Redirect, useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { OwnerButton, OwnerCard, OwnerHeader, OwnerInput, OwnerPage, OwnerText } from '@/components/ui/owner-ui';
import { ApiError } from '@/data/api/client';
import { useAuth } from '@/features/auth/AuthContext';
import { normalizePhone, type UpdateMyProfileInput, type User } from '@/models/auth';
import { colors } from '@/shared/theme';

const phonePattern = /^(0\d{9}|\+84\d{9})$/;

export default function EditProfilePage() {
  const { user, isRestoring, updateProfile } = useAuth();

  if (isRestoring) {
    return <View className="flex-1 items-center justify-center bg-background"><ActivityIndicator color={colors.primary} /></View>;
  }

  if (!user) return <Redirect href="/" />;

  return <EditProfileForm user={user} updateProfile={updateProfile} />;
}

function EditProfileForm({
  user,
  updateProfile,
}: {
  user: User;
  updateProfile: (input: UpdateMyProfileInput) => Promise<User>;
}) {
  const router = useRouter();
  const [fullName, setFullName] = useState(user.fullName);
  const [phone, setPhone] = useState(user.phone);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const normalizedPhone = normalizePhone(phone);
  const hasChanges = fullName.trim() !== user.fullName || normalizedPhone !== normalizePhone(user.phone);

  const goBack = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace(user.role === 'owner' ? '/account' : '/(guest)/profile');
  };

  const save = async () => {
    if (saving || !hasChanges) return;

    const nextName = fullName.trim();
    if (!nextName) {
      setError('Vui lòng nhập họ và tên.');
      return;
    }
    if (nextName.length > 100) {
      setError('Họ và tên không được vượt quá 100 ký tự.');
      return;
    }
    if (normalizedPhone !== normalizePhone(user.phone) && !phonePattern.test(normalizedPhone)) {
      setError('Số điện thoại phải có 10 chữ số hoặc bắt đầu bằng +84.');
      return;
    }

    const input: UpdateMyProfileInput = {};
    if (nextName !== user.fullName) input.fullName = nextName;
    if (normalizedPhone !== normalizePhone(user.phone)) input.phone = normalizedPhone;

    setSaving(true);
    setError('');
    try {
      await updateProfile(input);
      goBack();
    } catch (e) {
      setError(
        e instanceof ApiError && e.status === 409
          ? 'Số điện thoại này đã được sử dụng.'
          : e instanceof Error
            ? e.message
            : 'Không thể cập nhật hồ sơ. Vui lòng thử lại.',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <OwnerPage>
      <OwnerHeader title="Thông tin cá nhân" back onBack={goBack} />
      <OwnerCard>
        <OwnerInput
          label="Họ và tên"
          value={fullName}
          onChangeText={setFullName}
          autoCapitalize="words"
          autoCorrect={false}
          maxLength={100}
          returnKeyType="next"
        />
        <OwnerInput
          label="Số điện thoại"
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
          autoCapitalize="none"
          autoCorrect={false}
          maxLength={14}
          returnKeyType="done"
        />
        {error ? <OwnerText className="text-body text-error">{error}</OwnerText> : null}
        <OwnerButton
          title={saving ? 'Đang lưu...' : 'Lưu thay đổi'}
          onPress={() => void save()}
          disabled={saving || !hasChanges}
          className="mt-1"
        />
      </OwnerCard>
    </OwnerPage>
  );
}
