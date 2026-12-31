# Poupy Home
The existing website now loads home.js and home.css instead of the original individual pet script.
The old scripts, artwork, saved records and casino balance are retained; the new pet uses its own wallet and schema.

- In couple mode the scope is the story; in solo mode it is the authenticated account.
- On first access the server uses the best saved pet for the story (level then XP, then update time), or the user's saved pet in solo mode. Original records are not overwritten. Old stars seed the new game wallet; individual pet balances are not casino funds.
- Each mutation runs in a single locked database transaction and has a unique idempotency token. The server validates inventory, ownership, energy, cooldown, membership, rewards and game tickets. The browser receives real-time updates with a periodic synchronization fallback. Cached state and a durable pending-action queue are scoped to both the actor and story.
- The client supports nine mini-games; scores are bounded on the server but skill-based proofs are not server simulated. Pair play is presently a shared cooperative challenge rather than an independent synchronous head-to-head game. Care alerts are in-app/browser while the site is running, not closed-app push.
- Migration files are the two additive Supabase migrations, already applied on the site's DB. They are included for reproducibility; do not reapply blindly.
- Test fixture uses mock data only. From repository root: `python -m http.server 8765`, then in a separate terminal `python -m pip install playwright && python -m playwright install chromium && python poupy-v4/tests/test.py`. The fixture verifies 360, 390, 768 and 1366px layouts, food, purchases, room switching, furniture positioning, and game completion. To use a preinstalled browser binary, set CHROMIUM_PATH.
- Server checks performed within deliberately rolled-back transactions: shared and solo state, unauthorized access, duplicate action, atomic food usage, furniture coordinates, food habits, game completion, daily reward and RLS separation. No test data was persisted.
- For rollback, revert the deployment commit; the original pet and its old database records remain available. The new database state is additive and can be left intact.
