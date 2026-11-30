# hong-blog 기획

## 목적

개인 블로그. 개발 글, 책 읽은 기록, 생각 정리를 한곳에 모은다.

## 카테고리

| 카테고리 | slug     | 내용                |
| -------- | -------- | ------------------- |
| 개발     | dev      | 기술 글, 트러블슈팅 |
| 독서     | books    | 읽은 책 기록        |
| 생각     | thoughts | 생각 정리           |

태그는 카테고리 안에서 더 잘게 나눌 때 쓴다.

## 페이지 (MVP)

- `/` 홈: 전체 최신 글 목록과 카테고리 탭(전체/개발/독서/생각)
- `/category/[slug]` 카테고리별 목록
- `/posts/[slug]` 글 상세: 본문, 코드 하이라이트, 목차
- `/tags/[tag]` 태그별 목록
- `/about` 소개

글 URL에 카테고리를 넣지 않는다. 카테고리를 바꿔도 링크가 깨지지 않게 하려는 것이다.

공통: 다크모드, RSS, sitemap, OG 이미지

## MVP 제외

댓글, 검색, 조회수, 시리즈, 뉴스레터. 필요해질 때 추가한다.

## 스택

- Next.js (App Router, 정적 생성)
- 글 작성: Notion
- 배포: Vercel

## Notion 연동 구조

타다 기술 블로그 2026 리뉴얼 구조를 따른다. 노션 무료 플랜이라 버튼 webhook 대신 GitHub Actions 주기 실행으로 발행을 시작한다.

```
노션에서 Status를 "발행 요청"으로 바꿈
  └─> GitHub Actions (10분마다, 또는 수동 실행)
        1. Status = 발행 요청 / 내림 요청인 글 조회
        2. 검증: 필수 속성 확인. 실패하면 Status = 발행 실패, PublishLog에 사유 기록
        3. 본문 블록을 JSON으로 저장: content/posts/{pageId}.json
        4. 커버와 본문 이미지를 다운로드: public/images/posts/{pageId}/
           JSON 안의 이미지 URL을 로컬 경로로 바꾼다
        5. 변경 파일 전체를 커밋 하나로 main에 push
        6. Status = 발행됨 (Date가 비어 있으면 오늘 날짜를 넣는다)
  └─> Vercel이 push를 감지해 빌드·배포 (SSG)
        content/posts/*.json → <NotionBlocks/> 컴포넌트로 렌더링
```

- 노션 공식 API(`@notionhq/client`)만 쓴다. 블록 JSON을 그대로 저장하고 렌더러는 직접 만든다.
- 파일 경로는 slug가 아니라 노션 pageId로 정한다. slug를 바꿔도 이전 파일이 남지 않게 하려는 것이다.
- 글 하나에서 이미지 다운로드가 실패하면 그 글은 커밋하지 않고 발행 실패로 표시한다. 다른 글 처리는 계속한다.
- 내림 요청: 해당 글의 JSON과 이미지 폴더를 지우고 커밋한다. Status = 작성중으로 되돌린다.
- 타다는 서버에 git 작업 폴더가 없어서 GitHub Git Tree API로 커밋했다. Actions는 레포를 체크아웃한 상태에서 돌기 때문에 `git commit` 한 번이면 같은 결과가 나온다.
- 워크플로에 `concurrency`를 걸어 실행이 겹치지 않게 한다.
- 비밀 값: `NOTION_TOKEN`, `NOTION_DATABASE_ID`를 GitHub Actions secrets에 넣는다. 노션 DB는 integration에 공유해야 API로 읽힌다.

### 블록 렌더러 MVP 범위

문단, 제목 1~3, 글머리 목록, 번호 목록, 코드, 인용, 이미지, 콜아웃, 구분선, 토글, 북마크.
지원하지 않는 블록은 빌드 로그에 경고를 남기고 화면에서는 건너뛴다.

### 주의할 점

- 레포는 public으로 둔다. Actions 사용량이 무료다. private로 바꾸면 무료 한도가 월 2,000분인데, 10분 간격이면 월 약 4,300분이 들어 간격을 30분 이상으로 늘려야 한다.
- public 레포에서 60일 동안 커밋이 없으면 GitHub가 예약 실행을 자동으로 끈다. 오래 글을 안 쓰면 Actions 탭에서 다시 켜야 한다.
- GitHub cron은 정시에 실행된다는 보장이 없고 몇 분씩 밀릴 수 있다. 급하면 Actions에서 수동 실행(`workflow_dispatch`)한다.
- 확인 필요: Actions 봇이 push한 커밋도 Vercel이 배포하는지. 연동 후 첫 발행 때 확인한다.

### Notion DB 속성

| 속성       | 타입         | 비고                                                   |
| ---------- | ------------ | ------------------------------------------------------ |
| Title      | title        | 필수                                                   |
| Slug       | text         | 필수. URL용, 영문 소문자와 하이픈                      |
| Category   | select       | 필수. 개발 / 독서 / 생각                               |
| Tags       | multi_select |                                                        |
| Date       | date         | 발행일. 비어 있으면 첫 발행 때 자동으로 넣는다         |
| Summary    | text         | 필수. 목록과 OG 설명에 쓴다                            |
| Status     | select       | 작성중 / 발행 요청 / 발행됨 / 발행 실패 / 내림 요청    |
| PublishLog | text         | 발행 결과나 실패 사유를 스크립트가 기록한다            |
| Book       | text         | 선택. 독서 글의 책 제목과 저자                         |
| Cover      | 페이지 커버  | 필수. 직접 만든 썸네일. 카드, 히어로, OG 이미지에 쓴다 |

### 2단계로 미룬 것

