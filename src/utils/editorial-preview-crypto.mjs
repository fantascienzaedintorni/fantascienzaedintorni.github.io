const encoder = new TextEncoder();
const context = encoder.encode('fed/editorial-preview/v1');

function encode(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 8192) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  }
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

function decode(value) {
  if (typeof value !== 'string' || !/^[A-Za-z0-9_-]+$/.test(value)) {
    throw new Error('Dati di anteprima non validi.');
  }
  return Uint8Array.from(atob(value.replaceAll('-', '+').replaceAll('_', '/')), (char) => char.charCodeAt(0));
}

function validateProfile({ name, role, bio, paragraphs }) {
  const hasText = (value) => typeof value === 'string' && value.trim().length > 0;
  if (![name, role, bio].every(hasText) ||
      !Array.isArray(paragraphs) || paragraphs.length === 0 || !paragraphs.every(hasText)) {
    throw new Error('Profilo di anteprima non valido.');
  }
  return { name, role, bio, paragraphs };
}

function validateAvatar(bytes) {
  const decoder = new TextDecoder();
  if (bytes.length < 20 || bytes.length > 8 * 1024 * 1024 ||
      decoder.decode(bytes.subarray(0, 4)) !== 'RIFF' ||
      decoder.decode(bytes.subarray(8, 12)) !== 'WEBP') {
    throw new Error('Avatar WebP non valido.');
  }
}

export async function sealPreview(profile, avatar) {
  validateAvatar(avatar);
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await crypto.subtle.importKey('raw', bytes, 'AES-GCM', false, ['encrypt']);
  const payload = encoder.encode(JSON.stringify({ ...validateProfile(profile), avatar: encode(avatar) }));
  const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: context }, key, payload);
  return {
    password: encode(bytes),
    envelope: { version: 1, iv: encode(iv), ciphertext: encode(new Uint8Array(ciphertext)) },
  };
}

export async function openPreview(envelope, password) {
  const bytes = decode(password);
  if (bytes.length !== 32 || encode(bytes) !== password ||
      envelope.version !== 1 || typeof envelope.ciphertext !== 'string' ||
      envelope.ciphertext.length > 16 * 1024 * 1024) {
    throw new Error('Dati di anteprima non validi.');
  }
  const iv = decode(envelope.iv);
  if (iv.length !== 12) throw new Error('Dati di anteprima non validi.');
  const key = await crypto.subtle.importKey('raw', bytes, 'AES-GCM', false, ['decrypt']);
  const plaintext = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv, additionalData: context }, key, decode(envelope.ciphertext),
  );
  const data = JSON.parse(new TextDecoder().decode(plaintext));
  const avatar = decode(data.avatar);
  validateAvatar(avatar);
  return { ...validateProfile(data), avatar };
}
