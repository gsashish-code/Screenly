import { useEffect, useRef, useState } from 'react';
import {
  CameraIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CircleShapeIcon,
  CornerIcon,
  FilterIcon,
  LayoutGridIcon,
  MicIcon,
  PauseIcon,
  PlayIcon,
  RecordIcon,
  RoundedShapeIcon,
  ShapesIcon,
  SizeIcon,
  SpeakerIcon,
  SquareShapeIcon,
  StopIcon,
} from '@/components/Icons';
import { Spinner } from '@/components/Spinner';
import { Toggle } from '@/components/Toggle';
import { saveRecording } from '@/lib/db';
import { CAMERA_FILTERS, getCameraFilterCss } from '@/lib/filters';
import { pickMimeType } from '@/lib/media';
import { MSG, PENDING_RECORDING_KEY, type GetTabStreamIdResponse } from '@/lib/messaging';
import {
  BUBBLE_SIZE_BASELINE,
  BUBBLE_SIZE_MAX,
  BUBBLE_SIZE_MIN,
  clampBubbleSize,
  DEFAULT_RECORDING_OPTIONS,
  RECORDER_PREFS_KEYS,
  RECORDER_PREFS_STORAGE_KEY,
  type BubbleCorner,
  type BubbleShape,
  type CameraFilter,
  type RecordingOptions,
} from '@/lib/types';
import './App.css';

type Phase = 'loading' | 'setup' | 'requesting' | 'recording' | 'paused' | 'finishing' | 'error';

interface Streams {
  display?: MediaStream;
  cam?: MediaStream;
  mic?: MediaStream;
  combined?: MediaStream;
}

const CORNERS: BubbleCorner[] = ['top-left', 'top-right', 'bottom-left', 'bottom-right'];

const SHAPES: { value: BubbleShape; label: string; Icon: typeof CircleShapeIcon }[] = [
  { value: 'circle', label: 'Circle', Icon: CircleShapeIcon },
  { value: 'rounded', label: 'Rounded', Icon: RoundedShapeIcon },
  { value: 'square', label: 'Square', Icon: SquareShapeIcon },
];

function roundRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
}

function drawBubble(
  ctx: CanvasRenderingContext2D,
  video: HTMLVideoElement,
  canvasWidth: number,
  canvasHeight: number,
  shape: BubbleShape,
  corner: BubbleCorner,
  baseSize: number,
  filter: CameraFilter,
) {
  if (!video.videoWidth) return;
  const scale = canvasWidth / 1280;
  const size = baseSize * scale;
  const margin = 32 * scale;
  let x = margin;
  let y = margin;
  if (corner === 'top-right' || corner === 'bottom-right') x = canvasWidth - size - margin;
  if (corner === 'bottom-left' || corner === 'bottom-right') y = canvasHeight - size - margin;

  const tracePath = () => {
    ctx.beginPath();
    if (shape === 'circle') {
      ctx.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2);
    } else if (shape === 'rounded') {
      roundRectPath(ctx, x, y, size, size, size * 0.18);
    } else {
      ctx.rect(x, y, size, size);
    }
    ctx.closePath();
  };

  ctx.save();
  tracePath();
  ctx.clip();
  ctx.filter = getCameraFilterCss(filter);

  const vw = video.videoWidth;
  const vh = video.videoHeight;
  const srcSize = Math.min(vw, vh);
  const sx = (vw - srcSize) / 2;
  const sy = (vh - srcSize) / 2;
  // mirror the webcam feed horizontally, like a selfie camera
  ctx.translate(x + size, y);
  ctx.scale(-1, 1);
  ctx.drawImage(video, sx, sy, srcSize, srcSize, 0, 0, size, size);
  ctx.restore();

  ctx.save();
  ctx.lineWidth = Math.max(2, size * 0.02);
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  tracePath();
  ctx.stroke();
  ctx.restore();
}

