import type { Metadata } from "next";
import { Fira_Code } from "next/font/google";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "./globals.css";
import Header from "@/components/Header";

const firaCode = Fira_Code({
  variable: "--font-fira-code",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: { default: "누리", template: "%s | 누리" },
  description: "만들고, 읽고, 생각한 것을 누리는 곳",
};

// 10. 화면을 그리기 전에 테마를 정한다. 저장된 선택이 있으면 그걸, 없으면 OS 설정을 따른다.
// React보다 먼저 실행돼야 새로고침할 때 흰 화면이 번쩍이지 않는다.
const themeScript = `(function(){try{var t=localStorage.getItem('theme');var d=t?t==='dark':matchMedia('(prefers-color-scheme: dark)').matches;document.documentElement.classList.toggle('dark',d)}catch(e){}})()`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // 테마 스크립트가 class를 먼저 바꾸므로 서버 HTML과 달라진다. 그 경고만 끈다.
    <html lang="ko" className={firaCode.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="flex min-h-screen flex-col">
        <Header />
        {children}
      </body>
    </html>
  );
}
