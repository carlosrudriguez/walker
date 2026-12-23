// Per-city 3D art: environment (light, sky, weather), painted far backdrop,
// landmarks and street dressing. See documentation/art-guide.md for the contract.
//
// Cities are loaded one by one so that a fault in one file cannot stop the
// others from loading.

export const CITY_GFX = {};

// Resolves to whether the city's art is here. One that fails stays out of
// CITY_GFX, so the next call tries again.
export async function loadCity(id) {
  try {
    CITY_GFX[id] ??= (await import(`./${id}.js`)).default || {};
  } catch (err) {
    console.error(`City art for ${id} failed to load`, err);
  }
  return id in CITY_GFX;
}
