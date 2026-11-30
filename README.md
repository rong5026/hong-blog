# 누리

만들고, 읽고, 생각한 것을 누리는 곳. 노션에서 쓰고 Next.js 정적 사이트로 발행하는 개인 블로그.

기획과 결정 사항은 [PLAN.md](PLAN.md), 디자인 기반은 [docs/design/foundation-checklist.md](docs/design/foundation-checklist.md)에 있다.

## 시작하기

```bash
pnpm install        # 의존성 설치. pre-commit 훅도 같이 등록된다
cp .env.example .env.local
pnpm dev
```

Node 22 이상이 필요하다(`.nvmrc`).

## 명령어

| 명령             | 하는 일                      |
| ---------------- | ---------------------------- |
| `pnpm dev`       | 개발 서버                    |
| `pnpm build`     | 정적 빌드                    |
| `pnpm lint`      | ESLint                       |
| `pnpm typecheck` | TypeScript 타입 검사         |
| `pnpm format`    | Prettier로 전체 포맷         |
| `pnpm check`     | lint + typecheck + 포맷 검사 |

커밋할 때 pre-commit 훅이 바뀐 파일에만 ESLint와 Prettier를 돌린다.

## 폴더 구조

```
app/                  라우트(페이지)와 전역 스타일
  globals.css         디자인 토큰: 색, 폰트, 타이포, 컨테이너 폭
  icon.svg            로고 마크이자 파비콘
components/           여러 페이지에서 쓰는 UI 컴포넌트
lib/                  데이터 로딩, 노션 블록 처리 같은 화면 밖 로직
scripts/              발행 스크립트(GitHub Actions에서 실행)
content/posts/        발행된 글의 노션 블록 JSON. 발행 스크립트가 쓴다
public/images/posts/  발행된 글의 이미지. 발행 스크립트가 쓴다
docs/                 설계 문서
```

`lib/`, `scripts/`, `content/`는 첫 파일이 생길 때 만든다. `content/`와 `public/images/posts/`는 직접 고치지 않는다.
