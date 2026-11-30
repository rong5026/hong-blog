import Link from "next/link";
import ThemeToggle from "./ThemeToggle";

// 모든 페이지 상단에 붙는 헤더. 로고 마크는 app/icon.svg(파비콘)와 같은 파일을 쓴다.
export default function Header() {
  return (
    <header className="sticky top-0 z-50 w-full border-b border-border-subtle glass">
      <div className="mx-auto flex h-16 max-w-site items-center justify-between px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5">
          {/* 흑백 마크라 다크모드에서는 색을 뒤집는다. 색이 들어간 아이콘으로 바꾸면 invert 대신 다크용 파일을 쓴다. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icon.svg" alt="" width={32} height={32} className="dark:invert" />
          <span className="text-xl font-bold tracking-tight">누리</span>
        </Link>
        <nav className="flex items-center gap-6">
          <Link
            href="/about"
            className="text-label text-muted transition-colors hover:text-foreground"
          >
            About
          </Link>
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}
