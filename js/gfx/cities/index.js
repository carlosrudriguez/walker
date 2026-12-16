// Per-city 3D art: environment (light, sky, weather), painted far backdrop,
// landmarks and street dressing. See documentation/art-guide.md for the contract.
//
// Cities are loaded one by one so that a fault in one file cannot stop the
// others from loading.

export const CITY_GFX = {};

export async function loadCity(id) {
  if (CITY_GFX[id]) return CITY_GFX[id];
  try {
    CITY_GFX[id] = (await import(`./${id}.js`)).default || {};
  } catch (err) {
    console.error(`City art for ${id} failed to load`, err);
    CITY_GFX[id] = {};
  }
  return CITY_GFX[id];
}
