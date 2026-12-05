import { promises as fs } from "fs";
import path from "path";
import { get, put } from "@vercel/blob";
import type { ActiveTest, StudentSubmission } from "@/types/quiz";

const DATA_DIR = path.join(process.cwd(), "data");
const ACTIVE_TEST_PATH = path.join(DATA_DIR, "active-test.json");
const SUBMISSIONS_PATH = path.join(DATA_DIR, "submissions.json");

const ACTIVE_TEST_BLOB_KEY = "iiec-data/active-test.json";
const SUBMISSIONS_BLOB_KEY = "iiec-data/submissions.json";

function useVercelBlob(): boolean {
  return Boolean(
    process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID
  );
}

async function ensureDataDir() {
  await fs.mkdir(DATA_DIR, { recursive: true });
}

async function readBlobJson<T>(pathname: string): Promise<T | null> {
  try {
    const result = await get(pathname, {
      access: "private",
      useCache: false,
    });
    if (!result || result.statusCode !== 200 || !result.stream) {
      return null;
    }
    const text = await new Response(result.stream).text();
    return JSON.parse(text) as T;
  } catch (err) {
    console.error(`Vercel Blob read error (${pathname}):`, err);
    return null;
  }
}

async function writeBlobJson(pathname: string, data: unknown): Promise<void> {
  await put(pathname, JSON.stringify(data, null, 2), {
    access: "private",
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: "application/json",
  });
}

async function readLocalActiveTest(): Promise<ActiveTest | null> {
  try {
    const raw = await fs.readFile(ACTIVE_TEST_PATH, "utf-8");
    return JSON.parse(raw) as ActiveTest;
  } catch (err: unknown) {
    if ((err as NodeJS.ErrnoException)?.code === "ENOENT") {
      return null;
    }
    throw err;
  }
}

export async function readActiveTest(): Promise<ActiveTest | null> {
  if (useVercelBlob()) {
    const fromBlob = await readBlobJson<ActiveTest>(ACTIVE_TEST_BLOB_KEY);
    if (fromBlob) return fromBlob;
    // Fallback to bundled initial question bank on first boot
    return readLocalActiveTest();
  }
  return readLocalActiveTest();
}

export async function writeActiveTest(test: ActiveTest): Promise<void> {
  if (useVercelBlob()) {
    await writeBlobJson(ACTIVE_TEST_BLOB_KEY, test);
    return;
  }
  await ensureDataDir();
  await fs.writeFile(ACTIVE_TEST_PATH, JSON.stringify(test, null, 2), "utf-8");
}

export async function readSubmissions(): Promise<StudentSubmission[]> {
  if (useVercelBlob()) {
    const fromBlob = await readBlobJson<StudentSubmission[]>(
      SUBMISSIONS_BLOB_KEY
    );
    return Array.isArray(fromBlob) ? fromBlob : [];
  }

  try {
    const raw = await fs.readFile(SUBMISSIONS_PATH, "utf-8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StudentSubmission[]) : [];
  } catch (err: unknown) {
    if ((err as NodeJS.ErrnoException)?.code === "ENOENT") {
      return [];
    }
    throw err;
  }
}

export async function appendSubmission(
  submission: StudentSubmission
): Promise<StudentSubmission[]> {
  const existing = await readSubmissions();
  const updated = [submission, ...existing];

  if (useVercelBlob()) {
    await writeBlobJson(SUBMISSIONS_BLOB_KEY, updated);
    return updated;
  }

  await ensureDataDir();
  await fs.writeFile(
    SUBMISSIONS_PATH,
    JSON.stringify(updated, null, 2),
    "utf-8"
  );
  return updated;
}
