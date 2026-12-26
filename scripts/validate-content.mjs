#!/usr/bin/env node
/**
 * Validates the built-in baseline seed content pack with the same validator the
 * app uses (src/content/pack.ts), loaded through Vite's SSR module loader.
 * Exits non-zero if any rule is malformed or uses an unregistered transform.
 */
import { createServer } from 'vite';

const server = await createServer({
  server: { middlewareMode: true },
  appType: 'custom',
  logLevel: 'silent',
});

let exitCode = 0;
try {
  const { getBuiltInSeedPack, validateBuiltInSeedPack, PUBLIC_PACK_MAX_BYTES } = await server.ssrLoadModule('/src/content/pack.ts');
  const pack = getBuiltInSeedPack();
  const result = validateBuiltInSeedPack();
  const bytes = Buffer.byteLength(JSON.stringify(pack), 'utf8');

  console.log(`Axiom content pack "${pack.packId}" (${pack.rules.length} rules, ${bytes} bytes / ${PUBLIC_PACK_MAX_BYTES} byte limit)`);
  console.log(`Review status: math=${pack.review.math}, pedagogy=${pack.review.pedagogy} — not eligible as a public reviewed pack yet`);
  for (const warning of result.warnings.slice(0, 3)) console.log(`  note: ${warning}`);
  if (result.warnings.length > 3) console.log(`  ... ${result.warnings.length - 3} more review-pending rules`);

  if (result.valid) {
    console.log('Content pack structure: VALID');
  } else {
    console.error('Content pack structure: INVALID');
    for (const error of result.errors) console.error(`  error: ${error}`);
    exitCode = 1;
  }
} catch (err) {
  console.error(err);
  exitCode = 1;
} finally {
  await server.close();
}

process.exit(exitCode);