function App() {
  const [phase, setPhase] = useState<Phase>('loading');
  const [options, setOptions] = useState<RecordingOptions | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [camPreviewError, setCamPreviewError] = useState('');
  const [elapsedMs, setElapsedMs] = useState(0);
  const [requestStep, setRequestStep] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const displayVideoRef = useRef<HTMLVideoElement>(null);
  const camVideoRef = useRef<HTMLVideoElement>(null);
  const camPreviewRef = useRef<HTMLVideoElement>(null);
  const camStreamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const drawTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const streamsRef = useRef<Streams>({});
  const audioCtxRef = useRef<AudioContext | null>(null);
  const elapsedMsRef = useRef(0);

  useEffect(() => {
    (async () => {
      const [sessionRes, localRes] = await Promise.all([
        browser.storage.session.get(PENDING_RECORDING_KEY),
        browser.storage.local.get(RECORDER_PREFS_STORAGE_KEY),
      ]);
      const pending = sessionRes[PENDING_RECORDING_KEY] as RecordingOptions | undefined;
      if (!pending) {
        setErrorMsg('No recording target found. Please start again from the extension popup.');
        setPhase('error');
        return;
      }
      const prefs = (localRes[RECORDER_PREFS_STORAGE_KEY] as Partial<RecordingOptions>) ?? {};
      const merged: RecordingOptions = {
        ...DEFAULT_RECORDING_OPTIONS,
        ...prefs,
        mode: pending.mode,
        tabId: pending.tabId,
        originTabId: pending.originTabId,
      };
      merged.bubbleSize = clampBubbleSize(merged.bubbleSize);
      setOptions(merged);
      setPhase('setup');
    })();
    return () => cleanupStreams();
  }, []);

  // Live camera preview during setup: request/release getUserMedia purely to
  // show what the bubble will look like — nothing else starts from this.
  useEffect(() => {
    if (phase !== 'setup' || !options) return;
    if (!options.camera) {
      if (camStreamRef.current) {
        camStreamRef.current.getTracks().forEach((t) => t.stop());
        camStreamRef.current = null;
      }
      return;
    }
    if (camStreamRef.current) return;

    let cancelled = false;
    setCamPreviewError('');
    navigator.mediaDevices
      .getUserMedia({ video: { width: 480, height: 480, facingMode: 'user' } })
      .then((stream) => {
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        camStreamRef.current = stream;
        const el = camPreviewRef.current;
        if (el) {
          el.srcObject = stream;
          el.play().catch(() => {});
        }
      })
      .catch((err) => {
        console.error(err);
        setCamPreviewError('Camera unavailable — check site permissions.');
        setOptions((prev) => (prev ? { ...prev, camera: false } : prev));
      });

    return () => {
      cancelled = true;
    };
  }, [phase, options?.camera]);

  useEffect(() => {
    if (phase !== 'recording') return;
    const id = setInterval(() => {
      setElapsedMs((e) => {
        const next = e + 500;
        elapsedMsRef.current = next;
        return next;
      });
    }, 500);
    return () => clearInterval(id);
  }, [phase]);

  function update<K extends keyof RecordingOptions>(key: K, value: RecordingOptions[K]) {
    setOptions((prev) => (prev ? { ...prev, [key]: value } : prev));
  }

  async function closeSelf() {
    try {
      const tab = await browser.tabs.getCurrent();
      if (tab?.id !== undefined) {
        await browser.tabs.remove(tab.id);
        return;
      }
    } catch {
      // fall through
    }
    window.close();
  }

  function cleanupStreams() {
    if (drawTimerRef.current) clearInterval(drawTimerRef.current);
    drawTimerRef.current = null;
    const s = streamsRef.current;
    [s.display, s.cam, s.mic, s.combined].forEach((stream) => {
      stream?.getTracks().forEach((t) => t.stop());
    });
    if (camStreamRef.current) {
      camStreamRef.current.getTracks().forEach((t) => t.stop());
      camStreamRef.current = null;
    }
    audioCtxRef.current?.close().catch(() => {});
    audioCtxRef.current = null;
    streamsRef.current = {};
  }

  async function finishRecording(mimeType: string) {
    const blob = new Blob(chunksRef.current, { type: mimeType });
    const id = crypto.randomUUID();
    await saveRecording({
      id,
      blob,
      createdAt: Date.now(),
      durationMs: elapsedMsRef.current,
      mimeType,
    });
    cleanupStreams();
    await browser.tabs.create({ url: browser.runtime.getURL(`/editor.html?id=${id}` as any) });
    await closeSelf();
  }

  async function persistPrefs(o: RecordingOptions) {
    const prefs: Partial<RecordingOptions> = {};
    for (const key of RECORDER_PREFS_KEYS) {
      (prefs as Record<string, unknown>)[key] = o[key];
    }
    await browser.storage.local.set({ [RECORDER_PREFS_STORAGE_KEY]: prefs });
  }

  async function beginCapture() {
    if (!options) return;
    setPhase('requesting');
    try {
      await persistPrefs(options);

      // Ask for the "easy to miss" address-bar permission prompts (camera,
      // mic) first, so the screen/tab picker — an unmissable full dialog —
      // is always the last thing the user has to act on. Recording starts
      // the instant they pick a source, with no pending prompts left behind it.
      let camStream: MediaStream | null = null;
      if (options.camera) {
        setRequestStep('Preparing camera…');
        camStream =
          camStreamRef.current ??
          (await navigator.mediaDevices.getUserMedia({
            video: { width: 480, height: 480, facingMode: 'user' },
          }));
        camStreamRef.current = camStream;
      }

      let micStream: MediaStream | null = null;
      if (options.mic) {
        setRequestStep('Requesting microphone access…');
        micStream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true },
        });
      }

      let displayStream: MediaStream;
      let tabAudio: MediaStream | null = null;

      if (options.mode === 'screen') {
        setRequestStep('Choose what to share…');
        displayStream = await navigator.mediaDevices.getDisplayMedia({
          video: { frameRate: 30 },
          audio: options.speaker,
        });
      } else {
        setRequestStep('Capturing this tab…');
        const currentTab = await browser.tabs.getCurrent();
        if (!currentTab?.id || !options.tabId) {
          throw new Error('Could not resolve which tab to capture.');
        }
        const res = (await browser.runtime.sendMessage({
          type: MSG.GET_TAB_STREAM_ID,
          targetTabId: options.tabId,
          consumerTabId: currentTab.id,
        })) as GetTabStreamIdResponse;
        if (!res?.streamId) throw new Error(res?.error || 'Failed to capture the tab.');

        const tabConstraints: MediaStreamConstraints = options.speaker
          ? ({
              video: {
                mandatory: {
                  chromeMediaSource: 'tab',
                  chromeMediaSourceId: res.streamId,
                  maxFrameRate: 30,
                },
              },
              audio: {
                mandatory: { chromeMediaSource: 'tab', chromeMediaSourceId: res.streamId },
              },
            } as unknown as MediaStreamConstraints)
          : ({
              video: {
                mandatory: {
                  chromeMediaSource: 'tab',
                  chromeMediaSourceId: res.streamId,
                  maxFrameRate: 30,
                },
              },
            } as unknown as MediaStreamConstraints);

        displayStream = await navigator.mediaDevices.getUserMedia(tabConstraints);
        tabAudio = options.speaker ? displayStream : null;

        if (options.originTabId) {
          browser.runtime
            .sendMessage({ type: MSG.FOCUS_TAB, tabId: options.originTabId })
            .catch(() => {});
        }
      }

      setRequestStep('Starting recorder…');
      streamsRef.current = {
        display: displayStream,
        cam: camStream ?? undefined,
        mic: micStream ?? undefined,
      };

      const displayVideo = displayVideoRef.current!;
      displayVideo.srcObject = displayStream;
      await displayVideo.play();

      if (camStream) {
        const camVideo = camVideoRef.current!;
        camVideo.srcObject = camStream;
        await camVideo.play();
      }

      const videoTrack = displayStream.getVideoTracks()[0];
      const settings = videoTrack.getSettings();
      const canvas = canvasRef.current!;
      canvas.width = settings.width || 1280;
      canvas.height = settings.height || 720;
      const ctx = canvas.getContext('2d')!;

      // Driven by setInterval rather than requestAnimationFrame: rAF is fully
      // suspended for hidden/background tabs, which would freeze the recording
      // the moment this tab loses focus (e.g. when we refocus the captured tab
      // below). setInterval keeps firing because this tab holds an active
      // media-capture stream, which Chrome exempts from background throttling.
      const draw = () => {
        ctx.drawImage(displayVideo, 0, 0, canvas.width, canvas.height);
        if (camStream && camVideoRef.current) {
          drawBubble(
            ctx,
            camVideoRef.current,
            canvas.width,
            canvas.height,
            options.bubbleShape,
            options.bubbleCorner,
            options.bubbleSize,
            options.cameraFilter,
          );
        }
      };
      draw();
      drawTimerRef.current = setInterval(draw, 1000 / 30);

      const canvasStream = canvas.captureStream(30);

      const audioCtx = new AudioContext();
      audioCtxRef.current = audioCtx;
      const dest = audioCtx.createMediaStreamDestination();
      let hasAudio = false;

      if (tabAudio && tabAudio.getAudioTracks().length) {
        const src = audioCtx.createMediaStreamSource(new MediaStream(tabAudio.getAudioTracks()));
        src.connect(dest);
        // tabCapture mutes the tab's live output, so route it back to the speakers
        src.connect(audioCtx.destination);
        hasAudio = true;
      } else if (displayStream.getAudioTracks().length) {
        const src = audioCtx.createMediaStreamSource(
          new MediaStream(displayStream.getAudioTracks()),
        );
        src.connect(dest);
        hasAudio = true;
      }

      if (micStream && micStream.getAudioTracks().length) {
        const src = audioCtx.createMediaStreamSource(micStream);
        src.connect(dest);
        hasAudio = true;
      }

      const combinedTracks: MediaStreamTrack[] = [...canvasStream.getVideoTracks()];
      if (hasAudio) combinedTracks.push(...dest.stream.getAudioTracks());
      const combined = new MediaStream(combinedTracks);
      streamsRef.current.combined = combined;

      const mimeType = pickMimeType();
      const recorder = new MediaRecorder(combined, { mimeType, videoBitsPerSecond: 5_000_000 });
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => finishRecording(mimeType);
      recorderRef.current = recorder;

      videoTrack.addEventListener('ended', () => stopRecording());

      recorder.start(1000);
      elapsedMsRef.current = 0;
      setElapsedMs(0);
      setPhase('recording');
    } catch (err) {
      console.error(err);
      setErrorMsg(err instanceof Error ? err.message : String(err));
      setPhase('error');
      cleanupStreams();
    }
  }

  function stopRecording() {
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      setPhase('finishing');
      recorder.stop();
    }
  }

  function togglePause() {
    const recorder = recorderRef.current;
    if (!recorder) return;
    if (recorder.state === 'recording') {
      recorder.pause();
      setPhase('paused');
    } else if (recorder.state === 'paused') {
      recorder.resume();
      setPhase('recording');
    }
  }

  const elapsedLabel = formatElapsed(elapsedMs);

  return (
    <main className="recorder">
      <video ref={displayVideoRef} muted playsInline style={{ display: 'none' }} />
      <video ref={camVideoRef} muted playsInline style={{ display: 'none' }} />

      <div className="stage">
      <div className="preview-area">
        <canvas
          ref={canvasRef}
          className="preview"
          style={{ display: phase === 'recording' || phase === 'paused' ? undefined : 'none' }}
        />

        {phase === 'loading' && <Spinner size={32} label="Loading…" />}

        {phase === 'setup' && options && (
          <div className="mock-screen">
            <span className="mock-screen-hint">
              {options.mode === 'tab' ? 'Your tab' : 'Your screen'}
            </span>
            {options.camera && (
              <div
                className={`cam-bubble ${options.bubbleShape} corner-${options.bubbleCorner}`}
                style={{ width: `${(options.bubbleSize / BUBBLE_SIZE_BASELINE) * 100}%` }}
              >
                <video
                  ref={camPreviewRef}
                  muted
                  playsInline
                  style={{ filter: getCameraFilterCss(options.cameraFilter) }}
                />
              </div>
            )}
          </div>
        )}

        {phase === 'requesting' && (
          <Spinner size={32} label={requestStep || 'Waiting for permissions…'} />
        )}

        {phase === 'finishing' && (
          <Spinner size={32} label="Saving recording… this can take a moment for longer videos." />
        )}

        {phase === 'error' && (
          <div className="panel">
            <h1>Something went wrong</h1>
            <p className="error">{errorMsg}</p>
            <button className="ghost" onClick={closeSelf} type="button">
              Close
            </button>
          </div>
        )}
      </div>

      {phase === 'setup' && options && (
        <aside className={sidebarOpen ? 'setup-panel' : 'setup-panel collapsed'}>
          {sidebarOpen ? (
            <>
              <div className="setup-panel-header">
                <div>
                  <h1>Set up your recording</h1>
                  <p className="setup-subtitle">Fine-tune camera, audio and framing.</p>
                </div>
                <button
                  className="collapse-btn"
                  onClick={() => setSidebarOpen(false)}
                  type="button"
                  aria-label="Collapse panel"
                  title="Collapse panel"
                >
                  <ChevronRightIcon size={16} />
                </button>
              </div>

              <div className="setup-scroll">
                {camPreviewError && <p className="error small">{camPreviewError}</p>}

                <div className="setup-card">
                  <Toggle
                    icon={<CameraIcon size={17} />}
                    label="Camera"
                    checked={options.camera}
                    onChange={(v) => update('camera', v)}
                  />
                  <Toggle
                    icon={<MicIcon size={17} />}
                    label="Microphone"
                    checked={options.mic}
                    onChange={(v) => update('mic', v)}
                  />
                  <Toggle
                    icon={<SpeakerIcon size={17} />}
                    label="Speaker"
                    sublabel="Tab / system audio"
                    checked={options.speaker}
                    onChange={(v) => update('speaker', v)}
                  />
                </div>

                {options.camera && (
                  <div className="setup-card">
                    <label className="section-label">
                      <ShapesIcon size={12} />
                      Camera shape
                    </label>
                    <div className="segmented">
                      {SHAPES.map((s) => (
                        <button
                          key={s.value}
                          className={options.bubbleShape === s.value ? 'segment active' : 'segment'}
                          onClick={() => update('bubbleShape', s.value)}
                          type="button"
                        >
                          <s.Icon size={15} />
                          {s.label}
                        </button>
                      ))}
                    </div>

                    <label className="section-label">
                      <SizeIcon size={12} />
                      Size
                    </label>
                    <div className="size-row">
                      <span className="size-tag">S</span>
                      <input
                        type="range"
                        className="size-slider"
                        min={BUBBLE_SIZE_MIN}
                        max={BUBBLE_SIZE_MAX}
                        step={5}
                        value={options.bubbleSize}
                        onChange={(e) => update('bubbleSize', clampBubbleSize(Number(e.target.value)))}
                      />
                      <span className="size-tag">L</span>
                      <span className="size-value">
                        {Math.round((options.bubbleSize / BUBBLE_SIZE_BASELINE) * 100)}%
                      </span>
                    </div>

                    <label className="section-label">
                      <LayoutGridIcon size={12} />
                      Position
                    </label>
                    <div className="corner-grid">
                      {CORNERS.map((c) => (
                        <button
                          key={c}
                          className={options.bubbleCorner === c ? 'corner active' : 'corner'}
                          onClick={() => update('bubbleCorner', c)}
                          type="button"
                          title={c}
                        >
                          <CornerIcon corner={c} size={20} />
                        </button>
                      ))}
                    </div>

                    <label className="section-label">
                      <FilterIcon size={12} />
                      Filter
                    </label>
                    <div className="filter-grid">
                      {CAMERA_FILTERS.map((f) => (
                        <button
                          key={f.value}
                          className={
                            options.cameraFilter === f.value
                              ? 'filter-swatch active'
                              : 'filter-swatch'
                          }
                          onClick={() => update('cameraFilter', f.value)}
                          type="button"
                        >
                          <span className="swatch-preview" style={{ filter: f.css }} />
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="setup-actions">
                <button className="primary" onClick={beginCapture} type="button">
                  <RecordIcon size={13} />
                  Start Recording
                </button>
                <button className="ghost" onClick={closeSelf} type="button">
                  Cancel
                </button>
              </div>
            </>
          ) : (
            <button
              className="expand-btn"
              onClick={() => setSidebarOpen(true)}
              type="button"
              aria-label="Expand setup panel"
              title="Expand setup panel"
            >
              <ChevronLeftIcon size={16} />
            </button>
          )}
        </aside>
      )}
      </div>

      {(phase === 'recording' || phase === 'paused') && (
        <div className="toolbar">
          <div className="controls">
            <span className={phase === 'recording' ? 'rec-dot live' : 'rec-dot'} />
            <span className="timer">{elapsedLabel}</span>
            <button className="ctrl" onClick={togglePause} type="button">
              {phase === 'paused' ? <PlayIcon size={13} /> : <PauseIcon size={13} />}
              {phase === 'paused' ? 'Resume' : 'Pause'}
            </button>
            <button className="ctrl stop" onClick={stopRecording} type="button">
              <StopIcon size={12} />
              Stop
            </button>
          </div>
        </div>
      )}
    </main>
  );
}

function formatElapsed(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  const pad = (n: number) => n.toString().padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

export default App;
