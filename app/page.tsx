// 임시 홈. 디자인 토큰이 제대로 들어갔는지 눈으로 확인하는 페이지다. 홈 화면을 만들 때 교체한다.
const colors = ["canvas", "surface", "foreground", "muted", "primary", "border", "border-subtle"];
const type = [
  ["text-title-article", "글 상세 제목 64/900"],
  ["text-title-hero", "히어로 제목 52/700"],
  ["text-title-card", "카드 제목·h2 30/700"],
  ["text-heading-3", "본문 h3 24/700"],
  ["text-body-lg", "히어로 요약·인용 18"],
  ["text-body", "본문 문단 17. 만들고, 읽고, 생각한 것을 누리는 곳입니다."],
  ["text-body-sm", "카드 요약 16"],
  ["text-label", "메타·탭 14/500"],
  ["text-caption", "뱃지 12/600"],
];

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-site flex-1 px-6 py-12 lg:px-8 lg:py-16">
      <h2 className="mb-6 text-title-card">색</h2>
      <div className="mb-16 flex flex-wrap gap-4">
        {colors.map((c) => (
          <div key={c} className="text-label">
            <div
              className="mb-2 size-20 rounded-2xl border border-border"
              style={{ background: `var(--${c})` }}
            />
            {c}
          </div>
        ))}
      </div>

      <h2 className="mb-6 text-title-card">타이포</h2>
      <div className="mb-16 space-y-4">
        {type.map(([cls, label]) => (
          <p key={cls} className={cls}>
            {label} <span className="font-mono text-caption text-muted">{cls}</span>
          </p>
        ))}
      </div>

      <h2 className="mb-6 text-title-card">요소</h2>
      <div className="flex flex-wrap items-center gap-3">
        <span className="rounded-full bg-primary px-5 py-2.5 text-label font-semibold text-on-primary">
          전체
        </span>
        <span className="rounded-full bg-surface px-5 py-2.5 text-label text-muted">개발</span>
        <span className="text-body">
          본문 <a className="font-medium underline underline-offset-2 hover:opacity-70">링크</a>와{" "}
          <code className="rounded bg-surface px-1.5 py-0.5 font-mono text-[0.85em]">
            inline code
          </code>
        </span>
      </div>
    </main>
  );
}
