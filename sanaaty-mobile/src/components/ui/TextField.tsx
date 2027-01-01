import { Ionicons } from '@expo/vector-icons';
import { useState, type ComponentRef, type RefObject } from 'react';
import {
  Pressable,
  StyleSheet,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { colors, fonts, radius, spacing } from '@/constants/theme';

export type TextFieldRef = ComponentRef<typeof TextInput>;

interface TextFieldProps extends Omit<TextInputProps, 'style' | 'onChangeText'> {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  error?: string | null;
  helperText?: string | null;
  inputRef?: RefObject<TextFieldRef | null>;
  containerStyle?: StyleProp<ViewStyle>;
}

export function TextField({
  label,
  value,
  onChangeText,
  error,
  helperText,
  inputRef,
  containerStyle,
  multiline,
  editable = true,
  secureTextEntry,
  onFocus,
  onBlur,
  ...rest
}: TextFieldProps) {
  const [focused, setFocused] = useState(false);
  const [passwordVisible, setPasswordVisible] = useState(false);
  const isPassword = Boolean(secureTextEntry);

  return (
    <View style={[styles.container, containerStyle]}>
      <AppText variant="label" tone="default">
        {label}
      </AppText>
      <View style={styles.inputWrapper}>
        <TextInput
          {...rest}
          ref={inputRef}
          value={value}
          onChangeText={onChangeText}
          multiline={multiline}
          editable={editable}
          secureTextEntry={isPassword ? !passwordVisible : false}
          placeholderTextColor={colors.textMuted}
          accessibilityLabel={rest.accessibilityLabel ?? label}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          style={[
            styles.input,
            isPassword && styles.passwordInput,
            multiline && styles.multiline,
            focused && styles.focused,
            error ? styles.errorBorder : null,
            !editable && styles.disabled,
          ]}
        />
        {isPassword ? (
          <Pressable
            onPress={() => setPasswordVisible((current) => !current)}
            accessibilityRole="button"
            accessibilityLabel={
              passwordVisible
                ? 'Masquer le mot de passe'
                : 'Afficher le mot de passe'
            }
            hitSlop={8}
            style={styles.eyeButton}
          >
            <Ionicons
              name={passwordVisible ? 'eye-off-outline' : 'eye-outline'}
              size={20}
              color={colors.textMuted}
            />
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <AppText variant="caption" tone="danger" accessibilityLiveRegion="polite">
          {error}
        </AppText>
      ) : helperText ? (
        <AppText variant="caption">{helperText}</AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.xs + 2,
  },
  inputWrapper: {
    position: 'relative',
    justifyContent: 'center',
  },
  input: {
    minHeight: 46,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    fontFamily: fonts.regular,
    fontSize: 15,
    lineHeight: 21,
    color: colors.text,
  },
  passwordInput: {
    paddingRight: 44,
  },
  eyeButton: {
    position: 'absolute',
    right: spacing.sm,
    height: 36,
    width: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  multiline: {
    minHeight: 96,
    textAlignVertical: 'top',
  },
  focused: {
    borderColor: colors.primary,
  },
  errorBorder: {
    borderColor: colors.danger,
  },
  disabled: {
    backgroundColor: colors.surfaceAlt,
    color: colors.textMuted,
    opacity: 0.8,
  },
});
