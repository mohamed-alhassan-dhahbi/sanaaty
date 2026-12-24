import { StyleSheet, View } from 'react-native';
import { AppText, type TextTone } from '@/components/ui/AppText';
import { colors, radius, spacing } from '@/constants/theme';

export type BadgeTone =
  | 'neutral'
  | 'primary'
  | 'violet'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info';

const toneStyles: Record<BadgeTone, { background: string; text: TextTone }> = {
  neutral: { background: colors.surfaceAlt, text: 'muted' },
  primary: { background: colors.primary, text: 'white' },
  violet: { background: colors.violet, text: 'white' },
  success: { background: colors.successSoft, text: 'success' },
  warning: { background: colors.warningSoft, text: 'warning' },
  danger: { background: colors.dangerSoft, text: 'danger' },
  info: { background: colors.infoSoft, text: 'info' },
};

interface BadgeProps {
  label: string;
  tone?: BadgeTone;
}

export function Badge({ label, tone = 'neutral' }: BadgeProps) {
  const palette = toneStyles[tone];
  return (
    <View style={[styles.base, { backgroundColor: palette.background }]}>
      <AppText variant="badge" tone={palette.text}>
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
});
