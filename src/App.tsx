import { useCallback, useEffect, useRef, useState } from 'react';
import { engine, PAD_COUNT } from './audio/engine';
import type { SampleInfo } from './audio/engine';
import { deletePad, loadAllPads, requestPersistence, savePad } from './storage/sampleStore';
import PadGrid from './components/PadGrid';
import type { Mode } from './components/PadGrid';
import SamplesList from './components/SamplesList';
import BottomNav from './components/BottomNav';
import type { Tab } from './components/BottomNav';

export default function App() {
  const [tab, setTab] = useState<Tab>('pads');
  const [mode, setMode] = useState<Mode>('play');
  const [pads, setPads] = useState<(SampleInfo | null)[]>(() => Array.from({ length: PAD_COUNT }, () => null));
  const [active, setActive] = useState<ReadonlySet<number>>(() => new Set<number>());
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const fileInput = useRef<HTMLInputElement>(null);
  const loadTarget = useRef(0);
  const toastTimer = useRef<number | undefined>(undefined);

  const showToast = useCallback((text: string) => {
    setToast(text);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  // Restore saved samples on start.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const rows = await loadAllPads();
        for (const row of rows) {
          try {
            const buffer = await engine.decode(row.data.slice(0));
            engine.setSample(row.index, buffer, row.name);
          } catch {
            /* skip a file that no longer decodes */
          }
        }
        if (!cancelled) setPads(engine.getAllInfo());
      } catch {
        /* storage unavailable: the app still works, samples just will not persist */
      }
    })();
    requestPersistence();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleDown = useCallback(
    (index: number) => {
      engine.unlock();
      if (mode !== 'play') return;
      const played = engine.trigger(index);
      setActive((prev) => new Set(prev).add(index));
      if (!played) showToast(`Pad ${index + 1} is empty. Switch to LOAD to add a sample.`);
    },
    [mode, showToast]
  );

  const handleUp = useCallback((index: number) => {
    engine.unlock();
    setActive((prev) => {
      if (!prev.has(index)) return prev;
      const next = new Set(prev);
      next.delete(index);
      return next;
    });
  }, []);

  const openPicker = useCallback((index: number) => {
    engine.unlock();
    loadTarget.current = index;
    fileInput.current?.click();
  }, []);

  const handleTap = useCallback(
    (index: number) => {
      if (mode === 'load') openPicker(index);
    },
    [mode, openPicker]
  );

  const handleFiles = useCallback(
    async (files: File[]) => {
      if (files.length === 0) return;
      setBusy(true);
      const start = loadTarget.current;
      const failed: string[] = [];
      let loaded = 0;
      let saveFailed = false;
      const room = PAD_COUNT - start;
      for (let k = 0; k < Math.min(files.length, room); k++) {
        const file = files[k];
        const index = start + k;
        try {
          const bytes = await file.arrayBuffer();
          const buffer = await engine.decode(bytes.slice(0));
          engine.setSample(index, buffer, file.name);
          loaded++;
          try {
            await savePad({ index, name: file.name, data: bytes });
          } catch {
            saveFailed = true;
          }
        } catch {
          failed.push(file.name);
        }
      }
      setPads(engine.getAllInfo());
      setBusy(false);

      // After loading, go back to PLAY so the pad plays on the next tap.
      if (loaded > 0) setMode('play');

      const notes: string[] = [];
      if (loaded > 0) notes.push(`Loaded ${loaded} sample${loaded === 1 ? '' : 's'}. Tap a pad to play.`);
      if (failed.length > 0) notes.push(`Could not read: ${failed.join(', ')}. Try WAV, MP3 or M4A.`);
      if (files.length > room) notes.push(`Only ${room} pad${room === 1 ? '' : 's'} left, extra files skipped.`);
      if (saveFailed) notes.push('Could not save to this device.');
      showToast(notes.join(' '));
    },
    [showToast]
  );

  const handlePreview = useCallback((index: number) => {
    engine.unlock();
    engine.trigger(index);
  }, []);

  const handleClear = useCallback((index: number) => {
    engine.clearSample(index);
    setPads(engine.getAllInfo());
    deletePad(index).catch(() => {});
  }, []);

  return (
    <div className="app">
      <header className="top-bar">
        <h1>{tab === 'pads' ? 'Pocket Sampler' : 'Samples'}</h1>
        {tab === 'pads' && (
          <div className="segmented" role="group" aria-label="Pad mode">
            <button type="button" className={mode === 'play' ? 'seg on' : 'seg'} onClick={() => setMode('play')}>
              PLAY
            </button>
            <button type="button" className={mode === 'load' ? 'seg on' : 'seg'} onClick={() => setMode('load')}>
              LOAD
            </button>
          </div>
        )}
      </header>

      <main className={tab === 'pads' ? 'main pads-main' : 'main list-main'}>
        {tab === 'pads' ? (
          <>
            <PadGrid pads={pads} active={active} mode={mode} onDown={handleDown} onUp={handleUp} onTap={handleTap} />
            <p className="hint">
              {mode === 'load' ? 'Tap a pad, then choose audio files from your iPhone.' : 'Tap the pads to play.'}
            </p>
          </>
        ) : (
          <SamplesList pads={pads} onLoad={openPicker} onPreview={handlePreview} onClear={handleClear} />
        )}
      </main>

      <BottomNav tab={tab} onChange={setTab} />

      <input
        ref={fileInput}
        type="file"
        className="file-input"
        accept="audio/*,.wav,.mp3,.m4a,.aac,.aif,.aiff,.caf,.flac"
        multiple
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          e.target.value = '';
          void handleFiles(files);
        }}
      />

      {busy && <div className="busy">Loading…</div>}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
