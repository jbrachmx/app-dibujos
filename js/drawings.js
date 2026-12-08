// Dibujos originales para colorear. Todos en un lienzo de 1024 x 1024.
// Reglas: trazo grueso, formas cerradas, las figuras se dibujan de atrás
// hacia adelante con relleno blanco (las de adelante tapan las de atrás).

const svg = (body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024" ` +
  `fill="#fff" stroke="#000" stroke-width="16" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;

function star(cx, cy, r) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 ? r * 0.45 : r;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    pts.push(`${(cx + rad * Math.cos(a)).toFixed(1)},${(cy + rad * Math.sin(a)).toFixed(1)}`);
  }
  return `<polygon points="${pts.join(' ')}"/>`;
}

function heart(cx, cy, s) {
  return `<path d="M${cx} ${cy + s * 0.9} C${cx - s * 1.5} ${cy + s * 0.1} ${cx - s * 0.8} ${cy - s * 0.9} ${cx} ${cy - s * 0.3} ` +
    `C${cx + s * 0.8} ${cy - s * 0.9} ${cx + s * 1.5} ${cy + s * 0.1} ${cx} ${cy + s * 0.9} Z"/>`;
}

const eye = (x, y, r) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="#000"/>` +
  `<circle cx="${x + r * 0.35}" cy="${y - r * 0.35}" r="${r * 0.33}" fill="#fff" stroke="none"/>`;

const unicornio = svg(`
  <path d="M290 520 C200 470 130 560 150 660 C165 740 240 770 260 720 C215 680 230 610 300 590 Z"/>
  <rect x="330" y="590" width="64" height="240" rx="28"/>
  <rect x="420" y="600" width="64" height="230" rx="28"/>
  <rect x="580" y="600" width="64" height="230" rx="28"/>
  <rect x="670" y="590" width="64" height="240" rx="28"/>
  <path d="M332 790 H392 M422 790 H482 M582 790 H642 M672 790 H732" fill="none"/>
  <path d="M610 530 L680 290 L800 320 L750 550 Z"/>
  <ellipse cx="510" cy="560" rx="240" ry="135"/>
  <path d="M705 230 L715 140 L770 215 Z"/>
  <circle cx="760" cy="300" r="90"/>
  <ellipse cx="850" cy="355" rx="80" ry="58"/>
  <circle cx="880" cy="345" r="7" fill="#000"/>
  <path d="M845 385 Q868 400 890 383" fill="none"/>
  <path d="M752 218 L805 70 L818 226 Z"/>
  <path d="M768 175 L808 160 M780 130 L808 120" fill="none"/>
  <path d="M700 215 C630 230 650 300 615 330 C575 370 610 420 565 465 C630 465 660 410 668 365 C690 320 700 295 730 268 Z"/>
  ${eye(780, 290, 16)}
  ${heart(430, 560, 40)}
  ${star(140, 160, 60)}
  ${star(330, 110, 40)}
`);

const unicornioEstrellas = svg(`
  <path d="M300 420 C220 320 280 200 390 220 C420 150 530 140 580 200 C670 160 790 230 760 340 C840 390 820 520 750 540 C800 640 760 740 690 760 L620 500 L330 480 Z"/>
  <path d="M330 300 L300 170 L410 240 Z"/>
  <path d="M694 300 L724 170 L614 240 Z"/>
  <ellipse cx="512" cy="520" rx="230" ry="250"/>
  <ellipse cx="512" cy="670" rx="150" ry="100"/>
  <ellipse cx="465" cy="660" rx="16" ry="22" fill="#000"/>
  <ellipse cx="559" cy="660" rx="16" ry="22" fill="#000"/>
  <path d="M470 715 Q512 745 554 715" fill="none"/>
  ${eye(430, 500, 32)}
  ${eye(594, 500, 32)}
  <circle cx="370" cy="590" r="30"/>
  <circle cx="654" cy="590" r="30"/>
  <path d="M470 295 L512 90 L554 295 Z"/>
  <path d="M482 240 L540 220 M494 180 L530 165" fill="none"/>
  <path d="M430 300 C450 360 520 370 570 300 C560 380 470 400 420 340 Z"/>
  ${star(140, 160, 80)}
  ${star(890, 170, 70)}
  ${star(130, 840, 65)}
  ${star(890, 860, 80)}
  ${star(170, 500, 40)}
  ${star(860, 520, 40)}
