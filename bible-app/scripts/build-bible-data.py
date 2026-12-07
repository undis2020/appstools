"""개역한글(KRV) JSONL 원본을 앱에서 쓰는 책별 JSON으로 변환한다.

원본: https://github.com/crizin/bible-db  data/krv/krv_holybible.jsonl
      (성경전서 개역한글판, 대한성서공회 — Public Domain)
사용법: python3 scripts/build-bible-data.py <krv_holybible.jsonl 경로>
출력:  src/data/bible/books/NN.json  (장 배열 → 절 문자열 배열)
       src/data/bible/index.json     (책 번호, 이름, 장 수, 장별 절 수)
       src/data/bible/loaders.ts     (책별 지연 로딩 require 목록)
"""
import json
import sys
from pathlib import Path

src = Path(sys.argv[1])
out = Path(__file__).resolve().parent.parent / "src" / "data" / "bible"
(out / "books").mkdir(parents=True, exist_ok=True)

books = {}
for line in src.open(encoding="utf-8"):
    r = json.loads(line)
    b = books.setdefault(r["book"], {"name": r["name_kr"], "code": r["code"], "ch": {}})
    b["ch"].setdefault(r["chapter"], {})[r["verse"]] = r["text"].strip()

index = []
total = 0
for num in sorted(books):
    b = books[num]
    chapters = []
    for c in range(1, max(b["ch"]) + 1):
        verses = b["ch"][c]
        n = max(verses)
        missing = [v for v in range(1, n + 1) if v not in verses]
        if missing:
            raise SystemExit(f"{b['code']} {c}장: 빠진 절 {missing}")
        chapters.append([verses[v] for v in range(1, n + 1)])
        total += n
    (out / "books" / f"{num:02d}.json").write_text(
        json.dumps(chapters, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    index.append({"book": num, "code": b["code"], "name": b["name"],
                  "verseCounts": [len(c) for c in chapters]})

(out / "index.json").write_text(
    "[\n" + ",\n".join(json.dumps(i, ensure_ascii=False, separators=(",", ":")) for i in index) + "\n]\n",
    encoding="utf-8")

# 책 본문은 필요할 때만 읽도록 책마다 require 하는 로더를 만든다 (Metro는 동적 require를 못 한다).
loaders = "\n".join(f"  {i['book']}: () => require('./books/{i['book']:02d}.json')," for i in index)
(out / "loaders.ts").write_text(
    "// 자동 생성 파일: scripts/build-bible-data.py 로 다시 만든다. 직접 고치지 말 것.\n"
    "export type Chapters = string[][];\n\n"
    "export const bookLoaders: Record<number, () => Chapters> = {\n" + loaders + "\n};\n",
    encoding="utf-8")
print(f"{len(index)}권, {sum(len(i['verseCounts']) for i in index)}장, {total}절")
