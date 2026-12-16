// PLACEHOLDER interactive props. To be replaced with proper models.
//
// Contracts:
//   createSpot(city)  -> { object, update(t, taken) }   photo spot on the far pavement, origin at the cell centre on the ground
//   createItem(kind, city) -> { object, update(t) }     kind: 'souvenir' | 'heart'; city.souvenir is an emoji
//   createWarning()   -> { object, update(t, strength) } roadside warning for an express lane, strength 0..1

export { createSpot, createItem, createWarning } from './fallback.js';
