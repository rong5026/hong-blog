@AGENTS.md

- 기획과 결정 사항: PLAN.md. 디자인 토큰과 규칙: docs/design/foundation-checklist.md
- 패키지 매니저는 pnpm. 작업 후 `pnpm check`가 통과해야 한다.
- 스타일은 `app/globals.css`의 토큰(`text-title-card`, `bg-surface`, `max-w-site` 등)을 쓴다. 색·크기 숫자를 컴포넌트에 직접 쓰지 않는다.
- `content/`와 `public/images/posts/`는 발행 스크립트만 쓴다.
- 작업 흐름: `gh-issue`(이슈) → `git-branch`(`{type}/{번호}-{slug}`) → 작업 → `git-commit` → `git-pr`(`Closes #번호`). main 에 직접 커밋하지 않는다.
