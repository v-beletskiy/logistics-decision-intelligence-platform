import { lstat } from "node:fs/promises";
import { join } from "node:path";

export async function assertRegularPath(root: string, path: string) {
  const parts = path.split("/");
  if (parts.some((part) => !part || part === "." || part === "..")) {
    throw new Error(`Expected a project-relative file path: ${path}`);
  }
  let current = root;
  for (const [index, part] of parts.entries()) {
    current = join(current, part);
    try {
      const info = await lstat(current);
      const isFile = index === parts.length - 1;
      if ((isFile && !info.isFile()) || (!isFile && !info.isDirectory())) {
        throw new Error(
          `The path must be a regular file in the checkout: ${path}`,
        );
      }
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return false;
      throw error;
    }
  }
  return true;
}
