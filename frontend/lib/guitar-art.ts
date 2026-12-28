/**
 * Cây guitar vẽ bằng SVG, khung 1600 x 560, cần đàn quay sang phải.
 * Tỉ lệ theo đàn thật (thang dây 648 mm), nên phím chia đúng công thức căn bậc 12 của 2.
 * Dùng ở đầu trang chủ và ở ô "chưa có ảnh".
 */
export interface GuitarColors {
  body: string;
  guard: string;
  neck: string;
  metal: string;
  dark: string;
}

const BRIDGE = 240;
const NUT = 1296;
const FRETS = 21;

const BODY =
  'M20 290C20 130 90 28 215 28C320 28 360 108 450 104C540 100 590 52 690 50C750 49 790 72 782 104' +
  'C774 134 700 128 672 170C655 196 668 226 668 236L668 326C668 336 640 350 640 380C640 412 700 420 704 452' +
  'C708 488 650 512 590 510C520 508 480 462 420 462C350 462 320 534 200 534C80 534 20 430 20 290Z';

const GUARD =
  'M262 172C330 176 372 142 452 138C540 134 600 88 690 84C726 83 744 90 740 102C730 122 668 116 644 162' +
  'C630 190 640 214 640 236L640 326C640 340 612 350 612 382C612 414 662 430 660 452C656 478 610 478 576 474' +
  'C510 466 480 426 420 426C360 426 330 474 262 470C226 468 206 440 226 414C246 390 262 380 262 350Z';

const HEAD =
  'M1296 246L1330 236C1350 226 1352 196 1386 184C1440 166 1500 178 1552 190C1590 200 1592 262 1556 278' +
  'C1530 290 1512 282 1492 296C1460 318 1420 322 1380 318L1296 314Z';

const fretX = (n: number) => BRIDGE + (NUT - BRIDGE) * 2 ** (-n / 12);

export function guitarSvg(c: GuitarColors): string {
  const out: string[] = [];
  const add = (s: string) => out.push(s);

  add(`<path d="${BODY}" fill="${c.body}"/>`);
  add(`<path d="${GUARD}" fill="${c.guard}"/>`);
  for (const [x, tilt] of [[305, 14], [415, 0], [530, 0]]) {
    add(`<rect x="${x - 17}" y="216" width="34" height="128" rx="17" fill="${c.metal}" transform="rotate(${tilt} ${x} 280)"/>`);
    for (let s = 0; s < 6; s++) {
      add(`<circle cx="${x}" cy="${240 + s * 16}" r="4.5" fill="${c.dark}" transform="rotate(${tilt} ${x} 280)"/>`);
    }
  }
  for (const [x, y] of [[430, 392], [350, 424], [274, 432]]) {
    add(`<circle cx="${x}" cy="${y}" r="21" fill="${c.metal}"/><circle cx="${x}" cy="${y}" r="9" fill="${c.dark}" opacity=".25"/>`);
  }
  add(`<rect x="212" y="222" width="44" height="116" rx="8" fill="${c.metal}"/>`);

  add(`<path d="${HEAD}" fill="${c.neck}"/>`);
  add(`<path d="M628 236L${NUT} 246L${NUT} 314L628 326Z" fill="${c.neck}"/>`);
  for (let n = 1; n <= FRETS; n++) {
    const x = fretX(n).toFixed(1);
    const half = 45 - ((fretX(n) - 628) / (NUT - 628)) * 11;
    add(`<rect x="${x}" y="${(280 - half).toFixed(1)}" width="4" height="${(half * 2).toFixed(1)}" fill="${c.dark}" opacity=".38"/>`);
  }
  for (const n of [3, 5, 7, 9, 12, 15, 17, 19, 21]) {
    const x = ((fretX(n) + fretX(n - 1)) / 2 + 2).toFixed(1);
    const ys = n === 12 ? [262, 298] : [280];
    for (const y of ys) add(`<circle cx="${x}" cy="${y}" r="6.5" fill="${c.dark}"/>`);
  }
  add(`<rect x="${NUT - 4}" y="245" width="9" height="70" fill="${c.metal}"/>`);

  for (let s = 0; s < 6; s++) {
    const y0 = 238 + s * 16.8;
    const y1 = 253 + s * 10.8;
    const px = 1545 - s * 37;
    const py = 204 + s * 2;
    const w = (5.2 - s * 0.7).toFixed(1);
    add(`<rect x="${px - 9}" y="${py - 62}" width="18" height="50" rx="9" fill="${c.metal}"/>`);
    add(`<circle cx="${px}" cy="${py}" r="11" fill="${c.metal}"/>`);
    add(`<path d="M234 ${y0.toFixed(1)}L${NUT} ${y1.toFixed(1)}L${px} ${py}" fill="none" stroke="${c.metal}" stroke-width="${w}" stroke-linejoin="round"/>`);
  }
  return out.join('');
}
