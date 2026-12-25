// Entry point for all painted artwork. Everything is original, drawn with canvas 2D and deterministic.
//   art-kit      colour maths, paths, print textures, a small stroke typeface
//   art-fig      figures shared by stickers and boards     art-sticker  24 die-cut stickers
//   art-board    graphic topsheets                         art-board2   illustrated topsheets
//   art-base     board bases                               art-fabric   seamless cloth
//   art-icon     shop thumbnails
import type { BoardVisual, FabricVisual, Item, StickerVisual } from './types';
import { GRAPHIC, type Painter } from './art-board';
import { PICTURE } from './art-board2';
import { boardBase } from './art-base';
import { fabric } from './art-fabric';
import { icon } from './art-icon';
import { STICKER_ART, paintDieCut } from './art-sticker';

type C = CanvasRenderingContext2D;
export const BOARD_ART: Record<string, Painter> = { ...GRAPHIC, ...PICTURE };
export { STICKER_ART };

function sheet(c: C, w: number, h: number, draw: Painter) { c.save(); c.beginPath(); c.rect(0, 0, w, h); c.clip(); c.scale(w / 512, h / 2048); c.lineJoin = 'round'; draw(c); c.restore(); }

/** Seamless square tile of cloth, 0.6 m on a side. Flames rise from the bottom edge. */
export function paintFabric(c: C, size: number, v: FabricVisual): void { fabric(c, size, v); }
/** Topsheet, portrait, y = 0 is the nose. Fills the whole rectangle; the board outline is the model's job. */
export function paintBoard(c: C, w: number, h: number, v: BoardVisual): void { sheet(c, w, h, BOARD_ART[v.art] ?? BOARD_ART.line); }
/** Base, portrait, y = 0 is the nose. Mirror it in the UVs if the model's base is seen from below, or the lettering reads backwards. */
export function paintBoardBase(c: C, w: number, h: number, v: BoardVisual): void { sheet(c, w, h, k => boardBase(k, v.art, v.base)); }
/** Die-cut sticker with a white edge on a transparent ground. */
export function paintSticker(c: C, size: number, v: StickerVisual): void { paintDieCut(c, size, STICKER_ART[v.art] ?? STICKER_ART.flake); }
/** Thumbnail for any item on a transparent ground. */
export function paintIcon(c: C, size: number, item: Item): void {
  const v = item.visual;
  if (v.kind === 'sticker') paintSticker(c, size, v);
  else icon(c, size, item, (k, w, h, base) => { if (v.kind === 'board') (base ? paintBoardBase : paintBoard)(k, w, h, v); });
}
