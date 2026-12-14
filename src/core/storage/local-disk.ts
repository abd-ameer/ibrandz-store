// Local disk adapter, for tests and CI only (NFR-STOR-001). Files live under <repo>/uploads and are served by
// src/app/api/uploads. One size only: `width` is ignored.
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { assertSafeKey, checkUpload, newKey, PHOTO_TYPES, type Storage } from "./types";

export const LOCAL_URL_PREFIX = "/api/uploads/";

export interface LocalDiskStorage extends Storage {
  /** The file behind a key, or null if there is none. Throws StorageError for an unsafe key. */
  read(key: string): Promise<{ bytes: Buffer; contentType: string } | null>;
}

export function localDiskStorage({ root, folder }: { root: string; folder: string }): LocalDiskStorage {
  function filePath(key: string) {
    assertSafeKey(key);
    return path.join(/* turbopackIgnore: true */ root, key);
  }

  return {
    async put(key, bytes, contentType) {
      const { extension, width, height } = checkUpload(key, bytes, contentType);
      const stored = `${newKey(folder, key)}.${extension}`;
      const file = filePath(stored);
      await mkdir(path.dirname(file), { recursive: true });
      await writeFile(file, bytes, { flag: "wx" });
      return { key: stored, width, height };
    },

    url(key) {
      assertSafeKey(key);
      return `${LOCAL_URL_PREFIX}${key}`;
    },

    async delete(key) {
      await rm(filePath(key), { force: true });
    },

    async read(key) {
      const file = filePath(key);
      const extension = path.extname(key).slice(1);
      const contentType = Object.keys(PHOTO_TYPES).find((type) => PHOTO_TYPES[type] === extension);
      if (!contentType) return null;
      try {
        return { bytes: await readFile(file), contentType };
      } catch (error) {
        const code = (error as NodeJS.ErrnoException).code;
        if (code === "ENOENT" || code === "ENOTDIR" || code === "EISDIR") return null;
        throw error;
      }
    },
  };
}
