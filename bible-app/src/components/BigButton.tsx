import { Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';

import { colors, MAX_SCALE } from '@/lib/theme';

type Props = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'outline';
  disabled?: boolean;
  fontSize?: number;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
};

/** 손가락으로 누르기 쉬운 큰 버튼 (최소 높이 64) */
export function BigButton({ label, onPress, variant = 'primary', disabled, fontSize = 24, style, accessibilityLabel }: Props) {
  const primary = variant === 'primary';
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled }}
      hitSlop={6}
      style={({ pressed }) => [
        styles.base,
        primary ? styles.primary : styles.outline,
        pressed && (primary ? styles.primaryPressed : styles.outlinePressed),
        disabled && styles.disabled,
        style,
      ]}
    >
      <Text
        maxFontSizeMultiplier={MAX_SCALE}
        numberOfLines={1}
        adjustsFontSizeToFit
        style={[styles.label, { fontSize }, primary ? styles.primaryLabel : styles.outlineLabel]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 64,
    borderRadius: 16,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primary: { backgroundColor: colors.primary },
  primaryPressed: { backgroundColor: colors.primaryPressed },
  outline: { backgroundColor: colors.surface, borderWidth: 2, borderColor: colors.primary },
  outlinePressed: { backgroundColor: '#E8EEF7' },
  disabled: { opacity: 0.35 },
  label: { fontWeight: '700' },
  primaryLabel: { color: colors.onPrimary },
  outlineLabel: { color: colors.primary },
});
