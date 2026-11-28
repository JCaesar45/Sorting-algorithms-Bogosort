import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname } from "node:path";

export interface WaitlistEntry {
  email: string;
  joinedAt: string;
}

export class WaitlistStore {
  private entries: WaitlistEntry[] = [];
  private ready: Promise<void>;
  private writes: Promise<void> = Promise.resolve();

  constructor(private readonly file: string) {
    this.ready = this.load();
  }

  private async load(): Promise<void> {
    try {
      const parsed: unknown = JSON.parse(await readFile(this.file, "utf8"));
      if (Array.isArray(parsed)) this.entries = parsed as WaitlistEntry[];
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== "ENOENT") throw err;
    }
  }

  private persist(): Promise<void> {
    const snapshot = JSON.stringify(this.entries, null, 2);
    const next = this.writes.then(async () => {
      await mkdir(dirname(this.file), { recursive: true });
      const tmp = `${this.file}.tmp`;
      await writeFile(tmp, snapshot, "utf8");
      await rename(tmp, this.file);
    });
    this.writes = next.catch(() => undefined);
    return next;
  }

  async add(email: string): Promise<"added" | "exists"> {
    await this.ready;
    const key = email.toLowerCase();
    if (this.entries.some((e) => e.email === key)) return "exists";
    this.entries.push({ email: key, joinedAt: new Date().toISOString() });
    await this.persist();
    return "added";
  }

  async count(): Promise<number> {
    await this.ready;
    return this.entries.length;
  }
}
