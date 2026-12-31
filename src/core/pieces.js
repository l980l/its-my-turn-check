import { T } from "./text.js";

export const PIECE_GLYPHS = {
  pawn: "♟",
  knight: "♞",
  bishop: "♝",
  rook: "♜",
  queen: "♛",
  king: "♚",
};
export const PIECE_NAMES = {
  pawn: T("폰", "Pawn"),
  knight: T("나이트", "Knight"),
  bishop: T("비숍", "Bishop"),
  rook: T("룩", "Rook"),
  queen: T("퀸", "Queen"),
  king: T("킹", "King"),
};
// "폰에게 잡힘": the death line on the result, replay and co-op screens. A record, so it stays Korean until shown.
const PIECE_RECORDS = { pawn: "폰", knight: "나이트", bishop: "비숍", rook: "룩", queen: "퀸", king: "킹" };
export const captureReason = (type) => `${PIECE_RECORDS[type] || "적"}에게 잡힘`;
// Solo runs start as a chosen piece. Weaker pieces earn a score multiplier.
export const START_PIECES = [
  { piece: "queen", name: PIECE_NAMES.queen, move: T("8방향 직선 3칸", "3 tiles in any direction"), multiplier: 1 },
  { piece: "rook", name: PIECE_NAMES.rook, move: T("상하좌우 직선 3칸", "3 tiles orthogonally"), multiplier: 1.5 },
  {
    piece: "bishop",
    name: PIECE_NAMES.bishop,
    move: T("대각선 3칸 · 위로 1칸", "3 tiles diagonally ·\u00a01\u00a0up"),
    multiplier: 1.5,
  },
  { piece: "knight", name: PIECE_NAMES.knight, move: T("L자로 뛰어넘기", "Jumps in an L"), multiplier: 1.5 },
  { piece: "king", name: PIECE_NAMES.king, move: T("8방향 1칸", "1 tile in any direction"), multiplier: 2 },
];
