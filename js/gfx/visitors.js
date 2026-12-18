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
  london: ["King’s Guard", () => shoes
    + path(red,'M19 40H45L51 59H13Z')
    + pair(path(ink,'M13 56H20V63H12Z') + dot(white,16,63,3))
    + path(white,'M19 43L24 42 45 54V59Z')
    + path(ink,'M20 56H44V60H20Z') + path(gold,'M29 56H35V60H29Z')
    + path(peach,'M18 30H46V38L39 45H25L18 38Z')
    + pair(dot(ink,26,36,2)) + path('#a03937','M28 40H36L32 43Z')
    + path(gold,'M15 31L26 43H38L49 31 41 46H23Z')
    + path('#121320','M14 32L13 14 16 6 23 1H41L48 6 51 14 50 32Z')
    + path('#26283a','M14 30V13L18 6 24 2H40L44 9 40 29Z')
    + path('#404256','M17 26V12L21 6 28 4 23 13 22 23Z')
    + path(red,'M47 10L51 7 50 23 47 22Z')],
  barcelona: ['Antoni Gaudí', () => person('#4a4551','#dad6cc',peach,
    path(white,'M15 22L24 29 32 26 40 29 49 22 46 39 33 51 19 40Z')
    + path('#b2aaa1','M33 51L39 34 49 25 46 39Z') + path('#fff1c7','M7 45L40 54 38 62 5 53Z')
    + path('#803d32','M26 31Q32 33 38 31Q33 40 26 31Z')
    + dot('#bb885b',39,58,4))],
  buenosaires: ['Carlos Gardel', () => person('#14141c',ink,peach,
    path('#14141c','M6 19L16 13 20 3 43 1 49 8 58 11 54 15 9 22Z')
    + path('#424251','M16 11L48 6 50 11 15 16Z') + path(white,'M25 27H39L35 31H29ZM20 34L35 39 44 34 39 53 32 40 26 57Z'))],
  mexico: ['Frida Kahlo', () => person('#087973',ink,bronze,
    path(ink,'M20 16L32 18 44 16 43 19 32 21 21 19Z')
    + [red,gold,'#f2356a',red,gold].map((c,i)=>dot(c,12+i*10,i===0||i===4?12:7,7)).join('')
    + pair(dot(gold,15,29,4)) + path(red,'M16 33L47 43 44 49 15 39ZM13 60H51L53 66H11Z')
    + pair(dot(gold,26,55,3)),true)],
  rome: ['Roman centurion', () =>
    // Crested helmet, cheek guards, segmented armour and a curved scutum.
    path('#9b1626','M13 41L40 35 52 64 6 64Z')
    + pair(path('#884022','M21 53H30V71H17V67L21 65Z') + path(peach,'M21 60H30V65H21Z'))
    + path(red,'M16 36H45L48 60H13Z')
    + path('#9ca8b7','M13 38L25 34H42L47 51H20L19 44H10Z')
    + path('#e1e6e9','M13 38H42V41H12ZM21 44H42V47H21Z')
    + path('#75311b','M18 50H45V54H18ZM20 54H24V62H20ZM27 54H31V62H27Z')
    + path(gold,'M24 50H32V54H24Z')
    + path('#774120','M6 20H9V70H6Z') + path('#b5c4cf','M7 6L12 18 7 24 2 18Z')
    + dot(peach,9,50,4)
    + path('#a21126','M10 16L14 6 24 1H40L50 6 54 16 41 19H22Z')
    + path('#fa3543','M11 14L15 6 25 1H36L34 13 25 15 22 6 22 15Z')
    + path(peach,'M17 22H45V34L37 40H25L17 34Z')
    + pair(dot(ink,25,30,2.2)) + path('#963b29','M28 35H36L32 38Z')
    + path('#a05b1c','M14 25L18 16 26 12H38L46 16 50 25 48 40 40 36 44 26H20L24 36 16 40Z')
    + path(gold,'M15 23L19 16 27 13H37L45 16 49 23ZM15 25H20L22 35 16 38ZM44 25H49L48 38 42 35Z')
    + path('#fff09b','M13 22H51V25H13ZM22 20L28 14H32L29 20Z')
    + path(gold,'M35 39Q48 35 61 39V66Q48 70 35 66Z')
    + path('#bb162a','M37 41Q48 38 59 41V64Q48 67 37 64Z')
    + path(gold,'M38 44L48 51 58 44 55 51 48 54 41 51ZM48 53L56 62 48 58 40 62Z')
    + dot('#843b1b',48,53,5) + dot(gold,48,53,3.6) + dot(white,47,52,1)],
  tbilisi: ['Georgian dancer', () => person('#70213b',ink,peach,
    path(ink,'M13 16V5L21 1H45L51 5V16ZM18 48H46V53H18Z')
    + pair(path(white,'M20 36H23V45H20ZM25 36H28V45H25Z')) + dot(gold,32,50,3)
    + path(gold,'M35 49L47 62 39 49Z'),true)],
  santiago: ['Andean condor', () => pair(path(ink,'M32 37L1 4 4 33 10 29 9 42 16 37 16 49 28 54Z')
    + path(white,'M4 16L26 35 21 40 6 25Z')+path(gold,'M24 57H30V70H18Z'))
    + path(ink,'M18 30H46L40 63H24Z')+dot(white,32,31,15)+dot(red,32,19,12)
    + dot(ink,36,16,2.5)+path(gold,'M38 19H52L55 28 41 24Z')],
  lima: ['Alpaca', () => pair(path('#e7b778','M19 44H29V71H19Z'))
    + path('#efc48b','M7 58V35L31 33 33 21H55L51 59Z')
    + path(white,'M29 15Q21 -9 34 6L39 14 48 13Q60 -11 58 10L55 18Z')
    + path('#de956f','M29 6L35 14 31 15ZM55 5L54 16 50 14Z')
    + path(white,'M29 24Q23 18 30 15Q29 9 36 11Q42 5 47 11Q55 8 56 15Q63 18 58 25L55 33 47 38 43 48 34 42Z')
    + path('#eecb9d','M30 20L37 16 42 18 48 16 56 20 55 29 48 35H37L30 28Z')
    + dot(ink,35,23,2.8) + dot(ink,51,23,2.8)
    + dot(white,34,22,0.9) + dot(white,50,22,0.9)
    + path('#fff4dc','M35 30Q36 24 43 24Q50 24 51 30L47 36H39Z')
    + path(ink,'M39 27Q43 25 47 27L43 31Z')
    + '<path d="M43 30V31Q41 34 39 31M43 31Q45 34 47 31" fill="none" stroke="#5e3926" stroke-width="1.3"/>'
    + path(red,'M6 35H34V56H6Z')+path(gold,'M6 38L14 46 21 38 29 46 34 38V45L29 52 21 45 14 52 6 45Z')
    + [10,20,30].map(x=>dot('#12bdae',x,58,4)).join('')],
};

export const visitorName = id => figures[id][0];

export function visitor(id) {
  const [name, draw] = figures[id];
  return `<svg viewBox="0 0 64 72" role="img" aria-label="${name}">${draw()}</svg>`;
}
export const star = `<svg viewBox="0 0 40 40" aria-hidden="true">
  <path stroke="#fff4ad" stroke-width="2" stroke-linejoin="round" fill="#ffb509" d="M20 2L26 13 39 16 29 25 32 38 20 32 8 38 11 25 1 16 14 13Z"/>
  <path fill="#fff583" d="M20 3V22L3 16 15 14ZM20 22L30 36 28 25 37 17Z"/></svg>`;
