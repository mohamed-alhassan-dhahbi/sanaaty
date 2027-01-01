import { StyleSheet, Text, type TextProps, type TextStyle } from 'react-native';
import { colors, fonts } from '@/constants/theme';
import { useAppTheme } from '@/providers/ThemeProvider';

export type TextVariant =
  | 'hero'
  | 'h1'
  | 'h2'
  | 'h3'
  | 'body'
  | 'small'
  | 'caption'
  | 'label'
  | 'button'
  | 'badge';

export type TextTone =
  | 'default'
  | 'muted'
  | 'primary'
  | 'violet'
  | 'danger'
  | 'success'
  | 'warning'
  | 'info'
  | 'white';

const variantStyles: Record<TextVariant, TextStyle> = {
  hero: {
    fontFamily: fonts.bold,
    fontSize: 30,
    lineHeight: 36,
    color: colors.white,
  },
  h1: {
    fontFamily: fonts.bold,
    fontSize: 24,
    lineHeight: 30,
    color: colors.primary,
  },
  h2: {
    fontFamily: fonts.semiBold,
    fontSize: 20,
    lineHeight: 27,
    color: colors.primary,
  },
  h3: {
    fontFamily: fonts.semiBold,
    fontSize: 17,
    lineHeight: 24,
    color: colors.text,
  },
  body: {
    fontFamily: fonts.regular,
    fontSize: 15,
    lineHeight: 22,
    color: colors.text,
  },
  small: {
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: colors.text,
  },
  caption: {
    fontFamily: fonts.regular,
    fontSize: 12,
    lineHeight: 17,
    color: colors.textMuted,
  },
  label: {
    fontFamily: fonts.medium,
    fontSize: 13,
    lineHeight: 18,
    color: colors.textMuted,
  },
  button: {
    fontFamily: fonts.semiBold,
    fontSize: 15,
    lineHeight: 20,
    color: colors.white,
  },
  badge: {
    fontFamily: fonts.semiBold,
    fontSize: 12,
    lineHeight: 16,
    color: colors.text,
  },
};

const toneStyles: Record<TextTone, TextStyle> = {
  default: { color: colors.text },
  muted: { color: colors.textMuted },
  primary: { color: colors.primary },
  violet: { color: colors.violet },
  danger: { color: colors.danger },
  success: { color: colors.success },
  warning: { color: colors.warning },
  info: { color: colors.info },
  white: { color: colors.white },
};

export interface AppTextProps extends TextProps {
  variant?: TextVariant;
  tone?: TextTone;
}

export function AppText({ variant = 'body', tone, style, ...rest }: AppTextProps) {
  const { colors: themeColors } = useAppTheme();
  const dynamicVariantColor: TextStyle | null =
    variant === 'h1' || variant === 'h2'
      ? { color: themeColors.primary }
      : variant === 'h3' || variant === 'body' || variant === 'small' || variant === 'badge'
        ? { color: themeColors.text }
        : variant === 'caption' || variant === 'label'
          ? { color: themeColors.textMuted }
          : null;

  const dynamicToneColor: TextStyle | null = tone
    ? {
        color:
          tone === 'default'
            ? themeColors.text
            : tone === 'muted'
              ? themeColors.textMuted
              : tone === 'primary'
                ? themeColors.primary
                : tone === 'violet'
                  ? themeColors.violet
                  : tone === 'danger'
                    ? themeColors.danger
                    : tone === 'success'
                      ? themeColors.success
                      : tone === 'warning'
                        ? themeColors.warning
                        : tone === 'info'
                          ? themeColors.info
                          : themeColors.white,
      }
    : null;

  return (
    <Text
      {...rest}
      style={[
        styles.base,
        variantStyles[variant],
        dynamicVariantColor,
        tone ? toneStyles[tone] : null,
        dynamicToneColor,
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  base: {
    fontFamily: fonts.regular,
  },
});
