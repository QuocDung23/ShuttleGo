import { useRouter } from 'expo-router';

import { AccountMenu } from '@/components/account/AccountMenu';
import { AccountProfile } from '@/components/account/AccountProfile';
import { OwnerButton, OwnerPage, OwnerPageTitle, ownerIcons } from '@/components/ui/owner-ui';
import { useAccountViewModel } from '@/features/account/hooks/useAccountViewModel';

export default function AccountPage() {
  const router = useRouter();
  const { profile, menu, logout } = useAccountViewModel();

  return (
    <OwnerPage spacious>
      <OwnerPageTitle title="Tài khoản" />
      <AccountProfile {...profile} />
      <AccountMenu items={menu} onNavigate={(path) => router.push(path)} />
      <OwnerButton title="Đăng xuất" outline icon={ownerIcons.logout} onPress={logout} />
    </OwnerPage>
  );
}
