import fs from "node:fs";
import path from "node:path";

/** The public source ZIP must never become a credential-export endpoint. */
const blockedDirectoryNames = new Set([
  ".git", "node_modules", "dist", ".next", ".cache", ".turbo",
  ".ssh", ".aws", ".secrets", ".credentials", ".config",
]);

const blockedExactFileNames = new Set([
  ".npmrc", ".pypirc", ".netrc", ".ds_store", "id_rsa", "id_ed25519",
  "credentials.json", "service-account.json",
]);

export function excludedFromPublicSourceZip(relativePath: string): boolean {
  const parts = relativePath.replace(/\\/g, "/").split("/").filter(Boolean);
  if (!parts.length || parts.some(part => part === "." || part === "..")) return true;
  if (parts.some(part => blockedDirectoryNames.has(part.toLowerCase()))) return true;
  const name = parts.at(-1)!.toLowerCase();
  if (blockedExactFileNames.has(name) || /^\.env(?:\.|$)/.test(name)) return true;
  if (/\.(?:pem|key|p12|pfx|jks|keystore|der|crt)$/.test(name)) return true;
  if (/^(?:id_rsa|id_dsa|id_ecdsa|id_ed25519)(?:\.pub)?$/.test(name)) return true;
  if (/(?:^|[-_.])(?:service-account|private-key|api-credentials)(?:[-_.]|$)/.test(name)) return true;
  return false;
}

/** Only project source and build inputs, never runtime data or symlinks. */
export function collectOwnerSourceFiles(root: string): string[] {
  const dirs = new Set(["client", "server", "shared", "drizzle", "scripts", "patches", "docs", "tests", "test", ".github"]);
  const rootFiles = /^(?:package\.json|pnpm-lock\.yaml|package-lock\.json|yarn\.lock|(?:vite|vitest|drizzle|tailwind|postcss|tsconfig|eslint|prettier)[.\w-]*\.(?:json|ts|js|mjs|cjs)|(?:README|LICENSE|CHANGELOG)(?:\.[\w-]+)?|Dockerfile|render\.ya?ml|\.gitignore|\.dockerignore|\.prettierignore)$/i;
  const blocked = /(?:^|\/)(?:private-exports|uploads|storage|\.aistudio|\.manus-logs|coverage|logs|tmp|temp|__pycache__|secrets|credentials)(?:\/|$)/i;
  const files: string[] = [];
  const visit = (relative: string) => {
    if (excludedFromPublicSourceZip(relative) || blocked.test(relative)) return;
    const full = path.join(root, relative);
    const stat = fs.lstatSync(full);
    if (stat.isSymbolicLink()) return;
    if (stat.isDirectory()) {
      for (const name of fs.readdirSync(full)) visit(relative + "/" + name);
    } else if (stat.isFile() && /\.(?:ts|tsx|js|jsx|mjs|cjs|json|css|scss|html|svg|png|jpe?g|webp|ico|woff2?|ttf|mp3|wav|md|txt|sql|py|sh|ya?ml|se1|wasm)$/i.test(relative) && !/(?:password|secret|credential|token|service.account|private.key)/i.test(path.basename(relative))) {
      files.push(relative);
    }
  };
  for (const name of fs.readdirSync(root)) {
    if (dirs.has(name)) visit(name);
    else if (rootFiles.test(name) && !excludedFromPublicSourceZip(name) && fs.lstatSync(path.join(root,name)).isFile()) files.push(name);
  }
  return files.sort();
}
