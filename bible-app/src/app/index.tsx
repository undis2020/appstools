import AsyncStorage from '@react-native-async-storage/async-storage';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { router } from 'expo-router';
import * as Speech from 'expo-speech';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewInstance,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BigButton } from '@/components/BigButton';
import { getVerses, nextChapter, positionLabel, prevChapter, SOURCE_NOTICE, type Position } from '@/lib/bible';
import { useStore } from '@/lib/store';
import { colors, FONT_MAX, FONT_MIN, FONT_STEP, MAX_SCALE } from '@/lib/theme';

const SCROLL_KEY = 'bible-app/scroll/v1';
const KEEP_AWAKE_TAG = 'reading';
/** 손대지 않고 이 시간이 지나면 화면이 다시 꺼질 수 있게 한다 (배터리 보호) */
const KEEP_AWAKE_MS = 10 * 60 * 1000;
const SPEECH_RATE = 0.9;

export default function ReadingScreen() {
  const { ready, position, setPosition, fontSize, setFontSize } = useStore();

  if (!ready) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }
  return <Reader position={position} setPosition={setPosition} fontSize={fontSize} setFontSize={setFontSize} />;
}

type ReaderProps = {
  position: Position;
  setPosition: (p: Position) => void;
  fontSize: number;
  setFontSize: (n: number) => void;
};

