import { del } from "@vercel/blob";

export async function deleteBlobObject(pathnameOrUrl: string): Promise<void> {
  await del(pathnameOrUrl);
}
