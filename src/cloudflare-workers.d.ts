// The adapter provides this module at runtime (workerd); only `env` is typed because that is all
// the code reads. `readContactEnv` narrows the values, so `unknown` is enough.
declare module 'cloudflare:workers' {
  export const env: Record<string, unknown>;
}
