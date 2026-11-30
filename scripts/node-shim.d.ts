// Minimal Node typings for the scripts (the project does not depend on @types/node).
declare module 'node:fs' {
  export function writeFileSync(path: string | URL, data: string): void;
}
declare module 'node:fs' {
  export function mkdirSync(path: string | URL, opts?: { recursive?: boolean }): void;
  export function rmSync(path: string | URL, opts?: { recursive?: boolean; force?: boolean }): void;
}
