// 노션 발행 스크립트. 노션 DB에서 Status가 "발행 요청"/"내림 요청"인 글을 찾아
// content/posts/{pageId}.json 과 public/images/posts/{pageId}/ 를 만들거나 지운다.
//
//   pnpm notion:publish            파일만 쓴다. 커밋·노션 Status 갱신은 하지 않는다(로컬 확인용)
//   pnpm notion:publish --commit   파일을 쓰고, 커밋·push 한 뒤 노션 Status를 갱신한다(GitHub Actions)
//
// 순서가 중요하다: push 가 성공한 뒤에만 Status 를 "발행됨"으로 바꾼다.
// push 가 실패하면 Status 는 "발행 요청"으로 남아 다음 실행에서 다시 시도된다.

import { execFileSync } from "node:child_process";
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  Client,
  collectPaginatedAPI,
  isFullBlock,
  isFullPage,
  type BlockObjectResponse,
  type PageObjectResponse,
} from "@notionhq/client";

export const CATEGORIES: Record<string, string> = { 개발: "dev", 독서: "books", 생각: "thoughts" };
export const STATUS = {
  draft: "작성중",
  publishRequest: "발행 요청",
  published: "발행됨",
  failed: "발행 실패",
  unpublishRequest: "내림 요청",
} as const;

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const POSTS_DIR = path.join(ROOT, "content/posts");
const IMAGES_DIR = path.join(ROOT, "public/images/posts");

export type PostMeta = {
  id: string;
  slug: string;
  title: string;
  category: string;
  tags: string[];
  date: string;
  summary: string;
  book: string | null;
  coverUrl: string; // 노션 원본 URL. 저장할 때 로컬 경로로 바뀐다
};

// 블록에 하위 블록을 붙인 형태. 렌더러가 이 JSON을 그대로 읽는다.
export type Block = BlockObjectResponse & { children?: Block[] };

type Prop = PageObjectResponse["properties"][string];

const plain = (p: Prop | undefined): string => {
  if (!p) return "";
  if (p.type === "title")
    return p.title
      .map((t) => t.plain_text)
      .join("")
      .trim();
  if (p.type === "rich_text")
    return p.rich_text
      .map((t) => t.plain_text)
      .join("")
      .trim();
  if (p.type === "select") return p.select?.name ?? "";
  if (p.type === "status") return p.status?.name ?? "";
  return "";
};

// 필수 속성을 검사한다. 실패하면 사유 목록을, 성공하면 메타데이터를 돌려준다.
export function readMeta(
  page: PageObjectResponse,
  today: string,
): { ok: true; meta: PostMeta } | { ok: false; reasons: string[] } {
  const p = page.properties;
  const title = plain(p.Title);
  const slug = plain(p.Slug);
  const categoryName = plain(p.Category);
  const summary = plain(p.Summary);
  const cover =
    page.cover?.type === "file"
      ? page.cover.file.url
      : page.cover?.type === "external"
        ? page.cover.external.url
        : "";

  const reasons: string[] = [];
  if (!title) reasons.push("Title이 비어 있음");
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug))
    reasons.push("Slug는 영문 소문자·숫자·하이픈만 쓸 수 있음");
  if (!CATEGORIES[categoryName]) reasons.push("Category는 개발/독서/생각 중 하나여야 함");
  if (!summary) reasons.push("Summary가 비어 있음");
  if (!cover) reasons.push("커버 이미지가 없음");
  if (reasons.length) return { ok: false, reasons };

  const tags = p.Tags?.type === "multi_select" ? p.Tags.multi_select.map((t) => t.name) : [];
  const date = p.Date?.type === "date" && p.Date.date ? p.Date.date.start.slice(0, 10) : today;
  return {
    ok: true,
    meta: {
      id: page.id,
      slug,
      title,
      category: CATEGORIES[categoryName]!,
      tags,
      date,
      summary,
      book: plain(p.Book) || null,
      coverUrl: cover,
    },
  };
}

