import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { Button } from '@/ui/UI';
import { LearningScreen } from '@/ui/LearningScreen';
import { useAction } from '@/core/useAction';
import { ActionNotice, Choices, Copy, Input, Section } from '@/ui/Learning';
import { api } from '@/core/api';
import { useAuth } from '@/core/auth';
import { languageName, languages, levels } from '@/models/learning';
import type { User } from '@/models/types';

const appearances = ['light', 'dark', 'system'] as const;
const appearanceLabel = { light: 'Sáng', dark: 'Tối', system: 'Theo thiết bị' };

export default function Settings() {
  const { section } = useLocalSearchParams<{ section?: string }>();
  const { user } = useAuth();
  if (!user) return <LearningScreen title="Edit Profile" back />;
  return <SettingsForm key={`${user.id}:${section}`} section={section} user={user} />;
}

function SettingsForm({ section, user }: { section?: string; user: User }) {
  const auth = useAuth();
  const update = useAction();
  const remove = useAction();
  const [editedName, setName] = useState<string>();
  const [editedLanguage, setNativeLang] = useState<string>();
  const [chosenLevel, setChosenLevel] = useState<string>();
  const [editedTheme, setAppearance] = useState<(typeof appearances)[number]>();
  const [editedMinutes, setMinutes] = useState<number>();
  const name = editedName ?? user.name;
  const nativeLang = editedLanguage ?? user.nativeLang;
  const appearance = editedTheme ?? user.preferences?.appearance ?? 'light';
  const minutes = editedMinutes ?? user.preferences?.dailyMinutes ?? 10;
  const editName = section !== 'theme' && section !== 'language';
  const [showDelete, setShowDelete] = useState(section === 'delete');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  return (
    <LearningScreen
      title={
        {
          theme: 'Change theme',
          language: 'Learning language',
          delete: 'Delete account',
          support: 'Support center',
          info: 'Personal Information',
        }[section ?? ''] ?? 'Edit Profile'
      }
      back
    >
      {section !== 'delete' && section !== 'support' && (
        <Section title="Thông tin cá nhân">
          {editName && (
            <>
              <Input label="Tên hiển thị" value={name} editable={!update.busy} onChangeText={setName} maxLength={60} />
              <Copy>{auth.user?.email}</Copy>
            </>
          )}
          {section !== 'theme' && (
            <>
              <Copy>Ngôn ngữ mẹ đẻ</Copy>
              <Choices
                disabled={update.busy}
                values={languages}
                value={nativeLang}
                label={(item) => languageName[item]}
                onChange={setNativeLang}
              />
              <Copy>Trình độ tiếng Anh</Copy>
              <Choices disabled={update.busy} values={levels} value={chosenLevel ?? auth.user?.level ?? 'A1'} onChange={setChosenLevel} />
              <Copy>Thời gian học mỗi ngày</Copy>
              <Choices
                disabled={update.busy}
                values={[5, 10, 15, 20, 30]}
                value={minutes}
                label={(item) => `${item} phút`}
                onChange={setMinutes}
              />
            </>
          )}
          {section !== 'language' && (
            <>
              <Copy>Giao diện</Copy>
              <Choices
                disabled={update.busy}
                values={appearances}
                value={appearance}
                label={(item) => appearanceLabel[item]}
                onChange={setAppearance}
              />
            </>
          )}
          <ActionNotice action={update} />
          <Button
            label="Lưu hồ sơ"
            loading={update.busy}
            disabled={(editName && name.trim().length < 2) || remove.busy}
            onPress={() =>
              void update.run(async () => {
                const saved = await api<User>('/account/profile', {
                  token: auth.token,
                  method: 'PATCH',
                  body: {
                    ...(editName && { name: name.trim() }),
                    ...(section !== 'theme' && { nativeLang, dailyMinutes: minutes }),
                    ...(chosenLevel && chosenLevel !== user.level && { level: chosenLevel, confirmLevel: true }),
                    ...(section !== 'language' && { appearance }),
                  },
                });
                auth.updateUser(saved);
                setName(undefined);
                setNativeLang(undefined);
                setMinutes(undefined);
                setAppearance(undefined);
                setChosenLevel(undefined);
                update.setSuccess('Đã lưu hồ sơ.');
              })
            }
          />
          <Button label="Thiết lập lại mục tiêu học" secondary disabled={update.busy || remove.busy} onPress={() => router.push('/onboarding')} />
        </Section>
      )}
      {(!section || section === 'support') && (
        <Section title="Hỗ trợ">
          <Copy>Mã đặt lại mật khẩu gửi về email tài khoản khi dịch vụ gửi thư đã được cấu hình.</Copy>
          <Copy>
            Bạn xem bài đã nộp bằng mục Lịch sử trong từng bài luyện. Các thẻ đến hạn xuất hiện trong danh
            sách ôn tập của bộ thẻ.
          </Copy>
        </Section>
      )}
      {(!section || section === 'delete') && (
        <Section title="Xóa tài khoản">
          {!showDelete ? (
            <Button label="Mở xác nhận xóa tài khoản" secondary onPress={() => setShowDelete(true)} />
          ) : (
            <>
              <Copy>Thao tác xóa vĩnh viễn tài khoản, bài đã lưu, bài nộp, bộ thẻ và tiến độ.</Copy>
              <Input
                label="Mật khẩu"
                secureTextEntry
                value={password}
                editable={!remove.busy}
                onChangeText={setPassword}
                autoComplete="current-password"
              />
              <Input label="Nhập XÓA để xác nhận" value={confirmation} editable={!remove.busy} onChangeText={setConfirmation} />
              <ActionNotice action={remove} />
              <Button
                label="Xóa tài khoản và dữ liệu"
                loading={remove.busy}
                disabled={!password || confirmation !== 'XÓA' || update.busy}
                onPress={() =>
                  void remove.run(async () => {
                    await api('/account/profile', {
                      token: auth.token,
                      method: 'DELETE',
                      body: { password, confirmation },
                      timeoutMs: 60_000,
                    });
                    await auth.logout();
                  })
                }
              />
              <Button
                label="Hủy"
                secondary
                disabled={remove.busy}
                onPress={() => {
                  if (section === 'delete') {
                    if (router.canDismiss()) router.back();
                    else router.replace('/profile');
                    return;
                  }
                  setShowDelete(false);
                  setPassword('');
                  setConfirmation('');
                }}
              />
            </>
          )}
        </Section>
      )}
    </LearningScreen>
  );
}
