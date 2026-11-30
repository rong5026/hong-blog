// 발행 스크립트의 검증 로직 테스트. 실행: pnpm test
import assert from "node:assert/strict";
import { test } from "node:test";
import type { PageObjectResponse } from "@notionhq/client";
import { imageExt, readMeta } from "./publish.ts";

const text = (s: string) => [{ plain_text: s }];
const page = (
  props: Record<string, unknown>,
  cover: unknown = { type: "file", file: { url: "https://x/c.png" } },
) =>
  ({
    id: "page-1",
    cover,
    properties: {
      Title: { type: "title", title: text("첫 글") },
      Slug: { type: "rich_text", rich_text: text("first-post") },
      Category: { type: "select", select: { name: "개발" } },
      Summary: { type: "rich_text", rich_text: text("요약") },
      Tags: { type: "multi_select", multi_select: [{ name: "next" }] },
      Date: { type: "date", date: null },
      ...props,
    },
  }) as unknown as PageObjectResponse;

test("필수 속성이 다 있으면 메타데이터를 만든다", () => {
  const r = readMeta(page({}), "2026-11-30");
  assert.ok(r.ok);
  assert.equal(r.meta.category, "dev");
  assert.equal(r.meta.date, "2026-11-30"); // Date 가 비면 오늘
  assert.deepEqual(r.meta.tags, ["next"]);
});

test("빠진 속성마다 사유를 남긴다", () => {
  const r = readMeta(
    page(
      {
        Slug: { type: "rich_text", rich_text: text("첫 글") },
        Summary: { type: "rich_text", rich_text: [] },
      },
      null,
    ),
    "2026-11-30",
  );
  assert.ok(!r.ok);
  assert.equal(r.reasons.length, 3); // slug 형식, summary, 커버
});

test("정해진 카테고리가 아니면 실패한다", () => {
  const r = readMeta(
    page({ Category: { type: "select", select: { name: "없는 카테고리" } } }),
    "2026-11-30",
  );
  assert.ok(!r.ok);
});

test("이미지 확장자는 Content-Type 을 먼저 보고 없으면 URL 경로를 본다", () => {
  assert.equal(imageExt("https://s3/a/b.png?X-Amz=1", "image/jpeg"), "jpg");
  assert.equal(imageExt("https://s3/a/b.webp?X-Amz=1", null), "webp");
  assert.equal(imageExt("https://s3/a/noext?X-Amz=1", "application/octet-stream"), "png");
});
