// The storage adapter (CLAUDE.md invariant 10). Get it with storage(); never call Cloudinary anywhere else.
import "server-only";
import path from "node:path";
import { env, type Env } from "../env";
import { cloudinaryStorage } from "./cloudinary";
import { localDiskStorage, type LocalDiskStorage } from "./local-disk";
import type { Storage } from "./types";

export { MAX_UPLOAD_BYTES, StorageError, type Storage, type StoredPhoto } from "./types";

type StorageEnv = Pick<Env, "CLOUDINARY_URL" | "CLOUDINARY_FOLDER">;

const localDisk = (folder: string) =>
  localDiskStorage({ root: path.join(/* turbopackIgnore: true */ process.cwd(), "uploads"), folder });

/** Cloudinary when CLOUDINARY_URL is set, otherwise local disk (tests and CI). */
export function createStorage({ CLOUDINARY_URL, CLOUDINARY_FOLDER }: StorageEnv): Storage {
  return CLOUDINARY_URL
    ? cloudinaryStorage({ url: CLOUDINARY_URL, folder: CLOUDINARY_FOLDER })
    : localDisk(CLOUDINARY_FOLDER);
}

let cached: Storage | undefined;

export function storage(): Storage {
  cached ??= createStorage(env());
  return cached;
}

/** For the local file route: null when there is no such file, or when photos are on Cloudinary. */
export async function readLocalUpload(key: string): ReturnType<LocalDiskStorage["read"]> {
  if (env().CLOUDINARY_URL) return null;
  return localDisk(env().CLOUDINARY_FOLDER).read(key);
}
