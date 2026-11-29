import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import type { StorageAdapter, StoredImageResult, UploadImageInput } from "./types";
import { sanitizeFolderSegment, validateImageUpload } from "./validation";

export class LocalStorageAdapter implements StorageAdapter {
  private readonly rootDir: string;
  private readonly maxBytes: number;

  constructor(uploadRootDir: string, maxBytes: number) {
    this.rootDir = path.resolve(process.cwd(), uploadRootDir);
    this.maxBytes = maxBytes;
  }

  async saveImage(input: UploadImageInput, folder = "products"): Promise<StoredImageResult> {
    const ext = validateImageUpload(input, this.maxBytes);

    const safeFolder = sanitizeFolderSegment(folder) || "products";
    const targetDir = path.resolve(this.rootDir, safeFolder);
    if (!targetDir.startsWith(this.rootDir)) {
      throw new Error("مسار حفظ غير صالح.");
    }

    await fs.mkdir(targetDir, { recursive: true });
    const filename = `${crypto.randomUUID()}${ext}`;
    const fullPath = path.join(targetDir, filename);
    await fs.writeFile(fullPath, input.buffer);

    const key = `${safeFolder}/${filename}`;
    return {
      key,
      url: `/api/media/${key}`,
    };
  }

  async deleteByUrls(urls: string[]): Promise<void> {
    for (const rawUrl of urls) {
      if (!rawUrl.startsWith("/api/media/")) continue;
      const relativeKey = rawUrl.slice("/api/media/".length);
      const diskPath = this.resolveDiskPath(relativeKey);
      if (!diskPath) continue;

      try {
        await fs.unlink(diskPath);
        // Clean up empty parent subfolder if inside products/ or seed/
        const parent = path.dirname(diskPath);
        if (parent !== this.rootDir && parent.startsWith(this.rootDir)) {
          const remaining = await fs.readdir(parent).catch(() => ["keep"]);
          if (remaining.length === 0) {
            await fs.rmdir(parent).catch(() => undefined);
          }
        }
      } catch (err) {
        if ((err as NodeJS.ErrnoException).code !== "ENOENT") {
          console.error("Failed to delete image file:", diskPath, err);
        }
      }
    }
  }

  resolveDiskPath(relativeKey: string): string | null {
    const cleaned = relativeKey.replace(/\\/g, "/").replace(/^\/+/, "");
    if (!cleaned || cleaned.includes("..")) return null;
    const resolved = path.resolve(this.rootDir, cleaned);
    if (!resolved.startsWith(this.rootDir + path.sep)) {
      return null;
    }
    return resolved;
  }
}
