import crypto from "node:crypto";
import type { StorageAdapter, StoredImageResult, UploadImageInput } from "./types";
import { sanitizeFolderSegment, validateImageUpload } from "./validation";

export interface CloudinaryConfig {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
  maxBytes: number;
}

/**
 * Signs Cloudinary REST API parameters using SHA-1 as required by Cloudinary's upload/destroy endpoints.
 */
function signCloudinaryParams(params: Record<string, string>, apiSecret: string): string {
  const serialized = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join("&");

  return crypto
    .createHash("sha1")
    .update(`${serialized}${apiSecret}`)
    .digest("hex");
}

function extractPublicIdFromUrl(rawUrl: string, cloudName: string): string | null {
  try {
    const url = new URL(rawUrl);
    if (url.hostname !== "res.cloudinary.com") return null;

    const prefix = `/${cloudName}/image/upload/`;
    if (!url.pathname.startsWith(prefix)) return null;

    let remainder = url.pathname.slice(prefix.length);
    // Strip optional version segment (e.g. v1732790000/)
    remainder = remainder.replace(/^v\d+\//, "");
    // Strip file extension to get Cloudinary public_id
    remainder = remainder.replace(/\.[a-zA-Z0-9]+$/, "");
    return remainder || null;
  } catch {
    return null;
  }
}

export class CloudinaryStorageAdapter implements StorageAdapter {
  private readonly cloudName: string;
  private readonly apiKey: string;
  private readonly apiSecret: string;
  private readonly maxBytes: number;

  constructor(config: CloudinaryConfig) {
    if (!config.cloudName || !config.apiKey || !config.apiSecret) {
      throw new Error("إعدادات Cloudinary غير مكتملة. تأكد من CLOUDINARY_CLOUD_NAME و API_KEY و API_SECRET.");
    }
    this.cloudName = config.cloudName;
    this.apiKey = config.apiKey;
    this.apiSecret = config.apiSecret;
    this.maxBytes = config.maxBytes;
  }

  async saveImage(input: UploadImageInput, folder = "products"): Promise<StoredImageResult> {
    const ext = validateImageUpload(input, this.maxBytes);
    const safeFolder = sanitizeFolderSegment(folder) || "products";
    const cloudFolder = `tasaheel/${safeFolder}`;
    const publicId = crypto.randomUUID();
    const timestamp = String(Math.floor(Date.now() / 1000));

    const signature = signCloudinaryParams(
      {
        folder: cloudFolder,
        public_id: publicId,
        timestamp,
      },
      this.apiSecret
    );

    const formData = new FormData();
    const blob = new Blob([new Uint8Array(input.buffer)], { type: input.mimeType });
    formData.append("file", blob, `${publicId}${ext}`);
    formData.append("api_key", this.apiKey);
    formData.append("timestamp", timestamp);
    formData.append("folder", cloudFolder);
    formData.append("public_id", publicId);
    formData.append("signature", signature);

    const endpoint = `https://api.cloudinary.com/v1_1/${this.cloudName}/image/upload`;
    const response = await fetch(endpoint, {
      method: "POST",
      body: formData,
    });

    const data = (await response.json().catch(() => null)) as
      | { secure_url?: string; public_id?: string; error?: { message?: string } }
      | null;

    if (!response.ok || !data?.secure_url || !data?.public_id) {
      const reason = data?.error?.message || `HTTP ${response.status}`;
      throw new Error(`فشل رفع الصورة إلى Cloudinary: ${reason}`);
    }

    return {
      key: data.public_id,
      url: data.secure_url,
    };
  }

  async deleteByUrls(urls: string[]): Promise<void> {
    for (const rawUrl of urls) {
      const publicId = extractPublicIdFromUrl(rawUrl, this.cloudName);
      if (!publicId) continue;

      const timestamp = String(Math.floor(Date.now() / 1000));
      const signature = signCloudinaryParams(
        {
          public_id: publicId,
          timestamp,
        },
        this.apiSecret
      );

      const formData = new FormData();
      formData.append("public_id", publicId);
      formData.append("api_key", this.apiKey);
      formData.append("timestamp", timestamp);
      formData.append("signature", signature);

      try {
        const endpoint = `https://api.cloudinary.com/v1_1/${this.cloudName}/image/destroy`;
        await fetch(endpoint, {
          method: "POST",
          body: formData,
        });
      } catch (err) {
        console.error("Failed to delete Cloudinary image:", publicId, err);
      }
    }
  }
}