// URL 경로나 Content-Type 에서 확장자를 정한다. 노션 파일 URL은 쿼리스트링이 붙어 있다.
export function imageExt(url: string, contentType: string | null): string {
  const fromType = contentType?.split(";")[0]?.trim().split("/")[1];
  const known = ["png", "jpeg", "jpg", "gif", "webp", "svg+xml", "avif"];
  if (fromType && known.includes(fromType))
    return fromType.replace("jpeg", "jpg").replace("svg+xml", "svg");
  const fromPath = path.extname(new URL(url).pathname).slice(1).toLowerCase();
  return fromPath && fromPath.length <= 5 ? fromPath : "png";
}

async function fetchBlocks(notion: Client, blockId: string): Promise<Block[]> {
  const list = await collectPaginatedAPI(notion.blocks.children.list, { block_id: blockId });
  const blocks: Block[] = [];
  for (const b of list) {
    if (!isFullBlock(b)) continue;
    const block: Block = b;
    // 하위 페이지·DB는 별도 문서라 따라 들어가지 않는다
    if (b.has_children && b.type !== "child_page" && b.type !== "child_database") {
      block.children = await fetchBlocks(notion, b.id);
    }
    blocks.push(block);
  }
  return blocks;
}

function walk(blocks: Block[], fn: (b: Block) => void) {
  for (const b of blocks) {
    fn(b);
    if (b.children) walk(b.children, fn);
  }
}

async function download(url: string): Promise<{ data: Buffer; ext: string }> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`이미지 다운로드 실패 (${res.status})`);
  return {
    data: Buffer.from(await res.arrayBuffer()),
    ext: imageExt(url, res.headers.get("content-type")),
  };
}

// 글 하나를 처리한다. 이미지를 전부 메모리로 받은 뒤에만 파일을 쓴다.
// 그래서 다운로드가 중간에 실패해도 반쯤 쓴 글이 남지 않는다.
async function publishPost(notion: Client, meta: PostMeta) {
  const blocks = await fetchBlocks(notion, meta.id);
  const files = new Map<string, Buffer>();
  const publicPath = (name: string) => `/images/posts/${meta.id}/${name}`;

  const cover = await download(meta.coverUrl);
  files.set(`cover.${cover.ext}`, cover.data);

  const images: Block[] = [];
  walk(blocks, (b) => b.type === "image" && images.push(b));
  for (const b of images) {
    if (b.type !== "image") continue;
    const src =
      b.image.type === "file"
        ? b.image.file.url
        : b.image.type === "external"
          ? b.image.external.url
          : null;
    if (!src) continue;
    const img = await download(src);
    const name = `${b.id}.${img.ext}`;
    files.set(name, img.data);
    // 만료되는 노션 URL을 로컬 경로로 바꾼다
    b.image = { type: "external", external: { url: publicPath(name) }, caption: b.image.caption };
  }

  const dir = path.join(IMAGES_DIR, meta.id);
  await rm(dir, { recursive: true, force: true }); // 재발행 때 이전 이미지를 지운다
  await mkdir(dir, { recursive: true });
  for (const [name, data] of files) await writeFile(path.join(dir, name), data);

  const post = { ...meta, coverUrl: undefined, cover: publicPath(`cover.${cover.ext}`), blocks };
  await mkdir(POSTS_DIR, { recursive: true });
  await writeFile(path.join(POSTS_DIR, `${meta.id}.json`), JSON.stringify(post, null, 2) + "\n");
}

async function unpublishPost(id: string) {
  await rm(path.join(POSTS_DIR, `${id}.json`), { force: true });
  await rm(path.join(IMAGES_DIR, id), { recursive: true, force: true });
}

// 다른 글이 이미 쓰는 slug 인지 확인한다
async function slugOwners(): Promise<Map<string, string>> {
  const owners = new Map<string, string>();
  const names = await readdir(POSTS_DIR).catch(() => []);
  for (const name of names.filter((n) => n.endsWith(".json"))) {
    const post = JSON.parse(await readFile(path.join(POSTS_DIR, name), "utf8"));
    owners.set(post.slug, post.id);
  }
  return owners;
}

const git = (...args: string[]) =>
  execFileSync("git", args, { cwd: ROOT, encoding: "utf8" }).trim();

