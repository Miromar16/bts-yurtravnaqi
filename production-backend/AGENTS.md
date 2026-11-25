# Published backend workspace

Use this directory for changes to the backend currently deployed at soliqtexnikum.uz. The root cloudflare directory is a different, audited implementation; do not overwrite this recovered baseline with it wholesale.

Preserve the production contracts: phone-based student login, retired Telegram ticket consume (410), authenticated-only assessment questions, and admin/director service-token authentication. Treat security fixes in the root implementation as changes to port and test, not as already active here.

Read README-RU.md and SOURCE_PROVENANCE.json before edits. Run root commands prod:backend:generate, prod:backend:check, prod:backend:bundle and prod:backend:test as appropriate. Tests must use local temporary D1 and synthetic credentials. Never point fixture/seed commands at remote D1.

wrangler.local.json is local-only with a fake D1 identifier. It is not a deployment config. Before any requested production update, reconcile the current remote version, bindings and existing frontend assets, verify a fresh backup, and preserve all unrelated dashboard settings/secrets. Do not publish a stale frontend with a backend fix. No secrets, tokens, personal-data exports or generated clients belong in Git.
