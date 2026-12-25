import { readFileSync } from 'node:fs';
// Overpass and Sofia Sans, SIL Open Font Licence, embedded so the page needs no network.
const f = (pkg, fam, st) => `@font-face{font-family:"${fam}";font-style:${st};font-weight:100 900;font-display:block;src:url(data:font/woff2;base64,${readFileSync(`node_modules/@fontsource-variable/${pkg}/files/${pkg}-latin-wght-${st}.woff2`).toString('base64')}) format("woff2")}`;
export const fontCss = () => `<style data-fonts>${f('overpass', 'Overpass', 'normal')}${f('sofia-sans-extra-condensed', 'Sofia Sans Extra Condensed', 'normal')}${f('sofia-sans-extra-condensed', 'Sofia Sans Extra Condensed', 'italic')}</style>`;
