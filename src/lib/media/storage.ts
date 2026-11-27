import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { env } from "@/lib/env";

/** Storage abstraction. Only the local filesystem adapter is implemented (by design). */
export interface StorageAdapter {
  put(key: string, data: Buffer): Promise<void>;
  delete(key: string): Promise<void>;
  read(key: string): Promise<Buffer>;
  exists(key: string): Promise<boolean>;
  publicUrl(key: string): string;
}

/** Storage keys are relative POSIX paths made only of safe segments. */
const KEY_RE = /^[a-z0-9][a-z0-9-]*(\/[a-z0-9][a-z0-9-]*)*\/[a-z0-9][a-z0-9-]*\.(webp|avif)$/;

export function isValidStorageKey(key: string): boolean {
  return key.length <= 300 && KEY_RE.test(key) && !key.includes("..");
}

export class LocalStorageAdapter implements StorageAdapter {
  constructor(
    private readonly root: string,
    private readonly publicBase: string,
  ) {}

  /** Resolves a key inside the upload root, refusing anything that escapes it. */
  resolve(key: string): string {
    if (!isValidStorageKey(key)) throw new Error("Invalid storage key");
    const root = path.resolve(this.root);
    const full = path.resolve(root, ...key.split("/"));
    if (full !== root && !full.startsWith(root + path.sep)) throw new Error("Path traversal blocked");
    return full;
  }

  async put(key: string, data: Buffer): Promise<void> {
    const full = this.resolve(key);
    await fs.mkdir(path.dirname(full), { recursive: true, mode: 0o755 });
    // Atomic write: write a temp file next to the target then rename.
    const tmp = `${full}.${randomUUID()}.tmp`;
    await fs.writeFile(tmp, data, { mode: 0o644, flag: "wx" });
    await fs.rename(tmp, full);
  }

  async delete(key: string): Promise<void> {
    try {
      await fs.unlink(this.resolve(key));
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== "ENOENT") throw err;
    }
  }

  async read(key: string): Promise<Buffer> {
    return fs.readFile(this.resolve(key));
  }

  async exists(key: string): Promise<boolean> {
    try {
      await fs.access(this.resolve(key));
      return true;
    } catch {
      return false;
    }
  }

  publicUrl(key: string): string {
    return `${this.publicBase.replace(/\/+$/, "")}/${key}`;
  }
}

let adapter: LocalStorageAdapter | null = null;

export function storage(): LocalStorageAdapter {
  if (!adapter) {
    const e = env();
    // turbopackIgnore keeps the build tracer from treating the upload directory as part of the app bundle.
    adapter = new LocalStorageAdapter(path.resolve(/* turbopackIgnore: true */ process.cwd(), e.UPLOAD_DIR), e.UPLOAD_PUBLIC_PATH);
  }
  return adapter;
}
