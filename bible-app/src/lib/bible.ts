import indexData from '@/data/bible/index.json';
import { bookLoaders, type Chapters } from '@/data/bible/loaders';

export type BookInfo = {
  book: number;
  code: string;
  name: string;
  verseCounts: number[];
};

export type Position = { book: number; chapter: number };

export const BOOKS: BookInfo[] = indexData as BookInfo[];

/** 구약은 1~39권, 신약은 40~66권 */
export const OLD_TESTAMENT = BOOKS.filter((b) => b.book <= 39);
export const NEW_TESTAMENT = BOOKS.filter((b) => b.book >= 40);

export const SOURCE_NOTICE = '성경전서 개역한글판 (대한성서공회)';

export function getBook(book: number): BookInfo {
  const info = BOOKS[book - 1];
  if (!info || info.book !== book) throw new Error(`없는 책 번호: ${book}`);
  return info;
}

export function chapterCount(book: number): number {
  return getBook(book).verseCounts.length;
}

const cache = new Map<number, Chapters>();

/** 한 장의 절 목록 (0번 = 1절) */
export function getVerses({ book, chapter }: Position): string[] {
  let chapters = cache.get(book);
  if (!chapters) {
    chapters = bookLoaders[book]();
    cache.set(book, chapters);
  }
  return chapters[chapter - 1] ?? [];
}

export function isValidPosition(p: Position): boolean {
  return (
    Number.isInteger(p.book) &&
    Number.isInteger(p.chapter) &&
    p.book >= 1 &&
    p.book <= BOOKS.length &&
    p.chapter >= 1 &&
    p.chapter <= chapterCount(p.book)
  );
}

export function nextChapter({ book, chapter }: Position): Position | null {
  if (chapter < chapterCount(book)) return { book, chapter: chapter + 1 };
  if (book < BOOKS.length) return { book: book + 1, chapter: 1 };
  return null;
}

export function prevChapter({ book, chapter }: Position): Position | null {
  if (chapter > 1) return { book, chapter: chapter - 1 };
  if (book > 1) return { book: book - 1, chapter: chapterCount(book - 1) };
  return null;
}

/** 시편은 '편', 나머지는 '장' */
export function chapterUnit(book: number): string {
  return book === 19 ? '편' : '장';
}

export function positionLabel({ book, chapter }: Position): string {
  return `${getBook(book).name} ${chapter}${chapterUnit(book)}`;
}
