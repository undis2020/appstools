import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { BigButton } from '@/components/BigButton';
import { colors, MAX_SCALE } from '@/lib/theme';

/** "← 뒤로" 버튼과 큰 제목 */
export function ScreenHeader({ title }: { title: string }) {
  return (
    <View style={styles.bar}>
      <BigButton
        label="← 뒤로"
        accessibilityLabel="뒤로 가기"
        variant="outline"
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
        fontSize={22}
        style={styles.back}
      />
      <Text style={styles.title} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={MAX_SCALE}>
        {title}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  back: { width: 110 },
  title: { flex: 1, fontSize: 28, fontWeight: '800', color: colors.text },
});
