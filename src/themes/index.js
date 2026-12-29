import { classicClassroom } from "./classic-classroom.js";
import { mythicSketchbook2027 } from "./mythic-sketchbook-2027.js";
import { validateThemePack } from "./schema.js";

export { validateThemePack };

export const THEME_PACKS = [classicClassroom, mythicSketchbook2027];

export function getThemePack(id) {
  return THEME_PACKS.find((pack) => pack.id === id) || THEME_PACKS[0];
}

export function listThemePacks() {
  return THEME_PACKS.map((pack) => ({
    id: pack.id,
    name: pack.name,
    description: pack.description,
    paperDefault: pack.paperDefault,
  }));
}

export function assertAllPacksValid() {
  return THEME_PACKS.map((pack) => ({ id: pack.id, ...validateThemePack(pack) }));
}
