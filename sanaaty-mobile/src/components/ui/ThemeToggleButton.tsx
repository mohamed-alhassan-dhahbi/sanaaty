import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet } from 'react-native';
import { radius } from '@/constants/theme';
import { useAppTheme } from '@/providers/ThemeProvider';

export function ThemeToggleButton({ onHero = false }: { onHero?: boolean }) {
  const { isDark, colors, toggleTheme } = useAppTheme();

  return (
    <Pressable
      role="button"
      accessibilityRole="button"
      accessibilityLabel={isDark ? 'Passer au thème clair' : 'Passer au thème sombre'}
      onPress={toggleTheme}
      testID="theme-toggle"
      style={({ pressed }) => [
        styles.button,
        onHero
          ? {
              borderColor: 'rgba(255,255,255,0.28)',
              backgroundColor: 'rgba(255,255,255,0.12)',
            }
          : {
              borderColor: colors.border,
              backgroundColor: colors.surface,
            },
        pressed && styles.pressed,
      ]}
    >
      <Ionicons
        name={isDark ? 'sunny-outline' : 'moon-outline'}
        size={18}
        color={onHero ? '#FFFFFF' : colors.primary}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.75,
  },
});
