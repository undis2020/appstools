import { router, useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BigButton } from '@/components/BigButton';
import { ScreenHeader } from '@/components/ScreenHeader';
import { BOOKS, chapterUnit } from '@/lib/bible';
import { useStore } from '@/lib/store';

export default function ChaptersScreen() {
  const { book: bookParam } = useLocalSearchParams<{ book: string }>();
  const { position, setPosition } = useStore();
  const info = BOOKS.find((b) => b.book === Number(bookParam)) ?? BOOKS[0];
  const unit = chapterUnit(info.book);

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom', 'left', 'right']}>
      <ScreenHeader title={`${info.name} 몇 ${unit}?`} />
      <ScrollView contentContainerStyle={styles.grid}>
        {info.verseCounts.map((_, i) => {
          const chapter = i + 1;
          const current = info.book === position.book && chapter === position.chapter;
          return (
            <BigButton
              key={chapter}
              label={String(chapter)}
              accessibilityLabel={`${info.name} ${chapter}${unit}`}
              variant={current ? 'primary' : 'outline'}
              onPress={() => {
                setPosition({ book: info.book, chapter });
                router.dismissAll();
              }}
              fontSize={26}
              style={styles.cell}
            />
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, padding: 12, paddingBottom: 32 },
  cell: { width: '23%' },
});
