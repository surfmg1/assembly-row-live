// Personal offline copy: the game plus the player's own songs in a folder. Never commit or publish the result.
// node tools/offline.mjs <songs folder> <tracks.json> <out folder>
import { copyFileSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
const [songs, list, out] = process.argv.slice(2), T = JSON.parse(readFileSync(list, 'utf8')); rmSync(out, { recursive: true, force: true }); mkdirSync(out + '/music', { recursive: true });
for (const t of T) copyFileSync(`${songs}/${t.file}`, `${out}/music/${t.file}`);
writeFileSync(out + '/music/playlist.js', 'window.SHRED_MUSIC = ' + JSON.stringify(T.map(t => ({ file: 'music/' + t.file, title: t.title, artist: t.artist, length: t.len })), null, 1) + ';\n');
const h = readFileSync('dist/index.html', 'utf8'), at = h.indexOf('<!-- Three.js'); if (at < 0) throw new Error('marker'); writeFileSync(out + '/Play.html', h.slice(0, at) + '<script src="music/playlist.js"></script>\n' + h.slice(at));
writeFileSync(out + '/READ ME.txt', `ASSEMBLY ROW SHRED\n\n1. Plug the monitor into the LEFT USB-C port of the MacBook Neo.\n2. Controller: hold Create + PS until the light bar flashes, then System Settings > Bluetooth > Connect. A USB-C cable works too.\n3. Open Play.html with Chrome (right click > Open With > Google Chrome). Drag the window to the monitor and press F for full screen.\n4. Press any button on the controller.\n\nYour 20 songs are in the music folder next to the game and play by themselves. Keep the folder together.\n`);
console.log(out);
