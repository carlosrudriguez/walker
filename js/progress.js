// Before stamps were stored individually, the index of the next destination
// represented every stamp before it on this exact route.
const original = ['copenhagen', 'paris', 'london', 'barcelona', 'buenosaires', 'mexico', 'rome', 'tbilisi', 'santiago', 'lima'];

export function routeProgress(save, cities) {
  const ids = cities.map((c) => c.id);
  const legacy = !Array.isArray(save.stamps);
  const route = legacy ? original : ids;
  const last = Math.max(0, Math.min(route.length - 1, save.unlocked | 0));
  const earned = legacy ? original.slice(0, save.finished ? original.length : last) : save.stamps;
  const stamps = ids.filter((id) => earned.includes(id));
  const unlocked = legacy && save.finished ? ids.length - 1 : ids.indexOf(route[last]);
  return { stamps, unlocked, finished: stamps.length === ids.length };
}

// Preserve old unlocks. Offer any new stops passed over on the old route
// once the player reaches Lima, without requiring replays of stamped cities.
export function nextStop(save, cities) {
  if (!save.stamps.includes(cities[save.unlocked].id)) return save.unlocked;
  const missing = cities.findIndex((c) => !save.stamps.includes(c.id));
  return missing < 0 ? save.unlocked : missing;
}