function Reader({ position, setPosition, fontSize, setFontSize }: ReaderProps) {
  const verses = getVerses(position);
  const label = positionLabel(position);
  const prev = prevChapter(position);
  const next = nextChapter(position);

  const scrollRef = useRef<ScrollViewInstance>(null);
  const verseY = useRef<number[]>([]);

  // ── 화면 꺼짐 방지: 읽는 동안 켜 두고, 10분 동안 손대지 않으면 해제 ──
  const awakeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const speakingRef = useRef(false);
  const touch = useCallback(() => {
    activateKeepAwakeAsync(KEEP_AWAKE_TAG).catch(() => {});
    if (awakeTimer.current) clearTimeout(awakeTimer.current);
    awakeTimer.current = setTimeout(() => {
      if (!speakingRef.current) deactivateKeepAwake(KEEP_AWAKE_TAG).catch(() => {});
    }, KEEP_AWAKE_MS);
  }, []);
  useEffect(() => {
    touch();
    return () => {
      if (awakeTimer.current) clearTimeout(awakeTimer.current);
      deactivateKeepAwake(KEEP_AWAKE_TAG).catch(() => {});
    };
  }, [touch]);

  // ── 읽던 위치(스크롤) 기억 ──
  const restoreY = useRef<number | null>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    let alive = true;
    restoreY.current = null;
    verseY.current = [];
    AsyncStorage.getItem(SCROLL_KEY)
      .then((json) => {
        if (!alive || !json) return;
        const saved = JSON.parse(json) as Position & { y: number };
        if (saved.book === position.book && saved.chapter === position.chapter && saved.y > 0) {
          restoreY.current = saved.y;
          scrollRef.current?.scrollTo({ y: saved.y, animated: false });
        } else {
          scrollRef.current?.scrollTo({ y: 0, animated: false });
        }
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [position.book, position.chapter]);

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const y = Math.round(e.nativeEvent.contentOffset.y);
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      AsyncStorage.setItem(SCROLL_KEY, JSON.stringify({ ...position, y })).catch(() => {});
    }, 500);
  };

  // ── 소리 내어 읽기 ──
  const [speakingIndex, setSpeakingIndex] = useState<number | null>(null);
  const speechRun = useRef(0); // 멈추거나 장을 바꾸면 증가 → 이전 읽기의 콜백 무시

  const stopSpeaking = useCallback(() => {
    speechRun.current += 1;
    speakingRef.current = false;
    setSpeakingIndex(null);
    Speech.stop().catch(() => {});
  }, []);

  const speakFrom = useCallback(
    (start: number) => {
      Speech.stop().catch(() => {});
      const run = ++speechRun.current;
      speakingRef.current = true;
      touch();

      const speakVerse = (i: number) => {
        if (run !== speechRun.current) return;
        if (i >= verses.length) {
          speakingRef.current = false;
          setSpeakingIndex(null);
          touch(); // 다 읽은 뒤 10분 후 화면 꺼짐 허용
          return;
        }
        setSpeakingIndex(i);
        const y = verseY.current[i];
        if (y !== undefined) scrollRef.current?.scrollTo({ y: Math.max(0, y - 80), animated: true });
        Speech.speak(verses[i], {
          language: 'ko-KR',
          rate: SPEECH_RATE,
          onDone: () => speakVerse(i + 1),
          onError: () => {
            if (run === speechRun.current) {
              speakingRef.current = false;
              setSpeakingIndex(null);
            }
          },
        });
      };

      if (start === 0) {
        // 장 제목을 먼저 읽어 준다
        Speech.speak(label, { language: 'ko-KR', rate: SPEECH_RATE, onDone: () => speakVerse(0) });
        setSpeakingIndex(0);
      } else {
        speakVerse(start);
      }
    },
    [verses, label, touch],
  );

  // 장이 바뀌거나 화면을 떠나면 읽기를 멈춘다
  useEffect(() => stopSpeaking, [position.book, position.chapter, stopSpeaking]);

  const go = (p: Position | null) => {
    if (!p) return;
    stopSpeaking();
    AsyncStorage.setItem(SCROLL_KEY, JSON.stringify({ ...p, y: 0 })).catch(() => {});
    setPosition(p);
    touch();
  };

  const speaking = speakingIndex !== null;
  const lineHeight = Math.round(fontSize * 1.65);

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom', 'left', 'right']}>
      {/* 위쪽: 어디를 읽는지 + 글자 크기 */}
      <View style={styles.topBar}>
        <BigButton
          label={`${label}  ▾`}
          accessibilityLabel={`${label}. 다른 곳 고르기`}
          onPress={() => {
            stopSpeaking();
            router.push('/books');
          }}
          fontSize={26}
          style={styles.titleButton}
        />
        <BigButton
          label="가-"
          accessibilityLabel="글자 작게"
          variant="outline"
          disabled={fontSize <= FONT_MIN}
          onPress={() => setFontSize(fontSize - FONT_STEP)}
          fontSize={22}
          style={styles.fontButton}
        />
        <BigButton
          label="가+"
          accessibilityLabel="글자 크게"
          variant="outline"
          disabled={fontSize >= FONT_MAX}
          onPress={() => setFontSize(fontSize + FONT_STEP)}
          fontSize={26}
          style={styles.fontButton}
        />
      </View>

      {/* 본문 */}
      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        onScroll={onScroll}
        scrollEventThrottle={200}
        onTouchStart={touch}
        onContentSizeChange={() => {
          if (restoreY.current !== null) {
            scrollRef.current?.scrollTo({ y: restoreY.current, animated: false });
            restoreY.current = null;
          }
        }}
      >
        <Text style={[styles.chapterTitle, { fontSize: fontSize + 6 }]} maxFontSizeMultiplier={1}>
          {label}
        </Text>
        {verses.map((text, i) => (
          <Pressable
            key={`${position.book}-${position.chapter}-${i}`}
            onLayout={(e) => {
              verseY.current[i] = e.nativeEvent.layout.y;
            }}
            onPress={speaking ? () => speakFrom(i) : undefined}
            accessibilityLabel={`${i + 1}절. ${text}`}
            style={[styles.verse, speakingIndex === i && styles.verseActive]}
          >
            <Text style={{ fontSize, lineHeight, color: colors.text }} maxFontSizeMultiplier={1}>
              <Text style={[styles.verseNumber, { fontSize: Math.round(fontSize * 0.7) }]}>{i + 1} </Text>
              {text}
            </Text>
          </Pressable>
        ))}
        <Text style={styles.notice} maxFontSizeMultiplier={MAX_SCALE}>
          {SOURCE_NOTICE}
        </Text>
      </ScrollView>

      {/* 아래쪽: 이전 장 / 듣기 / 다음 장 */}
      <View style={styles.bottomBar}>
        <BigButton label="◀ 이전" accessibilityLabel="이전 장" variant="outline" disabled={!prev} onPress={() => go(prev)} style={styles.navButton} />
        <BigButton
          label={speaking ? '■ 멈춤' : '🔊 듣기'}
          accessibilityLabel={speaking ? '읽기 멈추기' : '소리 내어 읽어 주기'}
          onPress={() => (speaking ? stopSpeaking() : speakFrom(0))}
          style={[styles.navButton, speaking && { backgroundColor: colors.danger }]}
        />
        <BigButton label="다음 ▶" accessibilityLabel="다음 장" variant="outline" disabled={!next} onPress={() => go(next)} style={styles.navButton} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background },
  container: { flex: 1, backgroundColor: colors.background },
  topBar: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  titleButton: { flex: 1 },
  fontButton: { width: 72, paddingHorizontal: 4 },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 18, paddingTop: 12, paddingBottom: 40 },
  chapterTitle: { fontWeight: '800', color: colors.text, marginBottom: 12 },
  verse: { paddingVertical: 6, paddingHorizontal: 6, borderRadius: 10 },
  verseActive: { backgroundColor: colors.highlight },
  verseNumber: { color: colors.verseNumber, fontWeight: '700' },
  notice: { marginTop: 28, fontSize: 16, color: colors.subtext, textAlign: 'center' },
  bottomBar: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.background,
  },
  navButton: { flex: 1, paddingHorizontal: 6 },
});
