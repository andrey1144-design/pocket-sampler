import type { SampleInfo } from '../audio/engine';

interface Props {
  pads: (SampleInfo | null)[];
  onLoad: (index: number) => void;
  onPreview: (index: number) => void;
  onClear: (index: number) => void;
}

export default function SamplesList({ pads, onLoad, onPreview, onClear }: Props) {
  return (
    <ul className="samples">
      {pads.map((info, index) => (
        <li key={index} className="sample-row">
          <span className="sample-num">{index + 1}</span>
          <span className="sample-text">
            <span className="sample-name">{info ? info.name : 'Empty'}</span>
            {info && <span className="sample-dur">{info.duration.toFixed(2)} s</span>}
          </span>
          <span className="sample-actions">
            {info && (
              <button type="button" className="small" onClick={() => onPreview(index)}>
                Play
              </button>
            )}
            <button type="button" className="small" onClick={() => onLoad(index)}>
              {info ? 'Replace' : 'Load'}
            </button>
            {info && (
              <button type="button" className="small danger" onClick={() => onClear(index)}>
                Clear
              </button>
            )}
          </span>
        </li>
      ))}
    </ul>
  );
}
