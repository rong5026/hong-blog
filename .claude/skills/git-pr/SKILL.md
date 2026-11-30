---
name: git-pr
description: PR 제목과 본문을 컨벤션에 맞춰 만든다. diff 를 보고 `templates/` 조각을 조합하고, 브랜치명의 이슈 번호를 본문 맨 위에 `Closes #N` 으로 연결한다. 화면이 바뀌었으면 라이트·다크 스크린샷을 첨부한다. "PR 올려줘", "작업 끝났어 PR 만들어줘", "풀리퀘스트", gh pr create 등 PR 이 필요한 모든 상황에서 쓴다.
---

# Pull Request 컨벤션

diff 를 읽고 → 템플릿을 조합해 본문을 쓰고 → 승인받고 → `gh pr create`.

## 제목

```
{type}: {설명}
```

- type: 브랜치의 type 과 같다 (`feat` `fix` `refactor` `chore` `docs`)
- 설명: 한글, 명령형, 70자 이내, 마침표 없음. 커밋 제목과 같은 어투
- 제목에 이슈 번호를 넣지 않는다. 번호는 본문의 `Closes` 가 맡는다
- squash 머지하면 이 제목이 main 의 커밋 메시지가 된다. 그래서 커밋 컨벤션과 형식을 맞춘다

```
feat: 노션 발행 스크립트와 GitHub Actions 추가
fix: 다크모드에서 코드 블록 헤더 색 수정
chore: Prettier와 pre-commit 훅 추가
```

## 이슈 연결

브랜치명이 `{type}/{번호}-{slug}` 면 본문 **맨 위**에 넣는다.

```md
Closes #12
```

- 여러 이슈면 줄을 나눠 각각 쓴다. 쉼표로 묶으면 첫 번째만 닫힌다
- 닫지 않고 참조만 하려면 `Refs #12`
- 브랜치명에 번호가 없으면 이 줄을 지운다. 추측하지 않는다

## 본문 템플릿 조합

1. `base.md` 를 맨 위에 둔다.
2. 변경 성격에 맞는 영역 템플릿을 더한다.
3. 브랜치 type 에 맞는 type 템플릿을 더한다.
4. **해당 없는 섹션은 지운다.** 빈 표, 플레이스홀더, HTML 주석을 남기지 않는다.

| 파일               | 넣는 조건                                                                    |
| ------------------ | ---------------------------------------------------------------------------- |
| `base.md`          | 항상                                                                         |
| `frontend-page.md` | `app/` 페이지·레이아웃, `components/`, `globals.css` 가 바뀌어 화면이 달라짐 |
| `publish.md`       | `scripts/`, `.github/workflows/`, `lib/` 노션 데이터 처리                    |
| `deps.md`          | `package.json` 의존성 추가·변경                                              |
| `agent-skill.md`   | `.claude/`, `CLAUDE.md`, `.github/ISSUE_TEMPLATE/`                           |
| `feat.md`          | type 이 feat                                                                 |
| `bugfix.md`        | type 이 fix                                                                  |
| `refactor.md`      | type 이 refactor                                                             |
| `chore.md`         | type 이 chore                                                                |

docs 타입은 `base.md` 만 쓴다.

| 예                                                    | 조합                              |
| ----------------------------------------------------- | --------------------------------- |
| `feat/12-notion-publish` · scripts, workflows, 의존성 | base + feat + publish + deps      |
| `feat/20-home-cards` · components, app                | base + feat + frontend-page       |
| `fix/15-code-block-dark` · globals.css                | base + bugfix + frontend-page     |
| `chore/3-project-setup` · 설정, 의존성, 스킬          | base + chore + deps + agent-skill |

## 화면이 바뀌었으면 스크린샷

리뷰할 때 화면을 안 띄워도 무엇이 바뀌었는지 보이게 하려는 것이다. 화면이 안 바뀌는 변경에는 넣지 않는다.

1. 바뀐 라우트를 변경 파일에서 찾는다. `app/posts/[slug]/page.tsx` 면 실제 글 slug 를 넣는다. 못 정하겠으면 사용자에게 묻는다.
2. 개발 서버가 떠 있는지 확인한다. 꺼져 있으면 `pnpm dev` 로 띄운다.
3. Playwright 로 라우트마다 라이트·다크 한 장씩 뷰포트 크기로 찍는다. 파일은 `.playwright-mcp/pr-{라우트}-{light|dark}.png` 로 둔다. 이 폴더는 gitignore 대상이라 레포에 남지 않는다.
4. 본문에는 로컬 경로로 적고 `gh pr create --attach` 로 올린다. 업로드되면 본문의 경로가 URL 로 바뀐다.

## 순서

1. 브랜치·커밋·변경 파일을 본다.

   ```bash
   git branch --show-current
   git log --oneline main..HEAD
   git diff --stat main...HEAD
   ```

2. 브랜치명에서 type 과 이슈 번호를 뽑는다.
3. 템플릿을 고른다. 화면이 바뀌었으면 스크린샷을 찍는다.
4. 제목과 본문을 써서 **사용자에게 보여주고 승인받는다.**
5. push 하고 PR 을 만든다. 본문은 스크래치 디렉토리의 파일로 저장한다.

   ```bash
   git push -u origin HEAD
   gh pr create --base main --title "<제목>" --body-file <body.md> \
     --attach './.playwright-mcp/pr-home-light.png#홈 라이트' \
     --attach './.playwright-mcp/pr-home-dark.png#홈 다크'
   ```

   스크린샷이 없으면 `--attach` 를 뺀다.

6. 중간 이상 위험도의 작업이었으면 `feature-log` 스킬로 작업 기록을 남길지 한 줄로 추천한다. 호출은 사용자가 원할 때만 한다.

## 주의

- `--fill` 을 쓰지 않는다. 커밋 메시지를 그대로 붓기 때문에 형식이 깨진다.
- AI 표기(`Generated with…`, `Co-Authored-By`)를 본문에 넣지 않는다.
- `--attach` 가 일부만 실패하면 PR 은 만들어진 채로 종료 코드만 0이 아니게 나온다. 다시 만들면 PR 이 두 개가 되니 stdout 의 URL 부터 확인한다.
- PR 은 이슈 하나당 하나가 원칙이다.
