export const COMBO_COLORS = ["#ff4d6d", "#ff9f43", "#ffd166", "#6ee7b7", "#53f0e4", "#758bff", "#d66efd"];
// Every enemy is red; a number on the piece says how many hits are left. Cyan means a move and
// green the co-op partner, so an enemy never wears those colours.
// An enemy's colour is its remaining hits: red takes one, orange two, violet seven.
export const durabilityColor = (hp = 1) => COMBO_COLORS[Math.max(0, Math.min(6, hp - 1))];
export const CELL_LIGHT = "#181b3b";
export const CELL_DARK = "#0c0e22";
export const DISPLAY_FONT = "'Bungee', 'Gowun Batang', sans-serif";
export const TEXT_FONT = "'Gowun Batang', serif";
export const PLAYER_COLOR = "#f1ffff";
