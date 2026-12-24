import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { AppText, type TextTone } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { colors, fonts, radius, spacing } from '@/constants/theme';

export function LoadingState({ message = 'Chargement…' }: { message?: string }) {
  return (
    <View style={styles.loading} accessibilityRole="progressbar" accessibilityLabel={message}>
      <ActivityIndicator size="small" color={colors.primary} />
      <AppText variant="small" tone="muted">
        {message}
      </AppText>
    </View>
  );
}

export function ErrorNotice({
  message,
  onRetry,
  retryLabel = 'Réessayer',
}: {
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
}) {
  return (
    <View style={styles.error} accessibilityRole="alert">
      <AppText variant="small" tone="danger">
        {message}
      </AppText>
      {onRetry ? (
        <Button label={retryLabel} variant="outline" onPress={onRetry} />
      ) : null}
    </View>
  );
}

type NoticeKind = 'info' | 'success' | 'warning' | 'error';

const noticePalette: Record<NoticeKind, { background: string; border: string; tone: TextTone }> = {
  info: { background: colors.infoSoft, border: colors.cyan, tone: 'info' },
  success: { background: colors.successSoft, border: colors.success, tone: 'success' },
  warning: { background: colors.warningSoft, border: colors.warning, tone: 'warning' },
  error: { background: colors.dangerSoft, border: colors.danger, tone: 'danger' },
};

export function NoticeBox({
  kind = 'info',
  message,
  children,
}: {
  kind?: NoticeKind;
  message: string;
  children?: React.ReactNode;
}) {
  const palette = noticePalette[kind];
  return (
    <View
      accessibilityRole={kind === 'error' ? 'alert' : undefined}
      style={[
        styles.notice,
        { backgroundColor: palette.background, borderColor: palette.border },
      ]}
    >
      <AppText variant="small" tone={palette.tone}>
        {message}
      </AppText>
      {children}
    </View>
  );
}

export function EmptyState({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children?: React.ReactNode;
}) {
  return (
    <View style={styles.empty}>
      <AppText variant="h3" style={styles.centerText}>
        {title}
      </AppText>
      {description ? (
        <AppText variant="small" tone="muted" style={styles.centerText}>
          {description}
        </AppText>
      ) : null}
      {children ? <View style={styles.emptyActions}>{children}</View> : null}
    </View>
  );
}

export function Chip({
  label,
  selected = false,
  onPress,
  disabled = false,
  testID,
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  disabled?: boolean;
  testID?: string;
}) {
  return (
    <Pressable
      role="button"
      accessibilityRole="button"
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      testID={testID}
      style={({ pressed }) => [
        styles.chip,
        selected && styles.chipSelected,
        pressed && !disabled && styles.chipPressed,
        disabled && styles.chipDisabled,
      ]}
    >
      <AppText
        variant="label"
        tone={selected ? 'white' : 'default'}
        style={styles.chipText}
      >
        {label}
      </AppText>
    </Pressable>
  );
}

export function PaginationControls({
  page,
  totalPages,
  hasNext,
  loading = false,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  hasNext: boolean;
  loading?: boolean;
  onPageChange: (page: number) => void;
}) {
  if (page <= 0 && !hasNext) {
    return null;
  }
  const displayTotal = Math.max(totalPages, page + 1);
  return (
    <View style={styles.pagination}>
      <Button
        label="Précédent"
        variant="outline"
        disabled={page <= 0 || loading}
        onPress={() => onPageChange(page - 1)}
        style={styles.pageButton}
      />
      <AppText variant="small" tone="muted">
        Page {page + 1} / {displayTotal}
      </AppText>
      <Button
        label="Suivant"
        variant="outline"
        disabled={!hasNext || loading}
        onPress={() => onPageChange(page + 1)}
        style={styles.pageButton}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  loading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.xl,
  },
  error: {
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.danger,
    backgroundColor: colors.dangerSoft,
    borderRadius: radius.md,
    padding: spacing.lg,
  },
  notice: {
    gap: spacing.sm,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.lg,
  },
  empty: {
    alignItems: 'stretch',
    gap: spacing.sm,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    padding: spacing.xl,
  },
  centerText: {
    textAlign: 'center',
  },
  emptyActions: {
    marginTop: spacing.sm,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  chip: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  chipSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipPressed: {
    opacity: 0.8,
  },
  chipDisabled: {
    opacity: 0.5,
  },
  chipText: {
    fontFamily: fonts.medium,
  },
  pagination: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    marginTop: spacing.xs,
  },
  pageButton: {
    minWidth: 112,
  },
});
