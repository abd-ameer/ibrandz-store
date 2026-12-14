// Cloudinary adapter (NFR-STOR-001, DEC-162). Uploads run on the server, so the API secret never reaches the
// browser. Credentials go with each call instead of into the SDK's global config.
import path from "node:path";
import { v2 as cloudinary, type UploadApiResponse } from "cloudinary";
import imageLoader from "./image-loader";
import { assertSafeKey, checkUpload, newKey, StorageError, type Storage } from "./types";

export function cloudinaryStorage({ url, folder }: { url: string; folder: string }): Storage {
  const parsed = new URL(url); // cloudinary://<api_key>:<api_secret>@<cloud_name>
  const credentials = {
    cloud_name: parsed.hostname,
    api_key: decodeURIComponent(parsed.username),
    api_secret: decodeURIComponent(parsed.password),
  };

  return {
    async put(key, bytes, contentType) {
      const { width, height } = checkUpload(key, bytes, contentType);
      const publicId = newKey(folder, key);
      const result = await new Promise<UploadApiResponse>((resolve, reject) => {
        cloudinary.uploader
          .upload_stream(
            {
              ...credentials,
              resource_type: "image",
              public_id: publicId,
              asset_folder: path.posix.dirname(publicId), // where the media library shows it
              overwrite: false,
            },
            (error, response) => {
              if (response) resolve(response);
              else reject(new StorageError(`Photo upload failed: ${error?.message ?? "no response"}`));
            },
          )
          .end(bytes);
      });
      return { key: result.public_id, width, height };
    },

    url(key, opts) {
      assertSafeKey(key);
      // v1 stops Cloudinary reading a folder name as part of the transformation.
      const src = `https://res.cloudinary.com/${credentials.cloud_name}/image/upload/f_auto,q_auto/v1/${key}`;
      return opts?.width ? imageLoader({ src, width: opts.width }) : src;
    },

    async delete(key) {
      assertSafeKey(key);
      const { result } = await cloudinary.uploader.destroy(key, {
        ...credentials,
        resource_type: "image",
        invalidate: true, // also drop copies cached on the CDN
      });
      if (result !== "ok" && result !== "not found") throw new StorageError(`Photo delete failed: ${result}`);
    },
  };
}
