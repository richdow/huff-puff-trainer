/* Provenance tags for config numbers.
 * C(value, sourceId, note) = confirmed from a cited source.
 * E(value, note)           = estimated / modeled (no public source for the exact number). */
export const C = (v, src, note) => ({ v, s: 'confirmed', src, note });
export const E = (v, note) => ({ v, s: 'estimated', note });
