import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { colors, radius } from '@/constants/theme';

export type ButtonVariant = 'primary' | 'outline' | 'ghost' | 'danger' | 'subtle' | 'onPrimary';

interface ButtonProps {
  label: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  loading?: boolean;
  icon?: ComponentProps<typeof Ionicons>['name'];
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
  accessibilityLabel?: string;
}

const palette: Record<
  ButtonVariant,
  { background: string; border: string; text: string; spinner: string }
> = {
  primary: {
    background: colors.primary,
    border: colors.primary,
    text: colors.white,
    spinner: colors.white,
  },
  outline: {
    background: colors.surface,
    border: colors.primary,
    text: colors.primary,
    spinner: colors.primary,
  },
  ghost: {
    background: 'transparent',
    border: 'transparent',
    text: colors.primary,
    spinner: colors.primary,
  },
  danger: {
    background: colors.danger,
    border: colors.danger,
    text: colors.white,
    spinner: colors.white,
  },
  subtle: {
    background: colors.surfaceAlt,
    border: colors.surfaceAlt,
    text: colors.primary,
    spinner: colors.primary,
  },
  onPrimary: {
    background: colors.white,
    border: colors.white,
    text: colors.primary,
    spinner: colors.primary,
  },
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  loading = false,
  icon,
  fullWidth = false,
  style,
  testID,
  accessibilityLabel,
}: ButtonProps) {
  const isDisabled = disabled || loading;
  const tone = palette[variant];

  return (
    <Pressable
      role="button"
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      onPress={onPress}
      testID={testID}
      style={({ pressed }) => [
        styles.base,
        {
          backgroundColor: tone.background,
          borderColor: tone.border,
        },
        fullWidth && styles.fullWidth,
        pressed && !isDisabled && styles.pressed,
        isDisabled && styles.disabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={tone.spinner} />
      ) : icon ? (
        <Ionicons name={icon} size={18} color={tone.text} />
      ) : null}
      <AppText variant="button" style={{ color: tone.text }}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 44,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: radius.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  fullWidth: {
    alignSelf: 'stretch',
  },
  pressed: {
    opacity: 0.82,
  },
  disabled: {
    opacity: 0.55,
  },
});