`);

const gatito = svg(`
  <path d="M680 820 C820 820 880 720 850 620 C835 560 780 560 790 610 C810 690 780 760 680 760 Z"/>
  <ellipse cx="512" cy="710" rx="200" ry="190"/>
  <ellipse cx="512" cy="740" rx="110" ry="120"/>
  <path d="M345 310 L350 130 L470 230 Z"/>
  <path d="M679 310 L674 130 L554 230 Z"/>
  <circle cx="512" cy="410" r="190"/>
  <path d="M372 240 L372 170 L428 215" fill="none"/>
  <path d="M652 240 L652 170 L596 215" fill="none"/>
  <ellipse cx="440" cy="400" rx="30" ry="40" fill="#000"/>
  <circle cx="450" cy="385" r="10" fill="#fff" stroke="none"/>
  <ellipse cx="584" cy="400" rx="30" ry="40" fill="#000"/>
  <circle cx="594" cy="385" r="10" fill="#fff" stroke="none"/>
  <path d="M494 458 L530 458 L512 478 Z" fill="#000"/>
  <path d="M512 478 Q492 510 468 492 M512 478 Q532 510 556 492" fill="none"/>
  <path d="M410 470 L290 450 M410 495 L295 510 M614 470 L734 450 M614 495 L729 510" fill="none"/>
  <ellipse cx="430" cy="880" rx="70" ry="42"/>
  <ellipse cx="594" cy="880" rx="70" ry="42"/>
  <path d="M410 870 V900 M450 870 V900 M574 870 V900 M614 870 V900" fill="none"/>
  ${heart(160, 200, 50)}
  ${heart(870, 230, 40)}
`);

const gatitoOvillo = svg(`
  <path d="M190 690 C80 660 70 520 150 470 C200 440 230 490 190 510 C140 540 150 620 220 640 Z"/>
  <ellipse cx="420" cy="700" rx="260" ry="130"/>
  <path d="M330 580 Q350 640 320 700 M420 572 Q445 640 410 720 M510 580 Q530 640 500 700" fill="none"/>
  <ellipse cx="300" cy="820" rx="70" ry="36"/>
  <path d="M570 480 L585 350 L660 440 Z"/>
  <path d="M720 450 L790 360 L790 490 Z"/>
  <circle cx="680" cy="570" r="130"/>
  ${eye(640, 555, 20)}
  ${eye(730, 555, 20)}
  <path d="M672 600 L698 600 L685 615 Z" fill="#000"/>
  <path d="M685 615 Q670 640 655 628 M685 615 Q700 640 715 628" fill="none"/>
  <path d="M630 610 L540 600 M740 610 L830 600" fill="none"/>
  <circle cx="880" cy="760" r="100"/>
  <path d="M800 700 Q880 760 940 690 M790 770 Q880 840 975 760 M830 850 Q860 760 850 670 M900 860 Q940 790 920 670" fill="none"/>
  <path d="M800 820 C720 900 600 880 560 950 C540 990 600 1000 640 970" fill="none"/>
  <ellipse cx="790" cy="740" rx="70" ry="38"/>
  <path d="M770 715 V765 M805 715 V765" fill="none"/>
  ${star(160, 160, 55)}
  ${star(880, 160, 45)}
`);

const perrito = svg(`
  <path d="M690 760 C790 760 860 680 850 600 C845 560 800 560 800 600 C800 660 760 700 690 700 Z"/>
  <ellipse cx="512" cy="730" rx="190" ry="180"/>
  <ellipse cx="512" cy="760" rx="100" ry="110"/>
  <rect x="380" y="560" width="264" height="44" rx="22"/>
  <ellipse cx="512" cy="420" rx="180" ry="165"/>
  <ellipse cx="582" cy="385" rx="58" ry="52"/>
  <path d="M365 300 C270 300 240 460 285 570 C320 630 385 580 390 490 Z"/>
  <path d="M659 300 C754 300 784 460 739 570 C704 630 639 580 634 490 Z"/>
  ${eye(445, 390, 24)}
  ${eye(580, 390, 24)}
  <ellipse cx="512" cy="500" rx="90" ry="65"/>
  <ellipse cx="512" cy="472" rx="34" ry="24" fill="#000"/>
  <path d="M512 496 V520 M512 520 Q485 548 462 526 M512 520 Q539 548 562 526" fill="none"/>
  <circle cx="512" cy="618" r="24"/>
  <ellipse cx="430" cy="890" rx="70" ry="40"/>
  <ellipse cx="594" cy="890" rx="70" ry="40"/>
  <path d="M410 880 V905 M450 880 V905 M574 880 V905 M614 880 V905" fill="none"/>
  ${heart(170, 180, 50)}
  ${heart(860, 200, 45)}
