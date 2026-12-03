BST Navigator — correction to local frozen Worker security test

Apply after bst-navigator-admission-frozen-hotfix.zip. Only scripts/check-worker-security.mjs is replaced. No production Worker, hashes, D1 schema, frontend or Cloudflare config changes.

Run from project root (PowerShell):
node cloudflare/scripts/check-frozen-backend.mjs
node scripts/check-admission-catalog.mjs
npm run test:security:worker -- --frozen

The previous test expected a successful Telegram message with an intentionally empty token. Frozen Worker returns 502 and concurrent retry 429; failed delivery deletes its OTP. Unregistered phone returns 409 in the original frozen Worker. The corrected test checks these behaviors, seeds a synthetic OTP only in the isolated D1, checks incorrect code, successful verification, session cookie, authenticated profile and replay rejection. No actual bot token should be entered.

The previous duplicate webhook response assertion belongs to another API version. The frozen Worker ignores group updates and returns {ok:true}; the test checks unauthorized webhook rejection and the group acknowledgement. This does not prove private-update deduplication. The older source-only assertions remain unchanged when --frozen is not passed. This correction does not implement anti-enumeration, private webhook deduplication, or test real Telegram message delivery. These limitations predate the school hotfix.

Do not deploy if the local test still fails. Full runtime testing was not available in the current Linux environment with the project's Windows dependencies. Syntax was checked. If the tests pass, review git diff and deploy with the existing frozen frontend configuration, not the outdated source Worker. Then perform a controlled real sign-in and application smoke test, including the separate admin panel.
