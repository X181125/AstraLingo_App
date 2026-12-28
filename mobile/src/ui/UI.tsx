import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  type TextInputProps,
  View,
} from 'react-native';
import { Text, TextInput } from './typography';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors as c, heading, useAppColors } from './theme';

export function Brand() {
  const c = useAppColors();
  return (
    <View style={{ flexDirection: 'row', gap: 9, alignItems: 'center' }}>
      <View
        style={{
          width: 37,
          height: 37,
          borderRadius: 12,
          backgroundColor: '#1252B6',
          alignItems: 'center',
          justifyContent: 'center',
          transform: [{ rotate: '-7deg' }],
        }}
      >
        <Ionicons name="sparkles" size={22} color="white" />
      </View>
      <Text style={{ fontFamily: heading, fontSize: 27, color: c.ink, letterSpacing: -0.6 }}>
        astra<Text style={{ color: c.purpleDark }}>lingo</Text>
        <Text style={{ color: '#E6AE5E' }}>.</Text>
      </Text>
    </View>
  );
}
export function Button({
  label,
  onPress,
  loading,
  secondary,
  disabled,
  icon,
}: {
  label: string;
  onPress: () => void;
  loading?: boolean;
  secondary?: boolean;
  disabled?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
}) {
  const theme = useAppColors();
  const labelColor = secondary ? theme.purpleDark : '#fff';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      aria-busy={!!loading}
      accessibilityState={{ busy: !!loading, disabled: !!(loading || disabled) }}
      disabled={loading || disabled}
      onPress={onPress}
      style={({ pressed }) => [
        s.button,
        secondary && { ...s.secondary, backgroundColor: theme.lavender, borderColor: theme.border },
        (loading || disabled) && { opacity: 0.55 },
        pressed && { opacity: 0.85, transform: [{ scale: 0.99 }] },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={labelColor} />
      ) : (
        <>
          <Text style={[s.buttonLabel, { color: labelColor }]}>{label}</Text>
          {icon && <Ionicons name={icon} size={18} color={labelColor} />}
        </>
      )}
    </Pressable>
  );
}
export function Field({
  label,
  icon,
  password,
  ...props
}: TextInputProps & {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  password?: boolean;
}) {
  const [visible, setVisible] = useState(false),
    [focused, setFocused] = useState(false);
  return (
    <View style={{ gap: 8 }}>
      <Text style={s.label}>{label}</Text>
      <View
        style={[
          s.inputWrap,
          focused && { borderColor: c.purple, backgroundColor: '#FDFCFF' },
        ]}
      >
        <Ionicons name={icon} size={19} color={focused ? c.purple : '#A29AAF'} />
        <TextInput
          {...props}
          accessibilityLabel={label}
          placeholderTextColor={c.muted}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          secureTextEntry={password && !visible}
          style={s.input}
        />
        {password && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
            onPress={() => setVisible(!visible)}
            hitSlop={12}
          >
            <Ionicons name={visible ? 'eye-off-outline' : 'eye-outline'} size={20} color={c.muted} />
          </Pressable>
        )}
      </View>
    </View>
  );
}
export function Notice({ message, success = false }: { message: string; success?: boolean }) {
  if (!message) return null;
  return (
    <View accessibilityRole={success ? undefined : 'alert'} accessibilityLiveRegion="polite" style={[s.notice, success && { backgroundColor: '#EDF5EE' }]}>
      <Ionicons
        name={success ? 'checkmark-circle-outline' : 'alert-circle-outline'}
        size={20}
        color={success ? c.green : c.error}
      />
      <Text style={[s.noticeText, success && { color: c.green }]}>{message}</Text>
    </View>
  );
}
function AuthForm({ children, submit }: React.PropsWithChildren<{ submit?: () => void }>) {
  if (Platform.OS !== 'web' || !submit) return <>{children}</>;
  return (
    <form noValidate onSubmit={event => { event.preventDefault(); submit(); }}>
      {children}
      {/* React Native Web renders Pressable as type="button". Enable implicit Enter submission. */}
      <button type="submit" hidden />
    </form>
  );
}

export function AuthShell({
  children,
  title,
  subtitle,
  back,
  kind,
  submit,
}: React.PropsWithChildren<{ title: string; subtitle?: string; kind?: string; back?: () => void; submit?: () => void }>) {
  const page = !back ? 'Đăng nhập' : kind === 'reset' ? 'Khôi phục tài khoản' : 'Đăng ký';
  return (
    <SafeAreaView style={s.authScreen}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={s.authBar}>
          {back && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Quay lại đăng nhập"
              onPress={back}
              style={s.authBack}
            >
              <Ionicons name="arrow-back" size={22} color="white" />
            </Pressable>
          )}
          <Text accessibilityRole={title ? undefined : 'header'} style={s.authLabel}>
            {page}
          </Text>
        </View>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          style={s.authBody}
          contentContainerStyle={s.authScroll}
        >
          <View style={s.authForm}>
            <View style={s.authBrand}><Brand /></View>
            {!!title && <Text accessibilityRole="header" style={[s.authTitle, !subtitle && { marginBottom: 20 }]}>{title}</Text>}
            {!!subtitle && <Text style={s.subtitle}>{subtitle}</Text>}
            <AuthForm submit={submit}>{children}</AuthForm>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
export const s = StyleSheet.create({
  authScreen: { flex: 1, backgroundColor: '#183664' },
  authBar: { minHeight: 60, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 56 },
  authBack: { position: 'absolute', left: 16, padding: 10 },
  authLabel: { color: 'white', fontFamily: heading, fontSize: 18, textAlign: 'center' },
  authBody: { backgroundColor: c.paper, borderTopLeftRadius: 26, borderTopRightRadius: 26 },
  authScroll: { alignItems: 'center', paddingHorizontal: 18, paddingVertical: 22 },
  authForm: { width: '100%', maxWidth: 480, backgroundColor: c.white, borderColor: c.border, borderWidth: 1, borderRadius: 22, padding: 20 },
  authBrand: { alignItems: 'flex-start', marginBottom: 18 },
  authTitle: { color: c.ink, fontFamily: heading, fontSize: 28 },
  subtitle: { color: c.muted, marginTop: 6, marginBottom: 19, fontSize: 15, lineHeight: 22 },
  label: { fontSize: 14, fontWeight: '600', color: c.ink },
  inputWrap: {
    minHeight: 54,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 12,
    backgroundColor: c.paper,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
    gap: 10,
  },
  input: { flex: 1, minWidth: 0, minHeight: 53, fontSize: 16, color: c.ink },
  button: {
    backgroundColor: c.purple,
    borderRadius: 15,
    minHeight: 54,
    padding: 14,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 12,
  },
  buttonLabel: { fontWeight: '700', fontSize: 15, flexShrink: 1, textAlign: 'center' },
  secondary: { backgroundColor: c.lavender, borderColor: '#E3DBF7', borderWidth: 1 },
  notice: {
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#FEEDF0',
    flexDirection: 'row',
    gap: 9,
    alignItems: 'flex-start',
  },
  noticeText: { color: c.error, fontSize: 13, lineHeight: 20, flex: 1 },
  link: { color: c.purpleDark, fontWeight: '600', fontSize: 14 },
  centerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 5,
    alignItems: 'center',
    marginTop: 24,
    flexWrap: 'wrap',
  },
});
