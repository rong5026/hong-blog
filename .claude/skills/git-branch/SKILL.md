---
name: git-branch
description: 이슈 번호로 작업 브랜치를 만든다. 형식은 `{type}/{이슈번호}-{slug}`, 기준은 최신 main. "브랜치 파줘", "작업 브랜치 만들어줘", "이 이슈 작업 시작", git checkout -b 등 새 브랜치가 필요한 모든 상황에서 쓴다. 이슈 번호가 없으면 gh-issue 로 먼저 번호를 확보한다.
---

# 작업 브랜치 만들기

## 형식

```
{type}/{이슈번호}-{slug}
```

| type       | 용도                            |
| ---------- | ------------------------------- |
| `feat`     | 새 기능                         |
| `fix`      | 버그 수정                       |
| `refactor` | 동작 변경 없는 구조 개선        |
| `chore`    | 빌드·린트·의존성·CI·에디터 설정 |
| `docs`     | 문서                            |

- 이슈번호: 숫자만. `#` 은 넣지 않는다. GitHub 이 번호만으로 이슈를 연결한다
- slug: 영문 소문자와 하이픈, 2~4단어

```
feat/12-notion-publish
fix/15-code-block-dark-header
chore/3-project-setup
docs/7-design-checklist
```

## 순서

1. 이슈 번호가 없으면 `gh-issue` 를 먼저 부른다. 사용자가 이슈 없이 하겠다고 하면 `{type}/{slug}` 로 만든다.
2. 브랜치명을 제안하고 확인받는다.
3. 미커밋 변경을 확인한다. 있으면 그 변경을 새 브랜치로 가져갈지 사용자에게 묻는다.
4. 최신 main 에서 브랜치를 만든다.

```bash
git status --short
git switch main && git pull --ff-only
git switch -c feat/12-notion-publish
```

미커밋 변경을 새 브랜치로 가져가는 경우에는 `git switch main` 을 건너뛰고 현재 위치에서 `git switch -c` 한다.

## 주의

- main 에 직접 커밋하지 않는다. 모든 작업은 브랜치 → PR 로 들어간다.
- 예외: 발행 스크립트(GitHub Actions)는 글 JSON과 이미지를 main 에 직접 커밋한다. PLAN.md "Notion 연동 구조" 참고.
