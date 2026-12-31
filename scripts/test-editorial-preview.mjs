import assert from 'node:assert/strict';
import { test } from 'node:test';
import { openPreview, sealPreview } from '../src/utils/editorial-preview-crypto.mjs';

// Synthetic text and a 1px WebP, independent of production data and credentials.
const profile = { name: 'Test', role: 'Ruolo', bio: 'Sintesi', paragraphs: ['Testo di prova.'] };
const avatar = Uint8Array.from(Buffer.from('UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEAAUAmJaQAA3AA/v89WAAAAA==', 'base64'));

await test('decifra insieme testo e avatar con la password generata', async () => {
  const { envelope, password } = await sealPreview(profile, avatar);
  assert.match(password, /^[A-Za-z0-9_-]{43}$/);
  assert.deepEqual(await openPreview(envelope, password), { ...profile, avatar });
});

await test('rifiuta una password errata e un payload manomesso', async () => {
  const { envelope, password } = await sealPreview(profile, avatar);
  const different = await sealPreview(profile, avatar);
  assert.notEqual(password, different.password);
  assert.notEqual(envelope.iv, different.envelope.iv);
  await assert.rejects(openPreview(envelope, different.password));
  const bytes = Buffer.from(envelope.ciphertext, 'base64url');
  bytes[0] ^= 1;
  await assert.rejects(openPreview({ ...envelope, ciphertext: bytes.toString('base64url') }, password));
});
