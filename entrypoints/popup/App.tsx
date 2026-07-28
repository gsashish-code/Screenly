import { useEffect, useState } from 'react';
import { ArrowRightIcon, BrowserTabIcon, MonitorIcon, RecordIcon } from '@/components/Icons';
import { MSG } from '@/lib/messaging';
import { DEFAULT_RECORDING_OPTIONS, type CaptureMode, type RecordingOptions } from '@/lib/types';
import './App.css';

const LAST_MODE_KEY = 'lastMode';

const MODES: { value: CaptureMode; label: string; desc: string; Icon: typeof BrowserTabIcon }[] = [
  { value: 'tab', label: 'This Tab', desc: 'Just the current tab', Icon: BrowserTabIcon },
  { value: 'screen', label: 'Screen / Window', desc: 'Whole screen or an app', Icon: MonitorIcon },
];

function App() {
  const [mode, setMode] = useState<CaptureMode>(DEFAULT_RECORDING_OPTIONS.mode);
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    browser.storage.local.get(LAST_MODE_KEY).then((res) => {
      const saved = res[LAST_MODE_KEY] as CaptureMode | undefined;
      if (saved) setMode(saved);
    });
  }, []);

  async function goToSetup() {
    setStarting(true);
    try {
      await browser.storage.local.set({ [LAST_MODE_KEY]: mode });

      const options: RecordingOptions = { ...DEFAULT_RECORDING_OPTIONS, mode };
      if (mode === 'tab') {
        const [activeTab] = await browser.tabs.query({ active: true, currentWindow: true });
        options.tabId = activeTab?.id;
        options.originTabId = activeTab?.id;
      }

      await browser.runtime.sendMessage({ type: MSG.START_RECORDING, options });
      window.close();
    } finally {
      setStarting(false);
    }
  }

  return (
    <main className="popup">
      <header className="popup-header">
        <span className="logo">
          <RecordIcon size={13} />
        </span>
        <div>
          <h1>Screenly</h1>
          <p className="tagline">Screen &amp; cam recorder</p>
        </div>
      </header>

      <label className="section-label">Record</label>
      <div className="mode-grid">
        {MODES.map((m) => (
          <button
            key={m.value}
            className={mode === m.value ? 'mode-card active' : 'mode-card'}
            onClick={() => setMode(m.value)}
            type="button"
          >
            <span className="mode-icon">
              <m.Icon size={18} />
            </span>
            <span className="mode-label">{m.label}</span>
            <span className="mode-desc">{m.desc}</span>
          </button>
        ))}
      </div>

      <p className="hint">
        Choose camera, microphone, filters and framing on the next screen — with a live preview.
      </p>

      <button className="start-btn" onClick={goToSetup} disabled={starting} type="button">
        {starting ? 'Opening…' : 'Continue'}
        {!starting && <ArrowRightIcon size={15} />}
      </button>
    </main>
  );
}

export default App;
