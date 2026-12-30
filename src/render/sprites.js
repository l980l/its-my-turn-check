import { PIECE_GLYPHS } from "../core/pieces.js";
import { view } from "../core/viewport.js";
import { pen } from "./canvas.js";
import * as PieceArt from "./piece-art.js";

const pieceImages = new Map();
const pieceSprites = new Map();

export function drawPieceSprite(type, x, y, scale, color) {
  const key = type + color;
  let image = pieceImages.get(key);
  if (!image) {
    image = new Image();
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(PieceArt.svg(type, color))}`;
    pieceImages.set(key, image);
  }
  if (image.complete && image.naturalWidth) {
    // Drawn from a cached bitmap: the shaded outline and its glow (the current shadow) are costly to draw every frame.
    const rasterScale = Math.round(scale * 10) / 10;
    const blur = Math.round((pen.shadowBlur || 0) * 10) / 10;
    const glow = blur ? pen.shadowColor : "";
    const spriteKey = `${key}|${rasterScale}|${view.pixelRatio}|${blur}${glow}`;
    let sprite = pieceSprites.get(spriteKey);
    const side = Math.ceil(rasterScale * view.pixelRatio);
    const pad = Math.ceil(blur * 1.5);
    if (!sprite) {
      sprite = document.createElement("canvas");
      sprite.width = sprite.height = side + pad * 2;
      const spriteG = sprite.getContext("2d");
      spriteG.imageSmoothingEnabled = true;
      spriteG.imageSmoothingQuality = "high";
      spriteG.shadowBlur = blur;
      if (glow) spriteG.shadowColor = glow;
      spriteG.drawImage(image, pad, pad, side, side);
      // Every cell size and colour adds one, so resizing a window for long enough must not keep them all.
      if (pieceSprites.size > 300) pieceSprites.clear();
      pieceSprites.set(spriteKey, sprite);
    }
    const full = scale * (1 + (pad * 2) / side);
    pen.shadowBlur = 0;
    pen.drawImage(sprite, x - full / 2, y - full / 2, full, full);
    pen.shadowBlur = blur;
  } else {
    pen.font = `700 ${scale * 0.72}px Georgia, serif`;
    pen.fillText(PIECE_GLYPHS[type] || PIECE_GLYPHS.pawn, x, y);
  }
}