async function setStatus(
  notion: Client,
  page: PageObjectResponse,
  status: string,
  log: string,
  date?: string,
) {
  const statusType = page.properties.Status?.type === "status" ? "status" : "select";
  await notion.pages.update({
    page_id: page.id,
    properties: {
      Status: statusType === "status" ? { status: { name: status } } : { select: { name: status } },
      PublishLog: { rich_text: [{ text: { content: log.slice(0, 2000) } }] },
      ...(date ? { Date: { date: { start: date } } } : {}),
    },
  });
}

async function main() {
  const commit = process.argv.includes("--commit");
  const token = process.env.NOTION_TOKEN;
  const databaseId = process.env.NOTION_DATABASE_ID;
  if (!token || !databaseId) throw new Error("NOTION_TOKEN, NOTION_DATABASE_ID 환경 변수가 필요함");

  const notion = new Client({ auth: token });
  const database = await notion.databases.retrieve({ database_id: databaseId });
  const dataSourceId = "data_sources" in database ? database.data_sources[0]?.id : undefined;
  if (!dataSourceId) throw new Error("노션 DB에서 data source를 찾지 못함");

  const query = (type: "select" | "status") =>
    collectPaginatedAPI(notion.dataSources.query, {
      data_source_id: dataSourceId,
      filter: {
        or: [STATUS.publishRequest, STATUS.unpublishRequest].map((name) =>
          type === "select"
            ? { property: "Status", select: { equals: name } }
            : { property: "Status", status: { equals: name } },
        ),
      },
    });
  // Status 속성을 select 로 만들었는지 status 로 만들었는지 모르니 둘 다 시도한다
  const results = await query("select").catch(() => query("status"));
  const pages = results.filter(isFullPage);
  if (!pages.length) {
    console.log("처리할 글 없음");
    return;
  }

  const today = new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10); // KST
  const owners = await slugOwners();
  const done: { page: PageObjectResponse; status: string; log: string; date?: string }[] = [];
  const failed: { page: PageObjectResponse; log: string }[] = [];

  for (const page of pages) {
    const title = plain(page.properties.Title) || page.id;
    try {
      if (plain(page.properties.Status) === STATUS.unpublishRequest) {
        await unpublishPost(page.id);
        done.push({ page, status: STATUS.draft, log: `${today} 내림 완료` });
        console.log(`내림: ${title}`);
        continue;
      }
      const r = readMeta(page, today);
      if (!r.ok) throw new Error(r.reasons.join(", "));
      const owner = owners.get(r.meta.slug);
      if (owner && owner !== page.id) throw new Error(`Slug "${r.meta.slug}"를 다른 글이 이미 씀`);
      await publishPost(notion, r.meta);
      owners.set(r.meta.slug, page.id);
      const dateWasEmpty = !(page.properties.Date?.type === "date" && page.properties.Date.date);
      done.push({
        page,
        status: STATUS.published,
        log: `${today} 발행 완료`,
        date: dateWasEmpty ? r.meta.date : undefined,
      });
      console.log(`발행: ${title}`);
    } catch (e) {
      const log = `${today} 발행 실패: ${e instanceof Error ? e.message : String(e)}`;
      failed.push({ page, log });
      console.error(`실패: ${title} — ${log}`);
    }
  }

  if (!commit) {
    console.log("--commit 없이 실행함: 커밋과 노션 Status 갱신을 건너뜀");
    return;
  }

  // 실패는 파일 변경이 없으니 바로 기록한다
  for (const f of failed) await setStatus(notion, f.page, STATUS.failed, f.log);

  if (done.length) {
    git("add", "content", "public/images/posts");
    const changed = git("diff", "--cached", "--name-only");
    if (changed) {
      const titles = done.map(
        (d) =>
          `- ${plain(d.page.properties.Title)} (${d.status === STATUS.published ? "발행" : "내림"})`,
      );
      git("commit", "-m", `chore(content): 글 ${done.length}개 반영`, "-m", titles.join("\n"));
      git("pull", "--rebase", "origin", "main"); // 그사이 main 에 머지된 PR 이 있을 수 있다
      git("push", "origin", "HEAD:main");
    }
    for (const d of done) await setStatus(notion, d.page, d.status, d.log, d.date);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
