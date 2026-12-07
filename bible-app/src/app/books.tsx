import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BigButton } from '@/components/BigButton';
import { ScreenHeader } from '@/components/ScreenHeader';
import { NEW_TESTAMENT, OLD_TESTAMENT, type BookInfo } from '@/lib/bible';
import { useStore } from '@/lib/store';

export default function BooksScreen() {
  const { position, setPosition } = useStore();
  const [newTestament, setNewTestament] = useState(position.book >= 40);
  const list = newTestament ? NEW_TESTAMENT : OLD_TESTAMENT;

  const choose = (b: BookInfo) => {
    if (b.verseCounts.length === 1) {
      // 한 장짜리 책(오바댜, 빌레몬서 등)은 바로 읽기로
      setPosition({ book: b.book, chapter: 1 });
      router.dismissAll();
    } else {
      router.push({ pathname: '/chapters/[book]', params: { book: String(b.book) } });
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom', 'left', 'right']}>
      <ScreenHeader title="어느 책을 볼까요?" />
      <View style={styles.tabs}>
        <BigButton label="구약" variant={newTestament ? 'outline' : 'primary'} onPress={() => setNewTestament(false)} style={styles.tab} />
        <BigButton label="신약" variant={newTestament ? 'primary' : 'outline'} onPress={() => setNewTestament(true)} style={styles.tab} />
      </View>
      <ScrollView contentContainerStyle={styles.grid}>
        {list.map((b) => (
          <BigButton
            key={b.book}
            label={b.name}
            variant={b.book === position.book ? 'primary' : 'outline'}
            onPress={() => choose(b)}
            fontSize={22}
            style={styles.cell}
          />
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  tabs: { flexDirection: 'row', gap: 8, padding: 12 },
  tab: { flex: 1 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, paddingHorizontal: 12, paddingBottom: 32 },
  cell: { width: '48.5%', paddingHorizontal: 4 },
});
