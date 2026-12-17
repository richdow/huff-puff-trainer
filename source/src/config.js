/* ==========================================================================
 * APP CONFIG
 * ART_MODE: 'official' shows Light & Wonder's own Huff N' Puff marketing art
 *   (logos/key art downloaded from igaming.lnw.com, credited on screen).
 *   'original' uses only this app's own look-alike drawings (no L&W images
 *   are even bundled when built with  ART=original node build.mjs).
 *   The artwork is copyrighted: use 'original' before sharing the app publicly.
 * The player can also flip it in About -> Settings (if official art was bundled).
 * ======================================================================== */
export const ART_MODE = typeof __ART__ !== 'undefined' ? __ART__ : 'official';
export const BUILD = typeof __BUILD__ !== 'undefined' ? __BUILD__ : 'dev';
export const START_BANKROLL = 500; // play-money credits in dollars for the simulator
export const DEFAULT_LOCATION = 'Red Hawk Casino (Placerville, CA)';
