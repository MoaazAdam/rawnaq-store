export interface UploadImageInput {
  buffer: Buffer;
  mimeType: string;
  originalName: string;
}

export interface StoredImageResult {
  key: string;
  url: string;
}

/**
 * Storage abstraction layer.
 * Swap LocalStorageAdapter for an S3 / Cloudflare R2 / Cloudinary adapter
 * without changing application routes or database models.
 */
export interface StorageAdapter {
  saveImage(input: UploadImageInput, folder: string): Promise<StoredImageResult>;
  deleteByUrls(urls: string[]): Promise<void>;
  resolveDiskPath?(relativeKey: string): string | null;
}
