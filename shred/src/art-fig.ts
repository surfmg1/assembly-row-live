// Illustrated figures shared by stickers and boards. Unless noted each is drawn in a 512 x 512 box, centre 256, 256.
import { type C, P, alpha, at, clip, curve, dark, disc, ink, light, line, rect, rng } from './art-kit';

export const INK = '#1a1b2b';

function feather(c: C, len: number, w: number, col: string[], out: string, lw: number) {
  const p = new Path2D(`M0 0C${-w * .22} ${-len * .4} ${-w * .52} ${-len * .62} ${-w * .5} ${-len * .84}C${-w * .46} ${-len * 1.02} ${w * .46} ${-len * 1.02} ${w * .5} ${-len * .84}C${w * .52} ${-len * .62} ${w * .22} ${-len * .4} 0 0Z`);
  ink(c, p, col[0]);
  c.save(); c.clip(p);
  const band = (y: number, h: number, f: string) => { c.fillStyle = f; c.beginPath(); c.moveTo(-w, -len * y); c.quadraticCurveTo(0, -len * (y + .09), w, -len * y); c.lineTo(w, -len * (y + h)); c.quadraticCurveTo(0, -len * (y + h + .09), -w, -len * (y + h)); c.fill(); };
  band(.9, .2, col[3]); band(.79, .11, col[2]); band(.73, .06, col[3]); band(.46, .06, col[1]); band(.58, .06, col[1]);
  c.restore();
  line(c, `M0 0V${-len * .9}`, out, lw * .55); ink(c, p, null, out, lw);
}
/** Tom turkey in full display. */
export function turkey(c: C, o = INK, lw = 7) {
  const A = ['#8a4a24', '#b5733a', '#f3dfb4', '#4b2415'], B = ['#b9602a', '#e39a4a', '#f6e6c0', '#7a2c18'];
  const fan = (n: number, a0: number, len: number, w: number, col: string[]) => { for (let i = 0; i < n; i++) { at(c, 256, 318, -a0 + 2 * a0 * i / (n - 1), 1, () => feather(c, len, w, col, o, lw)); } at(c, 256, 318, 0, 1, () => feather(c, len, w, col, o, lw)); };
  fan(17, 1.92, 272, 74, A); fan(13, 1.62, 198, 66, B);
  // legs
  for (const s of [-1, 1]) at(c, 256, 0, 0, [s, 1], () => { line(c, 'M36 420V476M36 476L14 494M36 476L38 498M36 476L62 492', o, 24); line(c, 'M36 420V476M36 476L14 494M36 476L38 498M36 476L62 492', '#f0a03a', 11); });
  // wings
  for (const s of [-1, 1]) at(c, 256, 0, 0, [s, 1], () => { ink(c, 'M62 262C120 262 142 330 118 402C108 424 92 430 82 414C60 380 48 320 62 262Z', '#6b3a20', o, lw); line(c, 'M84 300C108 320 112 360 102 404M74 330C92 350 96 376 90 410', '#c98a4a', 6); });
  const body = P('M256 236C332 240 350 322 338 372C326 424 294 446 256 446C218 446 186 424 174 372C162 322 180 240 256 236Z');
  ink(c, body, '#4a2817');
  clip(c, body, () => { for (let r = 0; r < 7; r++) for (let i = -4; i <= 4; i++) { const x = 256 + (i + (r % 2) / 2) * 34, y = 450 - r * 30; disc(c, x, y, 21, r % 2 ? '#7a4526' : '#663720', '#2c170e', 4); c.beginPath(); c.arc(x, y, 14, .3, Math.PI - .3); c.strokeStyle = '#c98a4a'; c.lineWidth = 3.5; c.stroke(); } });
  ink(c, body, null, o, lw);
  line(c, 'M248 300Q244 344 252 378M258 302Q260 340 260 372', o, 9);     // beard
  // neck and head
  ink(c, 'M226 262C222 214 230 196 230 168C232 130 282 130 284 168C286 200 290 224 286 262C270 280 240 280 226 262Z', '#d8443a', o, lw);
  line(c, 'M238 226Q246 236 256 228Q266 236 276 226M236 246Q246 258 256 248Q266 258 278 246', '#8f1f22', 5);
  ink(c, 'M222 168C218 122 238 104 258 104C280 104 298 124 292 168C286 190 230 190 222 168Z', '#8fc3d8', o, lw);
  line(c, 'M236 128Q246 114 262 114', '#d9f0f6', 7);
  for (const s of [-1, 1]) { disc(c, 257 + s * 17, 146, 11, '#fff', o, 5); disc(c, 257 + s * 14, 148, 4.5, o); line(c, `M${257 + s * 33} 128L${257 + s * 8} 138`, o, 7); }
  ink(c, 'M240 164L257 156L274 164L257 192Z', '#f3b33c', o, 6);
  ink(c, 'M254 156C262 160 276 178 272 206C270 220 258 218 260 206C262 188 254 176 248 166Z', '#ee5a4a', o, 5);
}
/** Canada-style goose standing, facing left. */
export function goose(c: C, o = INK, lw = 8, honk = false) {
  for (const x of [262, 316]) { line(c, `M${x} 400V456M${x} 456H${x - 38}M${x} 456L${x - 30} 470`, o, 24); line(c, `M${x} 400V456M${x} 456H${x - 38}M${x} 456L${x - 30} 470`, '#e79a3c', 10); }
  const body = P('M172 300C190 240 262 224 330 238C392 250 442 268 486 268C476 312 446 330 430 344C410 396 346 424 276 418C208 412 152 372 172 300Z');
  ink(c, body, '#a88860');
  clip(c, body, () => {
    ink(c, 'M150 330C170 420 300 440 360 408C330 400 220 400 200 300Z', '#e9dcc4');
    ink(c, 'M392 360C440 350 470 320 500 262L420 330Z', '#f7f2e6');
    ink(c, 'M250 270C320 246 400 262 482 268C452 318 390 352 330 356C276 358 232 320 250 270Z', '#7a5c3c');
    line(c, 'M276 288C330 280 380 290 430 298M274 312C322 306 366 314 408 320M290 334C326 330 350 336 380 338', '#c9ab7c', 7);
  });
  ink(c, body, null, o, lw); ink(c, 'M250 270C320 246 400 262 482 268C452 318 390 352 330 356C276 358 232 320 250 270Z', null, o, lw * .7);
  const neck = honk ? P('M176 330C160 280 196 236 190 190C184 160 160 156 140 150L64 176C60 160 74 148 92 138L60 118C72 104 104 100 126 88C160 66 214 78 230 122C250 180 232 216 240 262C246 300 220 350 176 330Z') : P('M172 324C158 278 196 236 188 188C186 166 172 158 150 156L92 154C74 152 74 138 90 132L122 110C146 70 212 70 230 120C248 176 230 216 240 262C246 300 214 350 172 324Z');
  ink(c, neck, '#22232e', o, lw);
  line(c, 'M206 214C200 246 184 270 184 300', '#4b4e60', 7);
  ink(c, 'M150 156C158 136 172 122 196 116C206 134 204 158 186 172C172 170 166 158 150 156Z', '#f7f2e6', null);
  disc(c, 158, 112, 8, '#fff'); disc(c, 156, 112, 4.5, INK); if (!honk) line(c, 'M146 101H172', o, 6);
}
/** Lobster from above, pointing up. Drawn in a 512 x 900 box. */
export function lobster(c: C, o = INK, lw = 8, pal: [string, string, string, string] = ['#d6361f', '#ff7a48', '#8f1a18', '#ffd2a0'], lift = 0, segs = 6) {
  const [red, hi, lo, pale] = pal, B = (fn: () => void) => { for (const s of [-1, 1]) at(c, 256, 0, 0, [s, 1], fn); };
  B(() => { const d = lift ? `M20 262C64 ${150 - lift * .4} 0 ${90 - lift * .6} 24 ${-60 - lift}C34 ${-100 - lift} 90 ${-100 - lift} 128 ${-70 - lift}` : 'M20 262C40 170 20 90 74 -20C84 -40 108 -52 128 -44'; line(c, d, o, 13); line(c, d, hi, 5); });
  // walking legs
  B(() => { for (let i = 0; i < 4; i++) { const y = 366 + i * 32, d = `M56 ${y}C120 ${y - 26 + i * 8} 150 ${y - 16 + i * 14} 176 ${y + 20 + i * 24}L${186 - i * 6} ${y + 62 + i * 26}`; line(c, d, o, 25); line(c, d, i % 2 ? red : lo, 12); line(c, d, alpha(hi, .7), 4); } });
  // arms and claws
  B(() => {
    for (const [d, w] of [['M52 330C96 330 116 316 128 286', 44], [`M130 284C${140 + lift * .22} ${256 - lift * .3} 142 ${244 - lift * .6} 140 ${224 - lift}`, 48]] as [string, number][]) { line(c, d, o, w + 14); line(c, d, red, w); line(c, d, hi, w * .22); }
  });
  const claw = (big: boolean) => {
    const palm = big ? 'M112 226C62 190 56 118 86 66C96 46 104 24 122 4C132 30 136 48 134 70C142 86 156 84 158 66C166 40 184 28 196 20C214 66 222 128 206 176C194 212 158 238 112 226Z' : 'M116 226C76 194 74 128 96 74C104 46 116 16 140 -8C146 26 142 50 138 78C144 92 154 90 158 74C166 40 180 18 194 6C208 60 212 130 196 178C186 210 156 236 116 226Z';
    ink(c, palm, red, o, lw + 1);
    clip(c, palm, () => { ink(c, 'M150 240C200 200 200 100 188 30L240 20V240Z', lo); line(c, big ? 'M92 176C76 130 90 88 112 48' : 'M100 176C92 130 102 88 126 40', hi, 13); for (let i = 0; i < 6; i++) disc(c, 118 + (i % 3) * 20, 150 + (i >> 1) * 22, 4 + (i % 2) * 2, pale); });
    line(c, big ? 'M126 40L135 48M124 60L136 64M170 50L160 58' : 'M138 34L146 40M136 54L146 58M176 38L166 44', pale, 6);
    ink(c, palm, null, o, lw + 1);
  };
  at(c, 256, -lift, 0, [-1, 1], () => claw(true)); at(c, 256, -lift, 0, 1, () => claw(false));
  // tail fan
  for (const [a, l, w] of [[-1, 118, 56], [1, 118, 56], [-.52, 136, 58], [.52, 136, 58], [0, 146, 66]]) at(c, 256, 460 + segs * 40, a, 1, () => {
    const p = new Path2D(`M${-w * .25} 0C${-w * .7} ${l * .5} ${-w * .62} ${l} 0 ${l}C${w * .62} ${l} ${w * .7} ${l * .5} ${w * .25} 0Z`); ink(c, p, a ? red : hi, o, lw);
    c.save(); c.clip(p); for (let i = -4; i <= 4; i++) line(c, `M${i * 3} ${l * .3}L${i * 9} ${l}`, a ? lo : red, 3); c.restore();
  });
  // tail segments, last first so each overlaps the next
  for (let i = segs - 1; i >= 0; i--) { const y = 462 + i * 40, w = 88 - i * 39 / segs, p = `M${256 - w} ${y - 14}L${256 - w - 14} ${y + 44}C${256 - w * .5} ${y + 62} ${256 + w * .5} ${y + 62} ${256 + w + 14} ${y + 44}L${256 + w} ${y - 14}Z`;
    ink(c, p, red, o, lw); clip(c, p, () => { rect(c, 256 - w - 20, y + 32, w * 2 + 40, 40, lo); line(c, `M${256 - w * .62} ${y + 6}Q256 ${y + 22} ${256 + w * .62} ${y + 6}`, hi, 8); line(c, `M${256 - w * .8} ${y + 30}Q256 ${y + 48} ${256 + w * .8} ${y + 30}`, pale, 3); }); ink(c, p, null, o, lw); }
  // carapace
  const shell = P('M256 224C274 236 280 256 300 268C346 300 356 400 338 472C300 500 212 500 174 472C156 400 166 300 212 268C232 256 238 236 256 224Z');
  ink(c, shell, red);
  clip(c, shell, () => {
    ink(c, 'M300 250C330 330 326 430 280 500H380V250Z', lo); ink(c, 'M196 300C176 340 178 410 190 452C206 420 200 350 218 304Z', hi);
    line(c, 'M190 376C214 404 240 414 256 414C272 414 298 404 322 376', o, 7); line(c, 'M256 262V404', o, 5);
    const r = rng(9); for (let i = 0; i < 26; i++) disc(c, 200 + r() * 112, 300 + r() * 170, 2 + r() * 4, r() < .5 ? pale : lo);
  });
  ink(c, shell, null, o, lw + 1);
  B(() => { line(c, 'M30 270L46 244', o, 14); disc(c, 48, 240, 13, '#14141f', o, 4); disc(c, 45, 236, 4, '#fff'); });
}
/** Folding lawn chair with woven webbing. */
export function lawnChair(c: C, o = INK, lw = 7, web: [string, string] = ['#1f9aa0', '#f6efe0'], tube = '#d5dde3') {
  const pipe = (d: string, w = 15) => { line(c, d, o, w + lw * 1.7); line(c, d, tube, w); line(c, d, '#ffffff', w * .28); };
  pipe('M142 344L372 474'); pipe('M370 344L140 474'); pipe('M126 476H386', 13);
  pipe('M150 356V66Q150 44 172 44H340Q362 44 362 66V356');
  const weave = (x: number, y: number, w: number, h: number, nx: number, ny: number, skew: number) => {
    const X = (u: number, v: number) => x + w / 2 + (u - .5) * w * (1 + skew * v), Y = (v: number) => y + v * h, g = .1;
    const quad = (u0: number, u1: number, v0: number, v1: number, f: string) => { const p = new Path2D(); p.moveTo(X(u0, v0), Y(v0)); p.lineTo(X(u1, v0), Y(v0)); p.lineTo(X(u1, v1), Y(v1)); p.lineTo(X(u0, v1), Y(v1)); p.closePath(); ink(c, p, f, o, lw * .55); };
    for (let i = 0; i < nx; i++) quad((i + g) / nx, (i + 1 - g) / nx, 0, 1, web[i % 2]);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      if ((i + j) % 2) continue; quad((i - .06) / nx, (i + 1.06) / nx, (j + g) / ny, (j + 1 - g) / ny, j % 2 ? web[1] : web[0]);
    }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if (!((i + j) % 2)) { const f = j % 2 ? web[1] : web[0]; c.strokeStyle = alpha(dark(f, .5), .35); c.lineWidth = 2.5; for (const t of [.35, .65]) { const v = (j + t) / ny; c.beginPath(); c.moveTo(X((i + .05) / nx, v), Y(v)); c.lineTo(X((i + .95) / nx, v), Y(v)); c.stroke(); } }
  };
  weave(166, 62, 180, 206, 5, 6, 0); weave(158, 288, 196, 62, 5, 2, .28);
  pipe('M126 356H386');
  for (const s of [-1, 1]) at(c, 256, 0, 0, [s, 1], () => { pipe('M136 240L136 356', 13); ink(c, 'M88 222C104 210 146 214 158 226C166 236 160 250 146 252L106 250C88 248 80 234 88 222Z', '#f6efe0', o, lw); line(c, 'M104 226Q124 221 142 228', '#fff', 5); });
}
/** Plow truck head on, blade down. */
export function plow(c: C, o = INK, lw = 8, body = '#f0a81c', blade = '#f2641e') {
  const hi = light(body, .45), lo = dark(body, .32);
  for (const x of [92, 366]) { ink(c, `M${x} 330h54v110h-54Z`, '#25262f', o, lw); }
  ink(c, 'M96 246Q96 214 128 214H384Q416 214 416 246V390H96Z', body, o, lw);
  ink(c, 'M136 214L160 98Q164 84 180 84H332Q348 84 352 98L376 214Z', body, o, lw);
  ink(c, 'M156 206L176 114H336L356 206Z', '#2b4a66', o, lw * .8); clip(c, 'M156 206L176 114H336L356 206Z', () => { ink(c, 'M180 214L240 104H282L222 214Z', '#6fa6c4'); ink(c, 'M250 214L304 104H316L262 214Z', '#6fa6c4'); line(c, 'M256 208L206 158M330 208L286 162', o, 7); });
  line(c, 'M150 226H362', hi, 8);
  rect(c, 176, 262, 160, 70, '#23242e'); c.strokeStyle = '#8b93a0'; c.lineWidth = 7; for (let y = 274; y < 330; y += 14) { c.beginPath(); c.moveTo(184, y); c.lineTo(328, y); c.stroke(); } ink(c, 'M176 262h160v70h-160Z', null, o, lw * .8);
  for (const x of [132, 380]) { disc(c, x, 290, 27, '#fff3c0', o, lw); disc(c, x, 290, 15, '#ffffff'); }
  for (const s of [-1, 1]) at(c, 256, 0, 0, [s, 1], () => { ink(c, 'M128 150h36v58h-36Z', '#3a3c48', o, lw * .8); rect(c, 134, 157, 24, 44, '#a8c8d8'); line(c, 'M108 190H128', o, 9); });
  for (const x of [196, 256, 316]) { ink(c, `M${x - 17} 82V66Q${x - 17} 50 ${x} 50Q${x + 17} 50 ${x + 17} 66V82Z`, x === 256 ? '#ffd45a' : '#ff9a2a', o, lw * .8); line(c, `M${x - 7} 72V64`, '#fff', 5); }
  rect(c, 206, 340, 100, 60, lo);
  const b = P('M40 346Q256 312 472 346L490 446Q256 482 22 446Z'); ink(c, b, blade);
  clip(c, b, () => { for (let i = -2; i < 9; i++) ink(c, `M${i * 72} 500L${i * 72 + 70} 300H${i * 72 + 106}L${i * 72 + 36} 500Z`, INK); ink(c, 'M20 336Q256 300 492 336V366Q256 332 20 366Z', alpha('#ffffff', .35)); ink(c, 'M10 432Q256 466 502 432V500H10Z', '#c3cdd6'); line(c, 'M10 432Q256 466 502 432', o, 6); });
  ink(c, b, null, o, lw + 1);
  // rolling snow
  const s = curve([[8, 470], [30, 436], [64, 452], [92, 430], [130, 462], [176, 452], [214, 474], [256, 462], [300, 476], [340, 454], [386, 464], [420, 432], [452, 454], [484, 436], [506, 470], [470, 496], [256, 502], [40, 496]], true);
  ink(c, s, '#f6fbff', o, lw); line(c, 'M52 478H120M176 484H250M330 482H420', '#b9d2e4', 7);
}
export const sparkle = (c: C, x: number, y: number, r: number, col: string) => { c.fillStyle = col; c.beginPath(); c.moveTo(x, y - r); c.quadraticCurveTo(x + r * .12, y - r * .12, x + r, y); c.quadraticCurveTo(x + r * .12, y + r * .12, x, y + r); c.quadraticCurveTo(x - r * .12, y + r * .12, x - r, y); c.quadraticCurveTo(x - r * .12, y - r * .12, x, y - r); c.fill(); };
