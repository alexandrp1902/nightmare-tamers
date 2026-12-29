# Nightmare Tamers – approved integration candidate

This is a local code-only integration overlay, not a production release or a complete repository. The original game assets and JavaScript modules must be retained. No audio was downloaded or modified.

## Included
- Seven stable dream IDs, progression scaling and wave/party rules from the first patch.
- Boss-specific existing attacks plus shared radial safe-gap rays, fixed-aim cone, and 5-second marked zones; Ice King radius and directional wave revision.
- Approved art from mob atlas v8 and boss atlas v5, immutable asset manifest. Fifteen approved mob entries (Candy Thief is also in the boss set) and seven bosses. Actual renderer mappings for 14 ranged/elite types and seven bosses. Normal mobs and legacy back-facing art remain unchanged; front/side gaits use approved assets.
- Candy Thief as the bat-dream boss (same persisted dream ID), 3 candy attack patterns and visual warning shapes; old-client compatibility retains Dracula only when new art capability is absent.
- Existing skill-tree abilities and save semantics preserved. One-time explicit respec refunds paid ranks, preserves individual earned points/XP/level/inventory/wins, keeps legacy free starter spell, resets choices and slots. No migration has been applied to production.
- Fixed role propagation in the server mob constructor.

## Apply in order
Use a clean full authorized checkout and verify current HEAD. From repository root, run git apply --check then git apply for:
1. nightmare-progression-v1.patch
2. nightmare-boss-mechanics-v1.patch
3. nightmare-integration-v1.patch (binary, includes exact approved art)
4. nightmare-approved-mob-mechanics-v1.patch (actual approved ranged and elite attack mechanics)
5. nightmare-compatibility-regressions-v1.patch (legacy network tuple shape, original zombie subtype, revised exact balance assertions)

If existing changes overlap, stop and reconcile the base, do not force. Do not replace the repository with a code-only candidate. The full repository must retain boss-art.js, school-art.js, enemy-rig.js, enemy-image-art.js, mob-frame-art.js, gear-v2-data.js, ward-unique-map.js, gear-image-art.js, town-rig.js, town-layout-v3.js, holiday-town-assets.js, holiday-town-art.js, nightmare-music.js, nightmare-sfx.js, nightmare-audio.js and other original assets. No music changes.

## Verified locally
- Exact public repository HEAD b5d89498e61b059fca739a070974f7f74f5a53df patch application (targeted code/test files), exact art hashes, 700 actual server mob mints/network snapshots across seven themes, all seven boss mappings.
- 126 actual Canvas draw calls in focused offscreen rendering; not a full browser session with the complete game.
- 84 server shared boss-attack configurations, three candy variants × four party sizes; solo shared attack and Candy variants, safe-layout retry.
- Profiles, skills, HTTP/WebSocket tests; progression simulation and 35k solo checks.
- Synthetic migration: three characters, nine refunded paid points, preserved unrelated data, verified backup, repeat is no-op.
- Broad actual sparse checkout comparison: Python 43/44 after correct previous-checkout argument and real HTTP smoke backend; one pre-existing revival slow-duration assertion fails identically in baseline and candidate. Client non-browser suite 23/26; three matching baseline failures: absent Chromium for boss-gait-pixels, old Sasha mock missing projectileWallAt, old solo glacier assertion. The old ranged wire-format regression was fixed (legacy room tuple remains exactly five fields); slower zombie subtype retains its original +25 HP in both server and solo, independent of role. Old numeric boss/ranged assertions updated to the approved tier and party values without removing dodge/cover/geometry assertions. Original legacy solo test has same glacier assertion failure in base and candidate. All 12 original non-audio JS dependencies, 4 atlas images and 10 legacy mob frame files were fetched in the local QA checkout only. Browser smoke is blocked: the cloud Chromium executable is missing and the official Playwright headless download returned HTTP 403. Full browser game, all actual nightmare clears, actual multiplayer and full live rendering are unverified. Seven actual themed ranged attacks (solid triangular stinger, nose-spark then continuous mouth beam, venom, ember, football, plasma orb, chalk) with locked telegraph direction and actual collision; seven elite windups with directional strike, visible attack effects and preserved damage budget. Server and solo tests verify dodge, delayed hits, one-hit beam, legacy compatibility; actual native Canvas raster checks both orientations. Elite attacks share a bounded directional hit shape, with thematic slam/gas/ward visuals rather than inventing persistent debuffs. No approved art pixels changed.

## Deployment and respec
After clean full repository integration, run focused and full tests, then stage a private production-equivalent environment and perform genuine solo, mobile, multiplayer smoke tests including all new art and skills. Verify assets and version served. Commit/push only to the authorized repo/branch once credentials and branch workflow are established.

For respec during a maintenance window, stop the game server and any DB writers. Run a dry run first:
    python server/respec_migration.py /private/path/game.sqlite
Review counts (no per-player private details), retain a private pre-deploy database/code backup. Then:
    python server/respec_migration.py /private/path/game.sqlite --apply --backup /private/path/unique-pre-respec.sqlite --offline-confirmed
The backup is mode 0600 and integrity-checked. Migration uses a transaction and stable version marker, not login-triggered. Verify dry run returns already_applied, profile totals, and health, before reopening traffic. Do not upload the DB/backup. If release fails before reopening traffic, stop server, restore the verified full pre-respec database consistently (including WAL/SHM handling), rollback the code, and reverify. Once players have made new changes, do NOT blindly restore the whole backup: reconcile archived allocation records against current profiles to preserve later progress.

No production credentials or authenticated deployment access were available in the cloud candidate. No push, deployment, or production database mutation was attempted.
