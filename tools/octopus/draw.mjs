// The same contours serve all five marks. Coordinates are in the typing pose's
// viewBox. Back arms go under the keyboard, fingertips over it, with no masks
// or document-wide IDs (several marks can share a page).
import {readFileSync, writeFileSync, mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const css = readFileSync(new URL('octo.css', import.meta.url), 'utf8').trim();
const out = process.argv[2] || fileURLToPath(new URL('../../content/assets/octopus/', import.meta.url));
mkdirSync(out, {recursive:true});

// Instance names are shared across poses and persisted in saved designs.
// Keep IDs from nested groups (including keys) when wrapping a larger layer.
function group(name, ...parts) {
  const count = {};
  const children = parts.join('').replace(/<path class="o-(\w+)"[^>]*?\/>/g, (tag, kind) => {
    if (tag.includes(' data-piece=')) return tag;
    count[kind] = (count[kind] || 0) + 1;
    return tag.slice(0,-2) + ' data-piece="' + name + '-' + kind + '-' + count[kind] + '"/>';
  });
  return '<g data-layer="' + name + '">' + children + '</g>';
}
function path(part, d, attrs='') {
  return '<path class="o-' + part + '"' + attrs + ' d="' + d + '"/>';
}
function oval(part, x, y, rx, ry, angle=0) {
  const turn = angle ? ' transform="rotate(' + [angle,x,y].join(' ') + ')"' : '';
  const arc = 'a' + rx + ' ' + ry + ' 0 1 0 ';
  return path(part, 'M' + (x-rx) + ' ' + y + arc + (rx*2) + ' 0' + arc + (-rx*2) + ' 0Z', turn);
}
const spots = (...points) => points.map(p => oval('sucker', ...p)).join('');

// Each cap and its base use the same rounded, sheared rectangle. The base
// extends down behind the cap. Even with outlines off there is no seam.
function keyboard() {
  const rows = [
    // back edge, depth, width, distance between keys, height of the visible side
    [562,32,51,64,8], [610,38,56,71,10], [666,45,61,78,14]
  ];
  return group('keyboard', ...rows.map(([y,h,width,pitch,side], r) => {
    const keys = [];
    for (let i=0; i<11; i++) {
      const long = r===0 && i===4;
      if (r===0 && (i===5 || i===6)) continue;
      const col = r===0 && i>6 ? i-2 : i;
      const w = long ? width+2*pitch : width;
      const x = Math.round(484 + (i-5)*pitch - w/2 + (long ? pitch : 0));
      const dx = (long ? 0 : i-5)*(3+r);
      const a = x+dx, b = a+w, bottom = y+h, edge = bottom+side;
      // Tangent corners on all four edges. Leave room between rows for
      // the front face and both strokes, even at the ends of the keyboard.
      const radius = 3, lean = +(dx*radius/h).toFixed(2);
      const cap = `M${x+radius} ${y} H${x+w-radius} Q${x+w} ${y} ${x+w+lean} ${y+radius}
        L${b-lean} ${bottom-radius} Q${b} ${bottom} ${b-radius} ${bottom}
        H${a+radius} Q${a} ${bottom} ${a-lean} ${bottom-radius}
        L${x+lean} ${y+radius} Q${x} ${y} ${x+radius} ${y}Z`.replace(/\s+/g,' ');
      // Draw the front and inward-facing side as one path, behind the cap.
      const right = dx < 0
        ? `L${x+w} ${y+radius} V${y+side-radius} Q${x+w} ${y+side} ${x+w+lean} ${y+side+radius} L${b-lean} ${edge-radius}`
        : `L${b} ${bottom-radius} V${edge-radius}`;
      const left = dx > 0
        ? `Q${a} ${edge} ${a-lean} ${edge-radius} L${x+lean} ${y+side+radius} Q${x} ${y+side} ${x} ${y+side-radius} V${y+radius}`
        : `Q${a} ${edge} ${a} ${edge-radius} V${bottom-radius}`;
      const base = `M${x+5} ${y+4} H${x+w-5} ${right} Q${b} ${edge} ${b-radius} ${edge} H${a+radius} ${left}Z`;
      const id = r+'-'+col;
      keys.push(group('key-'+id, path('face',base),
        path('key',cap,' data-key="'+id+'"'+(long ? ' data-long="1"' : ''))));
    }
    return group('row-'+r, ...keys);
  }));
}

// Reflect the cup around the same axis as the glasses bridge. Keep two
// paths so Studio can still colour the cups independently.
const headphoneCentre = 496;
const earCup = 'M631 93C667 58 707 79 725 122C769 122 770 215 725 215C705 260 667 276 630 250Z';
const headphones = group('headphones',
  path('band','M237 172C220 -216 775 -227 760 170L750 169C716 -168 277 -166 247 172Z'),
  path('cup',earCup,` transform="translate(${2*headphoneCentre} 0) scale(-1 1)"`),
  path('cup',earCup));

const badge = group('badge',
  path('badge','M530 359H621L630 389H521Z'),
  path('badge','M533 465Q541 379 573 314Q615 381 622 446L589 411Z'));

const wave = group('raised-arm',
  path('body','M675 477C692 359 796 171 819 88C851 -37 798 -122 685 -120C557 -118 591 13 526 10C500 9 496 -24 519 -27C548 -28 538 -45 570 -94C604 -144 653 -157 697 -154C849 -153 898 -28 854 140C822 263 757 400 733 572L667 575Z'),
  spots([813,177,8,17,20],[794,231,8,18,22],[788,286,9,17,19],[753,318,9,17,20],
    [768,360,9,17,17],[734,385,9,17,18],[744,425,9,17,21],[710,457,9,17,10],[725,503,9,17,11]));

const crown = 'C340 94 385 11 495 11C605 11 654 104 666 258';
// Split the returning arms at the folds. Their un-stroked closing edges
// overlap the mantle, leaving the gaps between curls open to the page.
const leftFold = 'M182 563C151 431 122 292 159 252';
const outline = 'M212 268Q213.4 286 213 300'+
  'C207 428 215 551 251 554C273 558 279 512 291 454C306 386 316 311 321 258'+
  crown+'C678 445 685 550 717 547C775 544 789 300 865 329';
const rightFold = 'M841 368C840 419 830 465 783 563';
const mantle = group('mantle',
  path('skin',leftFold+'L173 225L196 229L'+outline.slice(1)+'L'+rightFold.slice(1)+'Z'),
  path('line',leftFold+outline+rightFold),
  spots([171,280,9,19,-9],[185,338,11,18,17],[168,386,10,17,-12],
    [189,429,9,16,19],[188,483,9,18,-18],[205,535,11,18,-15],
    [815,399,9,16,21],[812,443,9,16,19],[789,477,9,15,21],[774,530,9,16,21],[747,562,10,16,21]));
const leftCurl = group('left-curl',
  path('body','M54 705C15 682 -1 619 19 577C39 538 91 550 105 631Q109 657 99 669L87 675C78 646 78 608 59 608C34 608 50 662 76 669Z'),
  spots([40,594,8,15,28],[31,641,7,14,-23]));
const rightCurl = group('right-curl',
  path('body','M858 623C932 585 969 666 940 680C922 688 890 649 882 690Q878 707 869 693C854 668 859 657 889 658Q914 653 895 641Z'));

const leftArm = group('left-arm',
  path('body','M212 268C203 148 96 190 87 330C78 447 124 526 149 610C156 644 178 645 173 610C161 519 105 403 132 309Q141 274 159 252'));
const rightArm = group('right-arm',
  path('body','M837 366C882 419 814 542 762 617Q737 658 777 634C906 541 921 357 870 331Q857 324 845 328'));

const frontLeft = group('inner-left',
  path('body','M364 565C350 548 324 468 366 437C393 416 434 439 442 485C451 542 463 547 480 565L418 568C405 534 412 468 389 476C368 483 385 537 396 565'),
  spots([421,473,8,18,-32],[432,532,9,17,-27]));
const frontRight = group('inner-right',
  path('body','M506 564C535 504 572 460 605 465'),
  path('line','M582 540Q574 549 565 565'),
  spots([563,516,8,17,32],[545,555,8,15,27]));
const finger = group('inner-right-tip',
  path('body','M605 465C656 473 654 594 614 630C596 644 597 624 606 603C625 560 604 515 582 540'));

// One curved ribbon for both expressions. Parallel top and bottom curves
// meet the rounded corners at the same tangent, even on a thick rim.
function eyebrow(x,y,angle,bend) {
  const offset = +(5*bend/37).toFixed(2);
  const top = -20+offset, bottom = 20+offset;
  return path('brow',`M-37 -20 Q0 ${-20-2*bend} 37 -20 Q42 ${top} 42 ${top+5}
    V${bottom-5} Q42 ${bottom} 37 20 Q0 ${20-2*bend} -37 20
    Q-42 ${bottom} -42 ${bottom-5} V${top+5} Q-42 ${top} -37 -20Z`.replace(/\s+/g,' '),
    ` transform="translate(${x} ${y}) rotate(${angle})"`);
}

function faceLayers(startled, withHeadphones) {
  const centre = withHeadphones ? headphoneCentre : 485;
  const dx = centre - 485;
  const leftY = withHeadphones ? 169 : 166;
  const circles = part => oval(part,centre-113,leftY,102,102) + oval(part,centre+113,169,102,102);
  // The head stays in place. Trace only the sections inside the new rims.
  const contours = withHeadphones
    ? 'M321.88 250.63C331.96 168.36 348.93 107.11 377.95 67.13M665.66 253.81C658.94 172.70 641.74 108.85 610.48 67.02'
    : 'M323 255Q338 132 380 64M615 68Q657 125 665 247';
  const bridgeY = withHeadphones ? 153 : 152;
  const eyes = group('eyes',oval('eye',437+dx,165,19,19),oval('eye',529+dx,165,19,19));
  const brows = group('brows',startled ? eyebrow(416+dx,-13,-23,-2) : eyebrow(425+dx,129,-26,-2),
                              startled ? eyebrow(564+dx,-23,18,3) : eyebrow(579+dx,58,17,5));
  // Keep the expression independent of the glasses on the headphone poses.
  const expression = eyes + brows;
  const glasses = group('glasses',
    circles('lens'),path('line',contours),
    path('glint',`M${centre-187} ${leftY-28}A78 78 0 0 1 ${centre-146} ${leftY-71}M${centre+39} 141A78 78 0 0 1 ${centre+80} 98`),
    path('frame',`M${centre-12} ${bridgeY}Q${centre} ${bridgeY-9} ${centre+12} ${bridgeY}`),
    circles('frame'),withHeadphones ? '' : expression);
  return withHeadphones ? glasses + expression : glasses;
}
const poses = {
  basis:['0 0 960 736','An octopus in round glasses, one eyebrow raised, typing on a keyboard'],
  surprise:['0 -135 960 871','The octopus in headphones, both eyebrows shot up in surprise'],
  thinking:['0 -135 960 871','The octopus in headphones, one eyebrow raised, thinking'],
  wave:['0 -165 960 901','The octopus waving one tentacle, a badge on its chest'],
  head:['260 0 450 280','An octopus head in round glasses']
};
for (const [name,[box,label]] of Object.entries(poses)) {
  const withHeadphones = name==='thinking' || name==='surprise';
  const face = faceLayers(name==='surprise',withHeadphones);
  const body = name==='head' ? group('head',path('body','M321 258'+crown+'L670 293H317Z'),face)
    : [name==='wave' ? wave : '', withHeadphones ? headphones : '',
       mantle,leftCurl,rightCurl,name==='wave' ? badge : '',frontLeft,frontRight,keyboard(),leftArm,rightArm,finger,face].join('');
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+box+'" class="octo octo-'+name+
    '" role="img" aria-label="'+label+'"><style>'+css+'</style>'+body+'</svg>';
  writeFileSync(out+'/'+name+'.svg',svg);
}
