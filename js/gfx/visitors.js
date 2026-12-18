// Small faceted paper figures. A single silhouette doubles as the passport portrait.
const ink = '#212038', gold = '#ffbf38', red = '#db2842', white = '#fff6df';
const path = (fill, d) => `<path fill="${fill}" d="${d}"/>`;
const dot = (fill, x, y, r) => `<circle fill="${fill}" cx="${x}" cy="${y}" r="${r}"/>`;
const pair = shape => shape + `<g transform="translate(64 0) scale(-1 1)">${shape}</g>`;
const shoes = pair(path(ink,'M21 51h10v20H17v-5l4-3Z'));
function person(coat, hair, skin, trim, skirt = false, legs = shoes) {
  return legs + path(coat,'M19 31L31 28 45 31 52 48 46 52 43 45 44 58H20L21 45 18 52 12 48Z')
    + pair(dot(skin,15,51,4)) + (skirt ? path(coat,'M22 44H42L53 66H11Z') : '')
    + path('#0003','M32 32L44 36 41 46 44 58H32Z')
    + path(hair,'M13 24V12L22 3H41L51 13V30L40 36H22Z')
    + path(skin,'M17 16L27 10 47 15V27L39 35H25L17 28Z')
    + path('#90322033','M40 14L47 16V27L39 35H30L40 29Z')
    + pair(dot(ink,25,22,2.2)) + path('#a03937','M28 28H36L32 31Z') + trim;
}
const peach = '#ffc190', bronze = '#da8653';
const figures = {
  copenhagen: ['Little Mermaid', () => person('#42d9c8','#a44224',peach,
    path('#c85928','M9 43L12 13 22 3 42 2 52 13 55 43 46 34 43 16 27 11 19 20 18 33Z')
    + path('#087c88','M19 45H45L35 59 47 57 57 46 59 60 49 63 55 72 42 70 38 64 24 64 16 55Z')
    + path('#4ae9d6','M19 46H37L27 61 17 55ZM44 60L56 50 54 58Z') + dot(gold,18,13,4),false,'')],
  paris: ['Édith Piaf', () => person(ink,ink,peach,
    [15,22,30,38,46].map((x,i)=>dot(ink,x,i===0||i===4?14:8,7)).join('')
    + path(white,'M23 34L32 43 40 34 32 39Z')
    + path('#a4b3c1','M12 35H15V72H12Z') + dot('#dae4e9',13,32,7)
    + path(ink,'M9 29H17V31H9ZM9 33H17V35H9Z'),true)],
  london: ["King’s Guard", () => person(red,ink,peach,
    path(ink,'M11 20V10L19 1H44L53 10V20Z') + path('#474456','M14 16V10L21 4H32L23 16Z')
    + path(gold,'M15 20L26 31H38L49 20 41 34H23Z') + path(white,'M20 35L44 50V56L18 40Z')
    + path(ink,'M20 55H44V59H20Z') + dot(gold,32,57,3))],
  barcelona: ['Antoni Gaudí', () => person('#4a4551','#dad6cc',peach,
    path(white,'M15 22L24 29 32 26 40 29 49 22 46 39 33 51 19 40Z')
    + path('#b2aaa1','M33 51L39 34 49 25 46 39Z') + path('#fff1c7','M7 45L40 54 38 62 5 53Z')
    + dot('#bb885b',39,58,4))],
  buenosaires: ['Carlos Gardel', () => person('#35324a',ink,peach,
    path('#92613e','M6 19L16 13 20 3 43 1 49 8 58 11 54 15 9 22Z')
    + path(ink,'M16 11L48 6 50 11 15 16Z') + path(white,'M25 27H39L35 31H29ZM20 34L35 39 44 34 39 53 32 40 26 57Z'))],
  mexico: ['Frida Kahlo', () => person('#087973',ink,bronze,
    path(ink,'M20 16L32 18 44 16 43 19 32 21 21 19Z')
    + [red,gold,'#f2356a',red,gold].map((c,i)=>dot(c,12+i*10,i===0||i===4?12:7,7)).join('')
    + pair(dot(gold,15,29,4)) + path(red,'M16 33L47 43 44 49 15 39ZM13 60H51L53 66H11Z')
    + pair(dot(gold,26,55,3)),true)],
  rome: ['Roman centurion', () => person(gold,'#88502f',peach,
    path(red,'M9 13L15 3 37 0 51 5 56 16 42 12Z') + path(gold,'M12 30V16L24 8H41L51 16V30L45 33V19H19V33Z')
    + path(red,'M18 51H46L49 61H15Z') + dot(gold,47,48,15)+dot(red,47,48,12)+dot(gold,47,48,5))],
  tbilisi: ['Georgian dancer', () => person('#70213b',ink,peach,
    path(ink,'M13 16V5L21 1H45L51 5V16ZM18 48H46V53H18Z')
    + pair(path(white,'M20 36H23V45H20ZM25 36H28V45H25Z')) + dot(gold,32,50,3)
    + path(gold,'M35 49L47 62 39 49Z'),true)],
  santiago: ['Andean condor', () => pair(path(ink,'M32 37L1 4 4 33 10 29 9 42 16 37 16 49 28 54Z')
    + path(white,'M4 16L26 35 21 40 6 25Z')+path(gold,'M24 57H30V70H18Z'))
    + path(ink,'M18 30H46L40 63H24Z')+dot(white,32,31,15)+dot(red,32,19,12)
    + dot(ink,36,16,2.5)+path(gold,'M38 19H52L55 28 41 24Z')],
  lima: ['Alpaca', () => pair(path('#e7b778','M19 44H29V71H19Z'))
    + path('#f4ce96','M7 58V35L30 32 33 18 26 1 40 9 55 1 52 17 57 22 50 60Z')
    + path(white,'M33 17L42 11 52 17 56 23 50 43 36 48Z')
    + path('#e0ab71','M32 25H55L49 34H39Z')+dot(ink,38,20,2)+dot(ink,51,20,2)+dot(ink,45,28,3)
    + path(red,'M6 35H34V56H6Z')+path(gold,'M6 38L14 46 21 38 29 46 34 38V45L29 52 21 45 14 52 6 45Z')
    + [10,20,30].map(x=>dot('#12bdae',x,58,4)).join('')],
};

export function visitor(id) {
  const [name, draw] = figures[id];
  return `<svg viewBox="0 0 64 72" role="img" aria-label="${name}">${draw()}</svg>`;
}
export const star = `<svg viewBox="0 0 40 40" aria-hidden="true">
  <path stroke="#fff4ad" stroke-width="2" stroke-linejoin="round" fill="#ffb509" d="M20 2L26 13 39 16 29 25 32 38 20 32 8 38 11 25 1 16 14 13Z"/>
  <path fill="#fff583" d="M20 3V22L3 16 15 14ZM20 22L30 36 28 25 37 17Z"/></svg>`;
