import type { PropsWithChildren } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors, spacing } from './tokens';

export function Screen({ children }: PropsWithChildren) {
  return (
    <ScrollView contentContainerStyle={styles.screen} style={styles.canvas}>
      {children}
    </ScrollView>
  );
}

export function Heading({ children }: PropsWithChildren) {
  return (
    <Text accessibilityRole="header" style={styles.heading}>
      {children}
    </Text>
  );
}

export function Body({ children }: PropsWithChildren) {
  return <Text style={styles.body}>{children}</Text>;
}

export function Card({ children }: PropsWithChildren) {
  return <View style={styles.card}>{children}</View>;
}

export function Action({
  label,
  onPress,
  secondary = false,
}: {
  label: string;
  onPress: () => void;
  secondary?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.action,
        secondary ? styles.secondary : styles.primary,
        pressed && styles.pressed,
      ]}
    >
      <Text style={secondary ? styles.secondaryText : styles.primaryText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  canvas: { flex: 1, backgroundColor: colors.canvas },
  screen: { flexGrow: 1, gap: spacing.xl, padding: spacing.lg, paddingBottom: 40 },
  heading: { color: colors.forest, fontFamily: 'Georgia', fontSize: 30, lineHeight: 38 },
  body: { color: colors.muted, fontSize: 16, lineHeight: 24 },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 20,
    borderWidth: 1,
    gap: spacing.md,
    padding: spacing.xl,
  },
  action: {
    alignItems: 'center',
    borderRadius: 12,
    justifyContent: 'center',
    minHeight: 48,
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  primary: { backgroundColor: colors.forest },
  secondary: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1 },
  primaryText: { color: colors.surface, fontSize: 16, fontWeight: '700' },
  secondaryText: { color: colors.forest, fontSize: 16, fontWeight: '700' },
  pressed: { opacity: 0.75 },
});
