// without the role (src/lib/account/admin.ts) these answer like a missing page; not linked, not indexed
export const PRIVATE_PATH = /^\/(admin|tracker|leaks|users)(\/|$)/
// owner only
export const OWNER_PATH = /^\/users(\/|$)/
