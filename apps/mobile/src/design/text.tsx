import type { PropsWithChildren } from 'react';
import { Text, type StyleProp, type TextStyle } from 'react-native';
import { useGuest } from '../state/guest-context';
import { colors, fonts } from './tokens';

/** Rounded display text for titles, labels and numbers. Never for Arabic passages. */
export function Title({
  children,
  size = 24,
  color = colors.ink,
  center = false,
  header = false,
  style,
}: PropsWithChildren<{
  size?: number;
  color?: string;
  center?: boolean;
  header?: boolean;
  style?: StyleProp<TextStyle>;
}>) {
  const { textMultiplier } = useGuest();
  const fontSize = Math.round(size * textMultiplier);
  return (
    <Text
      accessibilityRole={header ? 'header' : undefined}
      maxFontSizeMultiplier={1.4}
      style={[
        {
          fontFamily: fonts.display,
          fontSize,
          lineHeight: Math.round(fontSize * 1.28),
          color,
          textAlign: center ? 'center' : 'left',
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}
