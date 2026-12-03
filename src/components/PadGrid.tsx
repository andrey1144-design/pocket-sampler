import type { CSSProperties } from 'react';
import type { SampleInfo } from '../audio/engine';

export type Mode = 'play' | 'load';

interface Props {
  pads: (SampleInfo | null)[];
  active: ReadonlySet<number>;
  mode: Mode;
  onDown: (index: number) => void;
  onUp: (index: number) => void;
  onTap: (index: number) => void;
}

// Pad 1 is bottom-left, like on a hardware sampler. Rows are listed top to bottom.
const ROW_HUES = [265, 165, 42, 12]; // top row ... bottom row
const ORDER: number[] = [];
for (let row = 3; row >= 0; row--) {
  for (let col = 0; col < 4; col++) ORDER.push(row * 4 + col);
}

export default function PadGrid({ pads, active, mode, onDown, onUp, onTap }: Props) {
  return (
    <div className="pad-grid">
      {ORDER.map((index) => {
        const info = pads[index];
        const hue = ROW_HUES[3 - Math.floor(index / 4)];
        const classes = ['pad'];
        if (info) classes.push('loaded');
        if (active.has(index)) classes.push('active');
        if (mode === 'load') classes.push('load-mode');
        return (
          <button
            key={index}
            type="button"
            className={classes.join(' ')}
            style={{ '--h': hue } as CSSProperties}
            onPointerDown={() => onDown(index)}
            onPointerUp={() => onUp(index)}
            onPointerCancel={() => onUp(index)}
            onPointerLeave={() => onUp(index)}
            onClick={() => onTap(index)}
            onContextMenu={(e) => e.preventDefault()}
            aria-label={info ? `Pad ${index + 1}, ${info.name}` : `Pad ${index + 1}, empty`}
          >
            <span className="pad-num">{index + 1}</span>
            <span className="pad-name">{info ? info.name : mode === 'load' ? '+' : ''}</span>
          </button>
        );
      })}
    </div>
  );
}