`);

const perritoHueso = svg(`
  <path d="M180 650 C110 600 110 500 170 470 C200 460 210 500 190 520 C165 550 180 600 220 620 Z"/>
  <ellipse cx="420" cy="700" rx="260" ry="125"/>
  <ellipse cx="360" cy="690" rx="70" ry="50"/>
  <ellipse cx="250" cy="810" rx="70" ry="36"/>
  <circle cx="650" cy="560" r="125"/>
  <ellipse cx="745" cy="605" rx="75" ry="55"/>
  <ellipse cx="790" cy="590" rx="22" ry="17" fill="#000"/>
  <path d="M745 640 Q765 660 790 640" fill="none"/>
  <path d="M590 470 C520 470 500 600 540 660 C570 700 610 650 610 590 Z"/>
  ${eye(680, 535, 20)}
  <circle cx="600" cy="840" r="34"/>
  <circle cx="600" cy="890" r="34"/>
  <circle cx="860" cy="840" r="34"/>
  <circle cx="860" cy="890" r="34"/>
  <rect x="600" y="832" width="260" height="66" fill="#fff" stroke="none"/>
  <path d="M600 832 H860 M600 898 H860" fill="none"/>
  <ellipse cx="560" cy="800" rx="70" ry="36"/>
  <path d="M540 780 V820 M575 780 V820" fill="none"/>
  ${star(160, 170, 55)}
  ${heart(860, 200, 50)}
`);

const conejo = svg(`
  <ellipse cx="430" cy="230" rx="55" ry="160" transform="rotate(-12 430 230)"/>
  <ellipse cx="430" cy="245" rx="25" ry="110" transform="rotate(-12 430 245)"/>
  <ellipse cx="594" cy="230" rx="55" ry="160" transform="rotate(12 594 230)"/>
  <ellipse cx="594" cy="245" rx="25" ry="110" transform="rotate(12 594 245)"/>
  <ellipse cx="512" cy="730" rx="180" ry="190"/>
  <ellipse cx="512" cy="760" rx="95" ry="110"/>
  <circle cx="512" cy="460" r="155"/>
  ${eye(455, 430, 24)}
  ${eye(569, 430, 24)}
  <circle cx="415" cy="500" r="26"/>
  <circle cx="609" cy="500" r="26"/>
  <path d="M496 480 L528 480 L512 498 Z" fill="#000"/>
  <path d="M512 498 V515 M512 515 Q494 538 476 522 M512 515 Q530 538 548 522" fill="none"/>
  <rect x="494" y="528" width="18" height="26" rx="4"/>
  <rect x="512" y="528" width="18" height="26" rx="4"/>
  <path d="M440 500 L340 485 M440 515 L345 535 M584 500 L684 485 M584 515 L679 535" fill="none"/>
  <ellipse cx="420" cy="905" rx="85" ry="42"/>
  <ellipse cx="604" cy="905" rx="85" ry="42"/>
  <ellipse cx="745" cy="600" rx="22" ry="55" transform="rotate(-20 745 600)"/>
  <ellipse cx="790" cy="605" rx="22" ry="55" transform="rotate(20 790 605)"/>
  <path d="M720 650 L810 650 L765 880 Z"/>
  <path d="M735 700 L760 700 M775 740 L795 740 M748 790 L770 790" fill="none"/>
  ${heart(170, 180, 45)}
  ${star(860, 180, 55)}
