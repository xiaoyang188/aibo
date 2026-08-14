/** Monoline ROBOR wordmark. viewBox 0 0 1280 220 */
export type RoborLetter = { d: string };

export const ROBOR_VIEW = { width: 1280, height: 220 };

export const ROBOR_LETTERS: RoborLetter[] = [
  {
    d: [
      'M 40 28 L 40 192',
      'M 40 28 L 152 28 C 202 28 232 62 232 102 C 232 142 202 172 152 172 L 40 172',
      'M 136 172 L 232 192',
    ].join(' '),
  },
  {
    d: 'M 392 28 C 324 28 276 70 276 110 C 276 150 324 192 392 192 C 460 192 508 150 508 110 C 508 70 460 28 392 28',
  },
  {
    d: [
      'M 552 28 L 552 192',
      'M 552 28 L 652 28 C 698 28 724 54 724 86 C 724 114 700 132 656 132 L 552 132',
      'M 552 132 L 664 132 C 714 132 744 156 744 176 C 744 192 716 192 664 192 L 552 192',
    ].join(' '),
  },
  {
    d: 'M 904 28 C 836 28 788 70 788 110 C 788 150 836 192 904 192 C 972 192 1020 150 1020 110 C 1020 70 972 28 904 28',
  },
  {
    d: [
      'M 1064 28 L 1064 192',
      'M 1064 28 L 1176 28 C 1226 28 1256 62 1256 102 C 1256 142 1226 172 1176 172 L 1064 172',
      'M 1160 172 L 1256 192',
    ].join(' '),
  },
];

export type RoborStroke = {
  points: number[][];
  length: number;
  letterIndex: number;
};

function sampleSubpath(d: string, stepPx = 1.6): RoborStroke {
  const el = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  el.setAttribute('d', d);
  const total = el.getTotalLength();
  const n = Math.max(2, Math.ceil(total / stepPx));
  const points: number[][] = [];
  for (let i = 0; i <= n; i++) {
    const p = el.getPointAtLength((total * i) / n);
    points.push([p.x, p.y]);
  }
  return { points, length: total, letterIndex: 0 };
}

export function letterStrokes(): RoborStroke[] {
  const out: RoborStroke[] = [];
  ROBOR_LETTERS.forEach((letter, letterIndex) => {
    const parts = letter.d
      .split(/(?=[Mm])/)
      .map((s) => s.trim())
      .filter(Boolean);
    for (const part of parts) {
      const stroke = sampleSubpath(part);
      stroke.letterIndex = letterIndex;
      out.push(stroke);
    }
  });
  return out;
}
