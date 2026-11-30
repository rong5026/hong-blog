---
name: git-commit
description: 변경사항을 한글 Conventional Commits 형식으로 커밋한다. 여러 관심사가 섞이면 논리 단위로 나눠 커밋한다. "커밋해줘", "변경사항 저장", "지금까지 한 거 커밋", "git commit", "/git-commit" 등 커밋이 필요한 모든 상황에서 쓴다.
---

# 한글 커밋

## 메시지 형식

```
{type}({scope}): {설명}
```

- 설명: **한글, 명령형**("추가", "수정", "변경"), 50자 이내, 마침표 없음
- "무엇을 했는가"가 아니라 **"무엇이 변했는가"**
- 본문은 대개 없다. 이유가 제목에서 안 드러날 때만 빈 줄 뒤에 `-` 불릿으로 붙인다
- 커밋 메시지에 이슈 번호를 넣지 않는다. 이슈 연결은 PR 본문의 `Closes #N` 이 맡는다

### type

| 타입       | 용도                     |
| ---------- | ------------------------ |
| `feat`     | 새 기능                  |
| `fix`      | 버그 수정                |
| `refactor` | 동작 변경 없는 구조 개선 |
| `chore`    | 빌드·설정·CI·의존성      |
| `docs`     | 문서                     |
| `style`    | 포맷팅 (동작 변경 없음)  |
| `test`     | 테스트                   |

### scope

변경 파일 경로로 정한다. **애매하면 생략한다.** 틀린 scope 보다 없는 scope 가 낫다.

| scope     | 대상                                                           |
| --------- | -------------------------------------------------------------- |
| `ui`      | `app/` 페이지·레이아웃, `components/`                          |
| `design`  | `app/globals.css` 디자인 토큰, `app/icon.svg`                  |
| `publish` | `scripts/` 발행 스크립트, `.github/workflows/`                 |
| `render`  | `lib/` 노션 블록 렌더링·데이터 로딩                            |
| `content` | `content/`, `public/images/posts/` (발행 스크립트가 쓰는 커밋) |
| `repo`    | 루트 설정, `.claude/`, `.github/ISSUE_TEMPLATE/`, `.vscode/`   |

예:

```
feat(ui): 글 카드 그리드 추가
fix(design): 다크모드 border 색 대비 수정
chore(repo): Prettier와 pre-commit 훅 추가
docs: Notion 연동 구조를 GitHub Actions 방식으로 변경
```

## 분할 기준

| 기준                                 | 분할 | 합침               |
| ------------------------------------ | ---- | ------------------ |
| 설정 vs 코드                         | 분할 | —                  |
| 문서 vs 코드                         | 분할 | —                  |
| 의존성 추가 vs 그 의존성을 쓰는 코드 | —    | 같은 목적이면 합침 |
| 리팩터링 vs 기능                     | 분할 | —                  |
| 테스트 vs 구현                       | —    | 같은 기능이면 합침 |

## 순서

1. 본다.

   ```bash
   git status --short && git diff HEAD --stat && git log --oneline -10
   ```

2. 커밋 단위를 나누고 **사용자에게 그룹과 메시지를 보여준 뒤** 진행한다.
3. 단위마다 파일을 명시해 `git add <파일…>` 후 `git commit`. pre-commit 훅이 ESLint·Prettier 를 돌린다.
4. `git status --short && git log --oneline -5` 로 결과를 확인한다.

## 금지

- `git add -A` / `git add .`: 파일을 명시한다
- `--no-verify`: 훅이 막으면 원인을 고친다
- `Co-Authored-By` 트레일러, "Generated with Claude Code" 등 AI 표기
- `.env*`(`.env.example` 제외), 토큰, 노션 DB ID 스테이징
- 빈 커밋, 요청 없는 `--amend`, 요청 없는 push
- main 브랜치에서 커밋: `git-branch` 로 브랜치부터 만든다
