import { mkdir, readFile, realpath, writeFile } from 'node:fs/promises';
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { sealPreview } from '../src/utils/editorial-preview-crypto.mjs';

const [profilePath, avatarPath, passwordPath, ...extra] = process.argv.slice(2);
if (!profilePath || !avatarPath || !passwordPath || extra.length) {
  process.exitCode = 1;
  console.error('Uso: node scripts/create-editorial-preview.mjs <profilo.json> <avatar.webp> <password.txt fuori dal repo>');
} else {
  try {
    const root = await realpath(resolve(import.meta.dirname, '..'));
    const external = (path) => {
      const rel = relative(root, path);
      if (rel !== '..' && !rel.startsWith(`..${sep}`) && !isAbsolute(rel)) {
        throw new Error('I file in chiaro e la password devono restare fuori dal repository.');
      }
      return path;
    };
    const source = external(await realpath(profilePath));
    const image = external(await realpath(avatarPath));
    const secret = external(join(await realpath(dirname(resolve(passwordPath))), basename(passwordPath)));
    const publicRoot = join(root, 'public', 'anteprime', 'riservata');
    await mkdir(publicRoot, { recursive: true });
    if (await realpath(publicRoot) !== publicRoot) throw new Error('Destinazione non valida.');
    const { password, envelope } = await sealPreview(
      JSON.parse(await readFile(source, 'utf8')), await readFile(image),
    );
    await writeFile(secret, `${password}\n`, { flag: 'wx', mode: 0o600 });
    await writeFile(join(publicRoot, 'profilo.json'), `${JSON.stringify(envelope)}\n`, { flag: 'wx' });
    console.log('Payload cifrato creato. Password salvata solo nella destinazione esterna.');
  } catch {
    process.exitCode = 1;
    console.error('Generazione non riuscita. Controlla formato, percorsi esterni e che password e payload non esistano già.');
  }
}
