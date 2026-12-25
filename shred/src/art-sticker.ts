// 24 die-cut stickers. Each figure is drawn in a 512 box; paintDieCut adds the white cut line.
import { type C, P, TAU, alpha, at, clip, curve, dark, disc, flake, grad, ink, layer, line, radial, rect, rng, star, text } from './art-kit';
import { INK, goose, lawnChair, lobster, plow, sparkle, turkey } from './art-fig';

const o = INK;
export const STICKER_ART: Record<string, (c: C) => void> = {
  flake(c) {
    disc(c, 256, 256, 214, grad(c, 0, 40, 0, 470, '#1d7f94', '#123a63'), o, 10); disc(c, 256, 256, 192, null, '#7fdbe4', 5);
    c.save(); c.beginPath(); c.arc(256, 256, 190, 0, TAU); c.clip(); flake(c, 256, 270, 168, '#0c2748', 22, 0); c.restore();
    flake(c, 256, 256, 166, '#ffffff', 17, 0); at(c, 256, 256, TAU / 12, 1, () => { for (let i = 0; i < 6; i++) { ink(c, 'M0 -84L10 -70L0 -52L-10 -70Z', '#f2a13c'); c.rotate(TAU / 6); } });
    at(c, 256, 256, 0, 1, () => ink(c, star(6, 40, 22), '#fff', '#1d7f94', 6));
  },
  cone(c) {
    const body = P('M222 74Q256 52 290 74L372 400H140Z');
    ink(c, 'M84 396H428Q446 396 446 414V440Q446 458 428 458H84Q66 458 66 440V414Q66 396 84 396Z', '#d14a12', o, 11); line(c, 'M88 416H330', '#ff9a5a', 9);
    ink(c, body, '#f2641e'); clip(c, body, () => { ink(c, 'M120 200H400V262H120ZM100 318H420V372H100Z', '#fff6e8'); ink(c, 'M300 40L400 420H330L280 40Z', alpha('#8a2a0a', .35)); ink(c, 'M232 80L170 400H198L246 80Z', alpha('#ffffff', .45)); }); ink(c, body, null, o, 11);
    for (const x of [220, 292]) { disc(c, x, 236, 21, '#fff', o, 7); disc(c, x + 5, 241, 9, o); disc(c, x + 2, 236, 3.5, '#fff'); } line(c, 'M202 204L236 212M310 204L276 212', o, 8);
    line(c, 'M232 292Q256 312 280 292', o, 9); ink(c, 'M150 74C180 34 330 34 362 74C368 92 340 90 330 86C300 70 214 70 184 86C168 94 146 92 150 74Z', '#f8fcff', o, 10);
  },
  coffee(c) {
    line(c, 'M306 20L282 130', o, 32); line(c, 'M306 20L282 130', '#f2641e', 18);
    const cup = P('M128 150H384L354 460Q352 480 332 480H180Q160 480 158 460Z'); ink(c, cup, '#eaf3f4');
    clip(c, cup, () => {
      rect(c, 100, 196, 320, 300, grad(c, 0, 196, 0, 480, '#c98c52', '#7a4622')); line(c, 'M100 204Q180 184 256 204T420 204', '#e9c79a', 14);
      for (const [x, y, a, s] of [[186, 232, .3, 62], [270, 222, -.2, 66], [336, 250, .4, 54], [226, 300, -.35, 58], [306, 312, .15, 60]]) at(c, x, y, a, 1, () => { ink(c, `M${-s / 2} ${-s / 2}h${s}v${s}h${-s}Z`, alpha('#eef8ff', .62), alpha('#ffffff', .9), 5); line(c, `M${-s * .28} ${s * .2}V${-s * .26}H${s * .1}`, '#ffffff', 6); });
      rect(c, 100, 356, 320, 78, '#1f8f94'); rect(c, 100, 356, 320, 9, '#f6efe0'); rect(c, 100, 425, 320, 9, '#f6efe0');
      ink(c, 'M150 140L174 490H202L182 140Z', alpha('#ffffff', .4));
    });
    flake(c, 256, 395, 27, '#fff', 13); ink(c, cup, null, o, 11);
    ink(c, 'M112 122Q112 106 128 106H384Q400 106 400 122V142Q400 156 384 156H128Q112 156 112 142Z', '#f8fbfb', o, 11); line(c, 'M130 122H300', '#cfdde0', 7);
  },
  pigeon(c) {
    for (const x of [236, 286]) { line(c, `M${x} 396V452M${x} 452H${x - 34}M${x} 452L${x + 20} 460`, o, 22); line(c, `M${x} 396V452M${x} 452H${x - 34}M${x} 452L${x + 20} 460`, '#e8627c', 9); }
    const b = P('M150 300C140 230 170 210 172 168C172 104 212 70 252 74C296 78 312 116 306 156C310 206 380 240 478 362C440 386 396 372 370 366C346 402 300 412 256 408C196 404 158 364 150 300Z');
    ink(c, b, '#8e9bb0');
    clip(c, b, () => { ink(c, 'M140 180C200 230 260 210 330 170L320 240C260 270 190 270 140 240Z', '#3f9a86'); ink(c, 'M140 222C200 270 270 250 330 216L336 262C260 300 190 290 140 270Z', '#8b5aa8'); ink(c, 'M400 320L500 350V420L370 400Z', '#5b657a'); });
    ink(c, 'M226 268C300 244 380 300 424 354C360 384 280 380 244 344C222 322 214 288 226 268Z', '#b8c3d2', o, 8); line(c, 'M300 272L330 370M346 296L372 366', '#454d60', 15);
    ink(c, b, null, o, 11);
    ink(c, 'M178 132L122 158Q116 168 128 172L178 174Z', '#2b2d3a', o, 8); disc(c, 176, 138, 13, '#fff', o, 6);
    disc(c, 226, 130, 25, '#ff9a2e', o, 7); disc(c, 220, 130, 11, o); line(c, 'M196 100L252 108', o, 11);
    ink(c, 'M170 92C186 44 280 30 304 96C262 84 214 84 170 92Z', '#1f8f94', o, 10); ink(c, 'M160 90Q236 70 312 92L310 116Q236 94 162 114Z', '#f2a13c', o, 9);
  },
  shovel(c) {
    at(c, 256, 256, .62, 1, () => {
      line(c, 'M0 -180V60', o, 44); line(c, 'M0 -180V60', '#c98a4a', 24); line(c, 'M-5 -170V50', '#f0c48a', 6);
      ink(c, 'M-62 -236H62Q78 -236 74 -220L52 -176Q46 -166 34 -166H-34Q-46 -166 -52 -176L-74 -220Q-78 -236 -62 -236ZM-38 -212L-26 -188H26L38 -212Z', '#f2641e', o, 10);
      const b = P('M-104 44Q-104 28 -88 28H88Q104 28 104 44V196Q104 236 60 236H-60Q-104 236 -104 196Z'); ink(c, b, '#2f86c8'); clip(c, b, () => { ink(c, 'M40 20H120V250H40Z', '#1d5f98'); line(c, 'M-70 60V190M-30 60V210M12 60V210M54 60V200', '#8fd0f4', 9); rect(c, -120, 206, 240, 40, '#d5dde3'); }); ink(c, b, null, o, 11);
      ink(c, curve([[-118, 150], [-96, 104], [-52, 116], [-20, 74], [30, 96], [66, 82], [96, 120], [120, 150], [96, 188], [30, 200], [-60, 196]], true), '#fafdff', o, 10); line(c, 'M-70 164Q-20 182 40 172', '#b9d2e4', 9);
    });
    sparkle(c, 206, 226, 30, '#8fd0f4'); sparkle(c, 342, 330, 26, '#f2a13c');
  },
  slice(c) {
    const s = P('M84 142C180 92 332 92 428 142L268 470Q256 488 244 470Z'); ink(c, s, '#f9c74a');
    clip(c, s, () => { ink(c, 'M340 110L262 480L460 140Z', '#eda52e'); for (const [x, y, r] of [[190, 206, 38], [310, 196, 40], [246, 300, 36], [262, 402, 24], [150, 160, 22]]) { disc(c, x, y, r, '#c8322b', '#8e1c1c', 7); disc(c, x - r * .25, y - r * .25, r * .3, '#ee6a50'); } for (const [x, y, a] of [[250, 236, .5], [200, 278, -.6], [326, 270, 1.1], [284, 350, .2]]) at(c, x, y, a, 1, () => ink(c, 'M-15 0Q0 -12 15 0Q0 12 -15 0Z', '#3f8a4a')); });
    ink(c, 'M118 188C116 224 134 226 132 254C130 278 152 280 152 250C152 226 160 230 168 214ZM344 312C342 346 352 350 350 372C350 388 366 386 366 368C368 340 372 300 384 236Z', '#f9c74a', o, 9);
    ink(c, s, null, o, 11); ink(c, 'M70 148C54 106 84 82 118 84C200 44 312 44 394 84C428 82 458 106 442 148C430 168 408 164 396 154C310 112 202 112 116 154C104 164 82 168 70 148Z', '#d98a3a', o, 11); line(c, 'M104 112C200 72 300 72 380 104', '#f6c07a', 11);
    line(c, 'M206 40Q192 22 206 4M262 34Q248 16 262 -2M318 40Q304 22 318 4', o, 9);
  },
  boot(c) {
    const b = P('M150 60H314V262C330 296 420 296 442 352Q452 392 440 410H150Q136 410 136 390V80Q136 60 150 60Z'); ink(c, b, '#f4c21f');
    clip(c, b, () => { ink(c, 'M246 40H330V270C350 300 420 300 450 360V320H470V0H246Z', '#d99a12'); ink(c, 'M160 50H186V400H160Z', '#ffe38a'); }); ink(c, b, null, o, 11);
    ink(c, 'M128 400H446Q458 400 458 416V440Q458 456 442 456H146Q128 456 128 438Z', '#26303f', o, 11); line(c, 'M160 428H420', '#5d6b80', 8);
    ink(c, 'M122 48H328Q340 48 340 62V92Q340 106 326 106H124Q112 106 112 92V62Q112 48 122 48Z', '#c8322b', o, 11); line(c, 'M130 70H300', '#ff8a70', 8);
    ink(c, 'M326 26C360 -4 392 22 382 58C372 88 394 104 384 130C374 156 350 146 352 122C354 98 330 84 326 58Z', '#eef3f6', o, 9); line(c, 'M336 44L372 36M340 64L378 66M352 90L380 96', '#1f8f94', 9);
    for (const [x, y, s] of [[100, 372, 1], [92, 446, .7], [470, 330, .8]]) at(c, x, y, 0, s, () => ink(c, 'M0 -40C24 -6 28 4 28 14A28 28 0 0 1 -28 14C-28 4 -24 -6 0 -40Z', '#4aa8e0', o, 9));
  },
  pine(c) {
    c.translate(18, 26); c.scale(.93, .93);
    ink(c, 'M226 400H286V486H226Z', '#7a4a2a', o, 11);
    const t = [[410, 186, 150], [312, 154, 130], [214, 122, 118], [128, 88, 100]];
    t.forEach(([y, w, h], i) => { const p = curve([[256, y - h - 14], [256 + w * .5, y - h * .4], [256 + w, y], [256 + w * .62, y + 10], [256 + w * .3, y + 2], [256, y + 18], [256 - w * .3, y + 2], [256 - w * .62, y + 10], [256 - w, y], [256 - w * .5, y - h * .4]], true, .12); ink(c, p, i % 2 ? '#2a8a58' : '#1f6f48', o, 11); c.save(); c.clip(p); ink(c, `M256 ${y - h - 20}L${256 + w * 1.1} ${y + 30}H256Z`, alpha('#0b3a2a', .35)); line(c, `M${256 - w * .7} ${y - 22}Q${256 - w * .2} ${y - 2} ${256 + w * .5} ${y - 26}`, '#fff3cf', 4); for (let k = 0; k < 5 - i; k++) { const u = (k + .5) / (5 - i) * 2 - 1; disc(c, 256 + u * w * .66, y - 18 - (1 - u * u) * 4, 11, ['#ffd45a', '#f2641e', '#7fdbe4'][(k + i) % 3], '#0f3a28', 4); } c.restore(); });
    at(c, 256, 36, 0, 1, () => ink(c, star(5, 38, 17), '#ffd45a', o, 9));
  },
  mitten(c) {
    at(c, 256, 256, -.14, 1, () => {
      const m = P('M-110 130V-70C-110 -170 80 -190 104 -60C108 -40 108 -10 106 20C130 -10 168 -34 192 -10C216 20 176 66 142 100C120 122 110 124 106 130Z'); ink(c, m, '#c8322b');
      clip(c, m, () => { for (let y = -170; y < 130; y += 60) { c.fillStyle = '#f6efe0'; for (let x = -130; x < 210; x += 40) { c.beginPath(); c.moveTo(x, y + 30); c.lineTo(x + 20, y + 8); c.lineTo(x + 40, y + 30); c.lineTo(x + 20, y + 52); c.fill(); } } rect(c, -130, -60, 360, 90, '#8e1c24'); flake(c, 0, -14, 40, '#f6efe0', 15); ink(c, 'M60 -200H240V140H100Z', alpha('#4a0a14', .28)); }); ink(c, m, null, o, 11);
      ink(c, 'M-122 116H118Q132 116 132 130V196Q132 210 118 210H-122Q-136 210 -136 196V130Q-136 116 -122 116Z', '#f6efe0', o, 11); for (let x = -108; x < 120; x += 26) line(c, `M${x} 134V192`, '#d3c4a4', 8);
    });
    line(c, 'M150 478C120 500 80 486 70 460', '#c8322b', 9);
  },
  chair(c) { ink(c, curve([[30, 440], [70, 404], [130, 420], [200, 396], [280, 412], [360, 398], [430, 418], [484, 444], [450, 488], [256, 500], [60, 486]], true), '#e6f2fa', o, 11); line(c, 'M80 462H200M300 474H420', '#a9c8dc', 8); at(c, 0, -14, 0, 1, () => lawnChair(c, o, 7, ['#f2641e', '#fff4e0'])); },
  rat(c) {
    line(c, 'M380 400C470 420 490 330 440 300C410 280 430 236 470 246', o, 28); line(c, 'M380 400C470 420 490 330 440 300C410 280 430 236 470 246', '#e79aa0', 13);
    const b = P('M132 430C108 330 170 248 250 250C340 250 408 330 396 430Z'); ink(c, b, '#8a8078', o, 11); clip(c, b, () => { disc(c, 256, 400, 74, '#d9cdbc', null, 0, 92); ink(c, 'M330 250C400 300 420 400 390 440H350C370 380 360 310 330 250Z', '#665d58'); });
    for (const x of [160, 330]) { disc(c, x, 104, 54, '#8a8078', o, 11); disc(c, x, 108, 32, '#e79aa0'); }
    ink(c, 'M120 190C116 120 180 84 246 84C312 84 376 120 372 190C368 250 306 270 280 288Q246 308 212 288C186 270 124 250 120 190Z', '#a1968c', o, 11); ink(c, 'M150 160Q170 114 230 104', null, '#cfc5b8', 10);
    for (const x of [194, 298]) { disc(c, x, 176, 24, '#fff', o, 8); disc(c, x + 3, 182, 12, o); disc(c, x, 176, 4, '#fff'); } ink(c, 'M228 252Q246 240 264 252Q262 274 246 278Q230 274 228 252Z', '#e8627c', o, 8);
    line(c, 'M200 256L132 244M200 270L138 280M292 256L360 244M292 270L354 280', o, 6);
    ink(c, 'M224 294H268V330Q246 338 224 330Z', '#fff8e8', o, 8); line(c, 'M246 296V330', o, 5);
    for (const x of [150, 306]) ink(c, `M${x} 416h64q16 24 0 40h-64q-16 -16 0 -40Z`, '#e79aa0', o, 9);
    ink(c, 'M176 366L330 344L318 426Q250 446 190 432Z', '#f9c74a', o, 9); ink(c, 'M170 350L332 330L334 356L176 380Z', '#d98a3a', o, 9); disc(c, 230, 396, 14, '#c8322b', '#8e1c1c', 4); disc(c, 284, 386, 14, '#c8322b', '#8e1c1c', 4);
    line(c, 'M172 402L200 396M172 416L198 412M342 384L316 388M342 400L318 402', o, 8);
  },
  decker(c) {
    const cols = ['#e9b44c', '#2f8f8a', '#d3563c'];
    ink(c, 'M100 92H412V470H100Z', '#f6efe0', o, 11);
    cols.forEach((f, i) => { const y = 100 + i * 122; rect(c, 106, y, 300, 114, f); c.fillStyle = alpha('#000000', .1); for (let k = 12; k < 114; k += 13) c.fillRect(106, y + k, 300, 3);
      ink(c, `M124 ${y + 20}H200V${y + 88}H124Z`, '#ffe29a', o, 7); line(c, `M162 ${y + 20}V${y + 88}M124 ${y + 52}H200`, o, 5);
      ink(c, `M240 ${y + 8}H396V${y + 114}H240Z`, dark(f, .5), o, 7); ink(c, `M290 ${y + 24}H346V${y + 114}H290Z`, i === 1 ? '#c8322b' : '#1f3557', o, 6); disc(c, 336, y + 72, 4, '#ffd45a');
      line(c, `M240 ${y + 76}H396M256 ${y + 78}V${y + 112}M276 ${y + 78}V${y + 112}M360 ${y + 78}V${y + 112}M380 ${y + 78}V${y + 112}`, '#fffaf0', 7); line(c, `M244 ${y + 6}V${y + 114}M392 ${y + 6}V${y + 114}`, '#fffaf0', 10);
      rect(c, 100, y + 108, 312, 12, '#fffaf0'); line(c, `M100 ${y + 120}H412`, o, 5); });
    ink(c, 'M76 64H436L420 104H92Z', '#4b3a34', o, 11); ink(c, curve([[70, 70], [90, 34], [150, 44], [220, 26], [300, 42], [370, 28], [430, 44], [446, 72], [400, 82], [330, 72], [250, 86], [160, 74], [110, 86]], true), '#fafdff', o, 10);
    ink(c, 'M330 34V-6H374V32', '#a4452f', o, 9); ink(c, curve([[70, 486], [96, 452], [170, 462], [240, 448], [330, 464], [400, 448], [444, 486], [256, 500]], true), '#fafdff', o, 10);
  },
  goose(c) { at(c, 0, 0, 0, 1, () => goose(c, o, 10)); ink(c, curve([[150, 470], [200, 456], [300, 462], [380, 454], [420, 474], [300, 488]], true), '#cfe7f4', o, 8); },
  turkey(c) { at(c, 256, 262, 0, .92, () => { c.translate(-256, -262); turkey(c, o, 9); }); },
  train(c) {
    const b = P('M112 120Q112 40 192 40H320Q400 40 400 120V400Q400 424 376 424H136Q112 424 112 400Z'); ink(c, b, '#e4e9ec');
    clip(c, b, () => { rect(c, 100, 270, 320, 66, '#f2701d'); rect(c, 100, 336, 320, 12, '#26303f'); ink(c, 'M340 30H420V440H340Z', alpha('#6b7a8a', .3)); }); ink(c, b, null, o, 11);
    ink(c, 'M178 68H334Q342 68 342 76V96Q342 104 334 104H178Q170 104 170 96V76Q170 68 178 68Z', '#17181d', o, 7); text(c, 'ROW', 256, 73, 26, 5, '#ffb02e', true);
    for (const d of ['M138 124H218V244H138Z', 'M294 124H374V244H294Z']) { ink(c, d, '#26445c', o, 9); clip(c, d, () => { ink(c, 'M130 250L200 110H230L160 250ZM290 250L360 110H374L304 250Z', '#6fa6c4'); }); } ink(c, 'M230 118H282V262H230Z', '#c3ccd2', o, 8); ink(c, 'M238 130H274V190H238Z', '#26445c', o, 5);
    for (const x of [158, 354]) { disc(c, x, 304, 20, '#fff6c8', o, 8); disc(c, x, 304, 9, '#fff'); } text(c, '78', 256, 286, 36, 8, '#fff6e8', true);
    ink(c, 'M150 372H362V410H150Z', '#3a4350', o, 8); ink(c, 'M224 386H288V446H224Z', '#26282e', o, 9); line(c, 'M96 470H416M150 446L110 494M362 446L402 494', o, 22); line(c, 'M96 470H416', '#8b93a0', 9);
    ink(c, curve([[108, 62], [150, 24], [220, 32], [290, 16], [360, 30], [404, 62], [350, 60], [300, 50], [220, 58], [160, 52]], true), '#fafdff', o, 9);
  },
  plow(c) { plow(c, o, 10); },
  bridge(c) {
    const f = P('M256 30C390 30 470 120 470 256S390 482 256 482S42 392 42 256S122 30 256 30Z'); ink(c, f, grad(c, 0, 30, 0, 480, '#16264f', '#5a3a78', '#f2784a'));
    clip(c, f, () => { disc(c, 356, 134, 40, '#ffe9b0'); const r = rng(5); for (let i = 0; i < 26; i++) disc(c, 50 + r() * 410, 40 + r() * 170, 1.5 + r() * 2.5, '#fff');
      for (let i = 0; i < 16; i++) { const x = 30 + i * 30, h = 40 + ((i * 37) % 60); rect(c, x, 372 - h, 26, h, '#2a1c4a'); for (let k = 0; k < 3; k++) if ((i + k) % 2) rect(c, x + 8, 380 - h + k * 16, 7, 8, '#ffd45a'); }
      for (let i = 1; i <= 9; i++) line(c, `M256 ${112 + i * 8}L${256 - i * 27} 372M256 ${112 + i * 8}L${256 + i * 27} 372`, '#eaf0ff', 4);
      rect(c, 20, 368, 480, 22, '#f6efe0'); rect(c, 20, 388, 480, 100, '#1a5a78'); line(c, 'M70 418H190M240 432H390M140 452H260M320 460H400', '#8fd8f2', 7); });
    ink(c, 'M244 100L256 62L268 100V190L318 420H284L256 262L228 420H194L244 190Z', '#f6efe0', o, 8); line(c, 'M214 352H298', o, 24); line(c, 'M210 352H302', '#f6efe0', 12);
    ink(c, f, null, o, 12);
  },
  lobster(c) { at(c, 256, 28, .0, .5, () => { c.translate(-256, 40); lobster(c, o, 16); }); },
  bolt(c) {
    disc(c, 256, 256, 208, '#1b2a5c', o, 11); for (let i = 0; i < 12; i++) at(c, 256, 256, i * TAU / 12, 1, () => ink(c, 'M-14 -196H14L6 -120H-6Z', '#3f6fd8'));
    disc(c, 256, 256, 206, null, '#7fc4ff', 6); at(c, 256, 256, .08, .88, () => { c.translate(-246, -254); ink(c, 'M300 20L96 292H222L178 492L416 198H278Z', '#0c1330', '#0c1330', 40); ink(c, 'M300 20L96 292H222L178 492L416 198H278Z', '#ffd02e', o, 12); clip(c, 'M300 20L96 292H222L178 492L416 198H278Z', () => { ink(c, 'M300 20L96 292H140L320 40Z', '#fff4b0'); ink(c, 'M178 492L416 198H350L180 420Z', '#f29a1c'); }); });
  },
  skull(c) {
    const s = P('M96 250C90 110 170 60 256 60C342 60 422 110 416 250C414 292 384 306 372 322L364 376Q360 392 344 392H168Q152 392 148 376L140 322C128 306 98 292 96 250Z'); ink(c, s, '#dff1fa');
    clip(c, s, () => { ink(c, 'M330 40C400 120 400 280 350 400H430V40Z', '#9cc6de'); line(c, 'M330 92L306 130L330 156L312 188', '#5a9cc0', 7); }); ink(c, s, null, o, 12);
    ink(c, 'M140 232C142 196 226 194 232 236C234 280 200 298 172 292C148 288 138 262 140 232ZM372 232C370 196 286 194 280 236C278 280 312 298 340 292C364 288 374 262 372 232Z', '#123a63', o, 8); disc(c, 188, 246, 15, '#4ae0ff'); disc(c, 324, 246, 15, '#4ae0ff'); disc(c, 188, 246, 6, '#fff'); disc(c, 324, 246, 6, '#fff'); ink(c, 'M256 284L236 324Q246 332 256 322Q266 332 276 324Z', '#123a63', o, 6);
    ink(c, 'M158 346H354V388Q354 430 322 430H190Q158 430 158 388Z', '#f4fafd', o, 11); line(c, 'M190 350V426M222 350V428M256 350V430M290 350V428M322 350V426M160 388H352', o, 7);
    for (const [x, l] of [[176, 40], [214, 66], [262, 44], [306, 74], [338, 36]]) ink(c, `M${x - 13} 426L${x} ${430 + l}L${x + 13} 426Z`, '#7fdbf4', o, 7);
    ink(c, 'M94 168C100 60 190 24 256 24S412 60 418 168Q256 116 94 168Z', '#c8322b', o, 11); ink(c, 'M82 160Q256 98 430 160L426 212Q256 150 86 212Z', '#f6efe0', o, 11); for (let i = 0; i < 9; i++) line(c, `M${122 + i * 33.5} ${168 - 24 * (1 - ((i - 4) / 4.4) ** 2)}v30`, '#cbb993', 8);
    disc(c, 256, 20, 34, '#f6efe0', o, 10);
  },
  yeti(c) {
    const q = rng(8), pts: number[][] = []; for (let i = 0; i < 22; i++) { const a = i / 22 * TAU, k = .5 + q() * .5; pts.push([256 + Math.cos(a) * 184, 270 + Math.sin(a) * 184], [256 + Math.cos(a + .2 + k * .05) * (192 + k * 32), 274 + Math.sin(a + .2 + k * .05) * (192 + k * 32)]); } ink(c, curve(pts, true, .1), '#f4fafd', o, 11);
    for (const s of [-1, 1]) at(c, 256, 0, 0, [s, 1], () => ink(c, 'M96 104C104 60 130 34 166 26C162 60 160 96 134 128Z', '#e9c987', o, 10));
    const r = rng(3); for (let i = 0; i < 26; i++) { const a = r() * TAU, d = 150 + r() * 40, x = 256 + Math.cos(a) * d, y = 270 + Math.sin(a) * d; line(c, `M${x} ${y}q6 14 -2 24`, '#b3cfe0', 7); }
    ink(c, 'M136 260C130 180 190 160 222 184Q256 206 290 184C322 160 382 180 376 260C374 350 330 396 256 396S138 350 136 260Z', '#6fa9c9', o, 10); ink(c, 'M160 300C170 360 210 382 256 382S342 360 352 300C340 340 300 356 256 356S172 340 160 300Z', '#4d86a8');
    for (const x of [206, 306]) { disc(c, x, 250, 28, '#fff', o, 9); disc(c, x + (x < 256 ? 7 : -7), 254, 13, o); disc(c, x + (x < 256 ? 3 : -11), 249, 4.5, '#fff'); } line(c, 'M170 208L230 222M342 208L282 222', o, 14);
    ink(c, 'M234 284Q256 272 278 284Q274 306 256 306Q238 306 234 284Z', '#2c4a60', o, 7);
    ink(c, 'M186 322Q256 344 326 322Q322 372 256 372T186 322Z', '#1b2a3c', o, 9); ink(c, 'M212 329L222 352L234 333ZM300 329L290 352L278 333Z', '#fff', o, 5);
  },
  eye(c) {
    disc(c, 256, 256, 216, '#0f2a52', o, 11);
    c.save(); c.beginPath(); c.arc(256, 256, 210, 0, TAU); c.clip();
    for (let k = 0; k < 5; k++) { const a = k * TAU / 5, col = ['#e9f4fb', '#7fb8dc', '#c8e2f2', '#4a8abc', '#a8cfe8'][k], pts: number[][] = [], q: number[][] = []; for (let i = 0; i <= 22; i++) { const t = i / 22, r = 74 + t * t * 190 + t * 20, th = a + t * 3.4; pts.push([256 + Math.cos(th) * r, 256 + Math.sin(th) * r]); q.unshift([256 + Math.cos(th - .1 - t * .34) * (r + 6 + t * 46), 256 + Math.sin(th - .1 - t * .34) * (r + 6 + t * 46)]); } ink(c, curve([...pts, ...q], true), col, o, 6); }
    c.restore(); disc(c, 256, 256, 210, null, '#7fdbf4', 5); disc(c, 256, 256, 215, null, o, 11);
    ink(c, 'M150 256Q256 150 362 256Q256 362 150 256Z', '#fff8ea', o, 10); disc(c, 256, 256, 50, radial(c, 256, 256, 8, 52, '#ffd45a', '#f2641e', '#a4301a'), o, 9); disc(c, 256, 256, 21, o); disc(c, 240, 240, 10, '#fff'); for (let i = 0; i < 12; i++) at(c, 256, 256, i * TAU / 12, 1, () => line(c, 'M0 -28V-42', alpha('#5a1408', .8), 5));
  },
  token(c) {
    disc(c, 256, 256, 218, '#8a5208', o, 11); disc(c, 256, 250, 208, grad(c, 90, 80, 420, 430, '#fff3b8', '#f7c843', '#d8920f', '#ffe48a')); disc(c, 256, 250, 172, null, '#a8690c', 9); disc(c, 256, 254, 172, null, '#fff0a8', 3);
    for (let i = 0; i < 40; i++) at(c, 256, 250, i * TAU / 40, 1, () => line(c, 'M0 -198V-184', '#b87a10', 6));
    c.save(); c.beginPath(); c.arc(256, 250, 166, 0, TAU); c.clip(); rect(c, 80, 80, 360, 350, alpha('#c07c0c', .45)); for (let i = 0; i < 18; i++) at(c, 256, 340, -Math.PI / 2 + (i - 8.5) * .19, 1, () => ink(c, 'M0 0L260 -10V10Z', alpha('#ffe48a', .55))); ink(c, 'M70 420L150 300L196 344L268 214L330 312L366 276L450 420Z', '#a8690c'); ink(c, 'M268 214L232 280L256 272L272 296L296 260ZM366 276L346 298L366 300L384 304ZM150 300L128 332L150 326L168 330Z', '#fff6cc'); c.restore();
    flake(c, 256, 166, 46, '#7a4a06', 24); flake(c, 256, 162, 46, '#fffbe0', 15); text(c, 'ONE RIDE', 256, 364, 36, 8, '#6b3f05', true); text(c, 'ONE RIDE', 256, 361, 36, 8, '#fff3b8', true); ink(c, 'M120 120Q170 66 240 62L226 88Q170 96 140 140Z', alpha('#ffffff', .75)); sparkle(c, 404, 118, 44, '#ffffff');
  },
  heart(c) {
    const h = P('M256 470C120 372 40 290 40 186C40 100 104 52 166 52C212 52 244 78 256 108C268 78 300 52 346 52C408 52 472 100 472 186C472 290 392 372 256 470Z'), lead = '#20202c';
    const shards: [string, string, string][] = [['M256 108L150 210L60 40H256Z', '#ff6a5a', '#c81e3a'], ['M256 108L372 196L470 30H256Z', '#ff9a4a', '#e0482a'], ['M150 210L20 40V260Z', '#ff5a86', '#a8184a'], ['M150 210L20 260L120 400Z', '#c04ae0', '#6a1a98'], ['M372 196L500 20V250Z', '#ffd04a', '#f08a1c'], ['M372 196L500 250L400 390Z', '#ff7aa8', '#d0306a'], ['M256 108L150 210L256 300L372 196Z', '#ffe9b0', '#ff7a4a'], ['M150 210L256 300L256 480L110 400Z', '#7a6aff', '#3a2a9a'], ['M372 196L256 300V480L410 390Z', '#ff4a5a', '#98103a']];
    clip(c, h, () => { for (const [d, a, b] of shards) ink(c, d, grad(c, 100, 60, 400, 460, a, b), lead, 13); c.globalCompositeOperation = 'screen'; ink(c, 'M80 250L240 60H290L90 340Z', alpha('#ffffff', .22)); c.globalCompositeOperation = 'source-over'; for (const [x, y] of [[256, 108], [150, 210], [372, 196], [256, 300]]) disc(c, x, y, 13, '#5a5c6c', lead, 5); });
    ink(c, h, null, lead, 22); ink(c, h, null, '#6b6d80', 5);
  },
};