`);

const osito = svg(`
  <circle cx="365" cy="245" r="75"/>
  <circle cx="365" cy="245" r="35"/>
  <circle cx="659" cy="245" r="75"/>
  <circle cx="659" cy="245" r="35"/>
  <circle cx="400" cy="900" r="80"/>
  <circle cx="400" cy="910" r="35"/>
  <circle cx="624" cy="900" r="80"/>
  <circle cx="624" cy="910" r="35"/>
  <ellipse cx="512" cy="740" rx="200" ry="190"/>
  <ellipse cx="512" cy="770" rx="115" ry="120"/>
  <ellipse cx="330" cy="690" rx="60" ry="105" transform="rotate(30 330 690)"/>
  <ellipse cx="694" cy="690" rx="60" ry="105" transform="rotate(-30 694 690)"/>
  <circle cx="512" cy="390" r="180"/>
  ${eye(445, 360, 24)}
  ${eye(579, 360, 24)}
  <ellipse cx="512" cy="460" rx="90" ry="68"/>
  <ellipse cx="512" cy="430" rx="34" ry="24" fill="#000"/>
  <path d="M512 454 V480 M512 480 Q490 505 470 488 M512 480 Q534 505 554 488" fill="none"/>
  <path d="M512 590 L425 545 L425 635 Z"/>
  <path d="M512 590 L599 545 L599 635 Z"/>
  <circle cx="512" cy="590" r="24"/>
  ${heart(512, 780, 45)}
  ${star(150, 150, 55)}
  ${star(880, 150, 55)}
`);

const pez = svg(`
  <path d="M300 512 L130 370 Q185 512 130 654 Z"/>
  <path d="M410 370 Q490 210 650 355 Z"/>
  <path d="M470 650 Q520 750 590 655 Z"/>
  <ellipse cx="520" cy="512" rx="265" ry="175"/>
  <path d="M440 345 Q470 512 440 680 M540 338 Q570 512 540 686" fill="none"/>
  <path d="M650 395 Q605 512 650 630" fill="none"/>
  <circle cx="705" cy="470" r="38"/>
  <circle cx="715" cy="470" r="18" fill="#000"/>
  <path d="M770 565 Q745 590 718 572" fill="none"/>
  <circle cx="850" cy="300" r="28"/>
  <circle cx="900" cy="215" r="20"/>
  <circle cx="860" cy="140" r="14"/>
  <path d="M150 1030 C120 930 200 900 160 820 C220 880 230 960 230 1030 Z"/>
  <path d="M800 1030 C780 950 860 920 840 850 C900 910 890 980 880 1030 Z"/>
  ${star(200, 170, 50)}
`);

const pollito = svg(`
  <circle cx="880" cy="140" r="60"/>
  <path d="M880 50 V20 M880 230 V260 M790 140 H760 M970 140 H1000 M816 76 L796 56 M944 204 L964 224 M944 76 L964 56 M816 204 L796 224" fill="none"/>
  <ellipse cx="512" cy="680" rx="220" ry="190"/>
  <ellipse cx="300" cy="650" rx="60" ry="105" transform="rotate(25 300 650)"/>
  <ellipse cx="724" cy="650" rx="60" ry="105" transform="rotate(-25 724 650)"/>
  <path d="M470 250 C440 190 480 160 505 215 C500 150 560 150 540 220 C580 180 610 220 560 255 Z"/>
  <circle cx="512" cy="390" r="150"/>
  ${eye(455, 370, 24)}
  ${eye(569, 370, 24)}
  <path d="M478 420 L546 420 L512 470 Z"/>
  <path d="M478 420 L546 420" fill="none"/>
  <circle cx="420" cy="440" r="24"/>
  <circle cx="604" cy="440" r="24"/>
  <path d="M290 760 L345 710 L400 765 L455 710 L512 765 L569 710 L624 765 L679 710 L734 760 C730 920 630 965 512 965 C394 965 294 920 290 760 Z"/>
  ${heart(160, 200, 45)}
  ${star(170, 860, 50)}
  ${star(860, 860, 50)}
`);

export const DRAWINGS = [
  { id: 'unicornio', svg: unicornio, testPoint: [500, 600] },
  { id: 'unicornio-estrellas', svg: unicornioEstrellas, testPoint: [512, 420] },
  { id: 'gatito', svg: gatito, testPoint: [512, 300] },
  { id: 'gatito-ovillo', svg: gatitoOvillo, testPoint: [600, 760] },
  { id: 'perrito', svg: perrito, testPoint: [512, 320] },
  { id: 'perrito-hueso', svg: perritoHueso, testPoint: [470, 720] },
  { id: 'conejo', svg: conejo, testPoint: [512, 370] },
  { id: 'osito', svg: osito, testPoint: [512, 290] },
  { id: 'pez', svg: pez, testPoint: [360, 512] },
  { id: 'pollito', svg: pollito, testPoint: [512, 310] },
];