- 댓글: 노션 댓글 DB(타다 방식)와 giscus를 그때 비교한다. 노션 방식은 공개 쓰기 API가 생겨 스팸 방지가 필요하다.
- AI 보조: 메타데이터 자동 입력, 맞춤법 검사
- 미리보기: 발행 전에 실제 블로그 화면으로 확인하는 기능

## 디자인

레퍼런스는 타다 기술 블로그(https://blog-tech.tadatada.com)다. 홈과 글 상세의 레이아웃, 간격, 타이포를 그대로 따른다.
타다 로고, 이미지, "타다" 문구는 쓰지 않는다. 아래 값은 2026-11-30에 실제 페이지 CSS에서 추출했다.

### 공통

- Tailwind CSS로 만든다. 타다도 Tailwind와 CSS 변수 테마를 쓴다
- 헤더: sticky, 높이 64px, 반투명 흰 배경과 blur 8px, 아래 1px 구분선. 왼쪽에 블로그 이름(20px/700), 오른쪽에 About 링크(14px/500, muted)와 다크모드 토글
- 글 상세 페이지 맨 위에 읽기 진행 바(primary 색)
- 푸터: surface 배경. 블로그 이름, 한 줄 소개, GitHub 링크, RSS, 저작권 문구
- 컨테이너: 최대 1200px, 좌우 패딩 32px(모바일 24px)

### 홈

1. 최신 글 히어로: 둥근 박스(24px, surface 30% 배경), 높이 약 460px
   - 왼쪽: "최신 글" 뱃지와 카테고리 뱃지, 제목(52px/700, 줄높이 1.2), 요약(18px, muted)
   - 오른쪽: 썸네일(폭 55%, 둥근 24px)
   - 최신 5개를 좌우 버튼과 점 인디케이터로 넘기는 캐러셀
2. 카테고리 pill 탭: 스크롤하면 헤더 아래에 sticky로 붙는다
   - 선택된 탭: primary 배경, 흰 글자, 14px/600, 패딩 10px 20px
   - 선택 안 된 탭: surface 배경, muted 글자
3. 글 카드 그리드: 2열(모바일 1열), 가로 간격 48px, 세로 간격 96px
   - 썸네일 16:9, 둥근 16px
   - 카테고리: 14px/600, 자간 넓게, primary 색
   - 제목: 30px/700. hover하면 primary 색
   - 요약: 16px, muted, 최대 3줄
   - 메타: 날짜 · 읽는 시간(14px/500). 혼자 쓰는 블로그라 작성자 이름은 뺀다
4. "더 많은 글 보기" 버튼(pill, 테두리)

### 글 상세

- 본문 폭 800px(패딩 포함, 실제 글 폭 752px). 가운데 정렬
- 목차: 화면 폭 1440px 이상일 때만 본문 오른쪽에 sticky로 보인다. 14px, muted. 현재 섹션 강조
- 머리: 카테고리 → 제목(64px/900, 줄높이 1.1, 자간 -0.03em) → 날짜 · 읽는 시간 → 구분선
- 본문 블록
  | 요소        | 스타일                                                                                                                             |
  | ----------- | ---------------------------------------------------------------------------------------------------------------------------------- |
  | 문단        | 17px, 줄높이 1.6, 아래 여백 32px, `word-break: keep-all`                                                                           |
  | h2          | 30px/700, 위 64px 아래 24px                                                                                                        |
  | h3          | 24px/700, 위 48px 아래 16px                                                                                                        |
  | 링크        | primary, 500, 밑줄                                                                                                                 |
  | 인라인 코드 | 0.85em, Fira Code, surface 배경, primary 글자, 둥근 4px                                                                            |
  | 코드 블록   | 폭 860px로 본문보다 조금 넓게. 배경 #1e1e1e, 둥근 12px, 그림자. 위에 #252526 헤더(언어 이름). 하이라이트는 shiki github-dark, 14px |
  | 인용        | 왼쪽 4px primary 선, 18px, muted, 기울임                                                                                           |
  | 이미지      | 둥근 12px, 아래 캡션(14px, muted, 가운데)                                                                                          |
- 글 아래: 태그 pill(#태그, surface 배경), 작성자 소개 박스(surface, 둥근 16px, 패딩 32px)

### 썸네일

썸네일은 직접 만들어 노션 페이지 커버에 넣는다. 발행 스크립트가 커버 이미지를 받아 저장한다.
같은 이미지를 OG 이미지로도 쓰므로 OG 이미지 생성기는 만들지 않는다.
커버가 없으면 발행 검증에서 실패 처리한다.

### 색 토큰

| 토큰          | 라이트  | 다크    |
| ------------- | ------- | ------- |
| canvas(배경)  | #ffffff | #1a1b1e |
| surface       | #f5f5f5 | #25262a |
| foreground    | #171717 | #fafafa |
| muted         | #737373 | #a3a3a3 |
| primary       | #171717 | #fafafa |
| border        | #e5e5e5 | #2e2f33 |
| border-subtle | #f0f0f0 | #212228 |

강조색 없이 흑백으로 간다. primary는 foreground와 같은 값이다. 색으로 하던 구분을 대신하는 규칙은 [foundation-checklist.md](docs/design/foundation-checklist.md) 2번에 있다. 나중에 색을 넣으려면 primary 값만 바꾼다.

### 폰트

- 본문: Pretendard, 기본 자간 -0.02em
- 코드: Fira Code

## 다음 단계

1. 디자인 기반 세팅: [docs/design/foundation-checklist.md](docs/design/foundation-checklist.md) 순서대로 진행
2. 개발: 발행 스크립트와 Actions → 블록 렌더러 → 목록/상세 → 부가 기능(RSS, sitemap)