/** Draw a 512-box figure with a white die-cut edge into a square of `size`. */
export function paintDieCut(c: C, size: number, draw: (c: C) => void, border = 17): void {
  const k = size / 512, art = layer(size, size), sil = layer(size, size), inner = .9;
  art.c.setTransform(k * inner, 0, 0, k * inner, size * (1 - inner) / 2, size * (1 - inner) / 2); art.c.lineJoin = 'round'; draw(art.c);
  const tint = (col: string) => { sil.c.setTransform(1, 0, 0, 1, 0, 0); sil.c.globalCompositeOperation = 'source-over'; sil.c.clearRect(0, 0, size, size); sil.c.drawImage(art.cv, 0, 0); sil.c.globalCompositeOperation = 'source-in'; sil.c.fillStyle = col; sil.c.fillRect(0, 0, size, size); };
  const stamp = (r: number, n: number, dy = 0) => { for (let i = 0; i < n; i++) { const a = i / n * TAU; c.drawImage(sil.cv, Math.cos(a) * r, Math.sin(a) * r + dy); } };
  tint('#8a94a4'); stamp((border + 2) * k, 18, 1.2 * k); tint('#ffffff'); stamp(border * k, 22); stamp(border * .5 * k, 8); c.drawImage(art.cv, 0, 0);
}
