import { getServerSecurityConfig } from "@/lib/config";
import { CloudinaryStorageAdapter } from "./cloudinary-adapter";
import { LocalStorageAdapter } from "./local-adapter";
import type { StorageAdapter } from "./types";

let cachedAdapter: StorageAdapter | null = null;

export function getStorageAdapter(): StorageAdapter {
  if (cachedAdapter) return cachedAdapter;
  const cfg = getServerSecurityConfig();

  switch (cfg.storageDriver) {
    case "cloudinary":
      cachedAdapter = new CloudinaryStorageAdapter({
        cloudName: cfg.cloudinary.cloudName,
        apiKey: cfg.cloudinary.apiKey,
        apiSecret: cfg.cloudinary.apiSecret,
        maxBytes: cfg.maxUploadSizeBytes,
      });
      return cachedAdapter;
    case "local":
    default:
      cachedAdapter = new LocalStorageAdapter(cfg.localUploadDir, cfg.maxUploadSizeBytes);
      return cachedAdapter;
  }
}

export type { StorageAdapter, StoredImageResult, UploadImageInput } from "./types";
