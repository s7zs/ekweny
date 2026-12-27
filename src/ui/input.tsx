import { useState, type ReactNode } from 'react';
import { Platform, TextInput, View, type KeyboardTypeOptions, type TextInputProps } from 'react-native';
import { useI18n } from '@/i18n';
import { IconButton, Row, T, useFont } from './core';
import { Icon, type IconName } from './icon';
import { C, R } from './theme';

export function Field({ label, error, hint, required, children }: { label?: string; error?: string; hint?: string; required?: boolean; children: ReactNode }) {
  return <View style={{ gap: 6 }}>{!!label && <T v="s" w={600} style={{ fontSize: 13 }}>{label}{required && <T v="s" color={C.primary}> *</T>}</T>}{children}{error ? <Row gap={5}><Icon name="circle-alert" size={13} color={C.bad} /><T v="c" color={C.bad} accessibilityLiveRegion="polite" style={{ flexShrink: 1 }}>{error}</T></Row> : hint ? <T v="c">{hint}</T> : null}</View>;
}
export const boxStyle = (o: { focus?: boolean; error?: boolean; disabled?: boolean }) => ({
  flexDirection: 'row' as const, alignItems: 'center' as const, gap: 8, minHeight: 48, borderRadius: R.input, borderWidth: o.focus ? 1.5 : 1, paddingHorizontal: 14,
  borderColor: o.error ? C.bad : o.focus ? C.primary : '#D5E1EA', backgroundColor: o.disabled ? C.bg : C.card, opacity: o.disabled ? 0.6 : 1,
});
export interface InputProps {
  label?: string; value: string; onChange: (s: string) => void; error?: string; hint?: string; placeholder?: string; icon?: IconName; end?: ReactNode; required?: boolean; multiline?: boolean;
  keyboard?: KeyboardTypeOptions; secure?: boolean; ltr?: boolean; disabled?: boolean; max?: number; autoComplete?: TextInputProps['autoComplete']; onSubmit?: () => void; suffix?: string; textRtl?: boolean; autoFocus?: boolean;
}
export function Input({ label, value, onChange, error, hint, placeholder, icon, end, required, multiline, keyboard, secure, ltr, disabled, max, autoComplete, onSubmit, suffix, textRtl, autoFocus }: InputProps) {
  const [focus, setFocus] = useState(false); const font = useFont(400);
  // Emails, phones and codes always read left to right; `textRtl` marks Arabic-content fields.
  const dir = ltr ? ({ writingDirection: 'ltr', textAlign: font.textAlign } as const) : textRtl === undefined ? {} : ({ writingDirection: textRtl ? 'rtl' : 'ltr', textAlign: textRtl ? 'right' : 'left' } as const);
  return (
    <Field label={label} error={error} hint={hint} required={required}>
      <View style={[boxStyle({ focus, error: !!error, disabled }), multiline && { alignItems: 'flex-start', paddingVertical: 10 }]}>
        {icon && <Icon name={icon} size={18} color={focus ? C.primary : C.sub} />}
        <TextInput accessibilityLabel={label ?? placeholder} aria-invalid={!!error} value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor={C.faint} onFocus={() => setFocus(true)} onBlur={() => setFocus(false)} multiline={multiline} keyboardType={keyboard} secureTextEntry={secure}
          autoCapitalize={ltr ? 'none' : undefined} autoCorrect={ltr ? false : undefined} editable={!disabled} maxLength={max} autoComplete={autoComplete} onSubmitEditing={onSubmit} autoFocus={autoFocus}
          style={[font, { flex: 1, minWidth: 0, fontSize: 15, color: C.text, paddingVertical: multiline ? 0 : 10, minHeight: multiline ? 72 : undefined, textAlignVertical: multiline ? 'top' : 'center' }, dir, Platform.OS === 'web' && ({ outlineStyle: 'none' } as object)]} />
        {suffix && <T v="s" color={C.sub}>{suffix}</T>}{end}
      </View>
    </Field>
  );
}
export function Password(p: Omit<InputProps, 'secure' | 'end'>) {
  const [show, setShow] = useState(false); const { t } = useI18n();
  return <Input icon="lock" {...p} ltr secure={!show} end={<IconButton size={34} icon={show ? 'eye-off' : 'eye'} color={C.sub} label={t(show ? 'a11y.hide_password' : 'a11y.show_password')} onPress={() => setShow(!show)} />} />;
}
export function Search({ value, onChange, placeholder, onSubmit, autoFocus }: { value: string; onChange: (s: string) => void; placeholder: string; onSubmit?: () => void; autoFocus?: boolean }) {
  const { t } = useI18n();
  return <Input icon="search" value={value} onChange={onChange} placeholder={placeholder} onSubmit={onSubmit} autoFocus={autoFocus} end={value ? <IconButton size={30} icon="x" color={C.sub} label={t('clear')} onPress={() => onChange('')} /> : undefined} />;
}
export const Phone = (p: Omit<InputProps, 'keyboard' | 'ltr' | 'icon'>) => <Input placeholder="010 1234 5678" autoComplete="tel" {...p} keyboard="phone-pad" ltr icon="phone" />;
export const NumberInput = (p: Omit<InputProps, 'keyboard' | 'ltr'>) => <Input {...p} keyboard="decimal-pad" ltr />;
