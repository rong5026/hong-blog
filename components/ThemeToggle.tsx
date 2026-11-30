"use client";

import { Moon, Sun } from "lucide-react";

// 다크모드 토글. 상태를 따로 두지 않고 <html>의 dark 클래스를 직접 바꾼다.
// 아이콘은 둘 다 그려 두고 CSS로 하나만 보이게 해서, 첫 화면과 서버 HTML이 어긋나지 않게 한다.
export default function ThemeToggle() {
  const toggle = () => {
    const dark = document.documentElement.classList.toggle("dark");
    try {
      localStorage.setItem("theme", dark ? "dark" : "light");
    } catch {}
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="다크모드 전환"
      className="grid size-9 place-items-center rounded-full text-muted transition-colors hover:text-foreground active:scale-95"
    >
      <Moon className="size-5 dark:hidden" />
      <Sun className="hidden size-5 dark:block" />
    </button>
  );
}
