# jeremylasne.com: rules for this repository

## Copy

No em-dashes. Sentences under 30 words. Numbers over adjectives. Say what is, not what is not.

## Translation

A browser can translate every page, and each layout has to hold with longer words.
- Names, song titles and words with drawings on their letters carry `translate="no"`.
- Large titles carry `data-fit` (`fit.js`): they get smaller until they fit.
- Boxes with text have a minimum height, never a fixed one, and the text wraps.
- After any change to a page, run `node scripts/translate-check.cjs` (one page: `node scripts/translate-check.cjs /games/`). Each page answers "ok" before a push.
