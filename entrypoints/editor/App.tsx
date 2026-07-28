import { useEffect, useRef, useState } from 'react';
import {
  DownloadIcon,
  PauseIcon,
  PlayIcon,
  ScissorsIcon,
  TrashIcon,
} from '@/components/Icons';
import { Spinner } from '@/components/Spinner';
import { deleteRecording, getRecording, saveRecording, type StoredRecording } from '@/lib/db';
import { formatTime, pickMimeType, resolveVideoDuration, seekVideo } from '@/lib/media';
import './App.css';

function formatFilename(createdAt: number): string {
  const d = new Date(createdAt);
  const pad = (n: number) => n.toString().padStart(2, '0');
  return `screenly-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}.webm`;
}

interface TimelineProps {
  duration: number;
  currentTime: number;
  trimStart: number;
  trimEnd: number;
  disabled?: boolean;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onSeek: (t: number) => void;
  onTrimStartChange: (t: number) => void;
  onTrimEndChange: (t: number) => void;
}

function Timeline({
  duration,
  currentTime,
  trimStart,
  trimEnd,
  disabled,
  isPlaying,
  onTogglePlay,
  onSeek,
  onTrimStartChange,
  onTrimEndChange,
}: TimelineProps) {
  const trackRef = useRef<HTMLDivElement>(null);

  function timeFromClientX(clientX: number): number {
    const track = trackRef.current;
    if (!track || duration <= 0) return 0;
    const rect = track.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    return ratio * duration;
  }

  function startDrag(kind: 'start' | 'end' | 'seek', e: React.PointerEvent) {
    if (disabled || duration <= 0) return;
    e.stopPropagation();
    const apply = (clientX: number) => {
      const t = timeFromClientX(clientX);
      if (kind === 'start') onTrimStartChange(Math.min(t, trimEnd - 0.2));
      else if (kind === 'end') onTrimEndChange(Math.max(t, trimStart + 0.2));
      else onSeek(t);
    };
    apply(e.clientX);
    const move = (ev: PointerEvent) => apply(ev.clientX);
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  }

  const pct = (t: number) => (duration > 0 ? (Math.min(t, duration) / duration) * 100 : 0);
  const startPct = pct(trimStart);
  const endPct = pct(trimEnd);

  return (
    <div className="timeline-bar">
      <button
        type="button"
        className="timeline-play"
        onClick={onTogglePlay}
        disabled={disabled || duration <= 0}
        aria-label={isPlaying ? 'Pause' : 'Play'}
      >
        {isPlaying ? <PauseIcon size={13} /> : <PlayIcon size={13} />}
      </button>

      <div
        className={disabled ? 'timeline disabled' : 'timeline'}
        ref={trackRef}
        onPointerDown={(e) => startDrag('seek', e)}
      >
        <div className="timeline-ruler" />
        <div className="timeline-dim" style={{ left: 0, width: `${startPct}%` }} />
        <div className="timeline-dim" style={{ left: `${endPct}%`, width: `${100 - endPct}%` }} />
        <div className="timeline-playhead" style={{ left: `${pct(currentTime)}%` }} />

        <div
          className="timeline-handle"
          style={{ left: `${startPct}%` }}
          onPointerDown={(e) => startDrag('start', e)}
        >
          <span className="handle-tooltip">{formatTime(trimStart)}</span>
          <span className="handle-grip" />
        </div>
        <div
          className="timeline-handle"
          style={{ left: `${endPct}%` }}
          onPointerDown={(e) => startDrag('end', e)}
        >
          <span className="handle-tooltip">{formatTime(trimEnd)}</span>
          <span className="handle-grip" />
        </div>
      </div>
    </div>
  );
}

function App() {
  const [recording, setRecording] = useState<StoredRecording | null | undefined>(undefined);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoReady, setVideoReady] = useState(false);
  const [deleted, setDeleted] = useState(false);

  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);

  const videoRef = useRef<HTMLVideoElement>(null);
  const previewEndRef = useRef<number | null>(null);

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('id');
    if (!id) {
      setRecording(null);
      return;
    }
    getRecording(id).then((rec) => {
      setRecording(rec ?? null);
      if (rec) setVideoUrl(URL.createObjectURL(rec.blob));
    });
    return () => {
      setVideoUrl((url) => {
        if (url) URL.revokeObjectURL(url);
        return url;
      });
    };
  }, []);

  async function handleLoadedMetadata() {
    const video = videoRef.current;
    if (!video) return;
    // Resolve the real duration (see resolveVideoDuration) before starting
    // playback, so the seek-to-end trick doesn't race with autoplay.
    const dur = await resolveVideoDuration(video);
    setDuration(dur);
    setTrimStart(0);
    setTrimEnd(dur);
    video.play().catch(() => {});
  }

  function handleTimeUpdate() {
    const video = videoRef.current;
    if (!video) return;
    setCurrentTime(video.currentTime);
    if (previewEndRef.current !== null && video.currentTime >= previewEndRef.current) {
      video.pause();
      previewEndRef.current = null;
    }
  }

  function handleSeek(t: number) {
    const video = videoRef.current;
    if (!video) return;
    previewEndRef.current = null;
    video.currentTime = t;
    setCurrentTime(t);
  }

  function togglePlay() {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) video.play();
    else video.pause();
  }

  function handlePreviewTrim() {
    const video = videoRef.current;
    if (!video) return;
    previewEndRef.current = trimEnd;
    video.currentTime = trimStart;
    video.play();
  }

  function resetTrim() {
    previewEndRef.current = null;
    setTrimStart(0);
    setTrimEnd(duration);
  }

  const trimmed = trimStart > 0.05 || trimEnd < duration - 0.05;

  async function handleExportTrim() {
    const video = videoRef.current;
    if (!video || !recording || !trimmed) return;

    setExporting(true);
    setExportProgress(trimStart);
    try {
      video.pause();
      previewEndRef.current = null;
      await seekVideo(video, trimStart);

      const stream = (video as HTMLVideoElement & { captureStream: () => MediaStream }).captureStream();
      const mimeType = pickMimeType();
      const chunks: Blob[] = [];
      const mediaRecorder = new MediaRecorder(stream, { mimeType });
      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };
      const stopped = new Promise<void>((resolve) => {
        mediaRecorder.onstop = () => resolve();
      });

      mediaRecorder.start(250);
      await video.play();

      await new Promise<void>((resolve) => {
        const onTick = () => {
          setExportProgress(video.currentTime);
          if (video.currentTime >= trimEnd) {
            video.pause();
            video.removeEventListener('timeupdate', onTick);
            resolve();
          }
        };
        video.addEventListener('timeupdate', onTick);
      });

      mediaRecorder.stop();
      await stopped;

      const newBlob = new Blob(chunks, { type: mimeType });
      const newDurationMs = Math.max(0, (trimEnd - trimStart) * 1000);
      const updated: StoredRecording = { ...recording, blob: newBlob, durationMs: newDurationMs };
      await saveRecording(updated);

      setVideoReady(false);
      setVideoUrl((old) => {
        if (old) URL.revokeObjectURL(old);
        return URL.createObjectURL(newBlob);
      });
      setRecording(updated);
    } finally {
      setExporting(false);
    }
  }

  async function handleDelete() {
    if (!recording) return;
    await deleteRecording(recording.id);
    setDeleted(true);
  }

  if (recording === undefined) {
    return (
      <main className="editor editor-center">
        <Spinner size={36} label="Loading recording…" />
      </main>
    );
  }

  if (recording === null || deleted) {
    return (
      <main className="editor editor-center">
        <p className="status">
          {deleted ? 'Recording deleted.' : "Recording not found — it may have expired."}
        </p>
      </main>
    );
  }

  return (
    <main className="editor">
      <div className="video-area">
        <video
          ref={videoRef}
          src={videoUrl ?? undefined}
          controls
          className="player"
          style={{ visibility: videoReady ? 'visible' : 'hidden' }}
          onLoadedData={() => setVideoReady(true)}
          onLoadedMetadata={handleLoadedMetadata}
          onTimeUpdate={handleTimeUpdate}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
        />
        {!videoReady && (
          <div className="player-loading">
            <Spinner label="Loading video…" />
          </div>
        )}
        {exporting && (
          <div className="player-loading">
            <Spinner
              label={`Trimming… ${formatTime(exportProgress - trimStart)} / ${formatTime(trimEnd - trimStart)}`}
            />
          </div>
        )}
      </div>

      <div className="toolbar">
        <div className="toolbar-row meta-row">
          <span>{new Date(recording.createdAt).toLocaleString()}</span>
          <span>{formatTime(duration)}</span>
        </div>

        <div className="trim-card">
          <div className="trim-card-header">
            <span className="trim-title">Trim</span>
            <span className="trim-range">
              {formatTime(trimStart)} – {formatTime(trimEnd)}
              {trimmed && ` · ${formatTime(trimEnd - trimStart)}`}
            </span>
          </div>

          <Timeline
            duration={duration}
            currentTime={currentTime}
            trimStart={trimStart}
            trimEnd={trimEnd}
            disabled={exporting}
            isPlaying={isPlaying}
            onTogglePlay={togglePlay}
            onSeek={handleSeek}
            onTrimStartChange={setTrimStart}
            onTrimEndChange={setTrimEnd}
          />

          <div className="trim-buttons">
            <button className="ctrl" onClick={handlePreviewTrim} disabled={exporting} type="button">
              <PlayIcon size={11} />
              Preview
            </button>
            <button className="ctrl" onClick={resetTrim} disabled={exporting || !trimmed} type="button">
              Reset
            </button>
            <button
              className="ctrl accent"
              onClick={handleExportTrim}
              disabled={exporting || !trimmed}
              type="button"
            >
              <ScissorsIcon size={12} />
              {exporting ? 'Trimming…' : 'Trim & Save'}
            </button>
          </div>
        </div>

        <div className="toolbar-row actions">
          <a
            className="primary"
            href={videoUrl ?? undefined}
            download={formatFilename(recording.createdAt)}
          >
            <DownloadIcon size={14} />
            Download
          </a>
          <button className="ghost" onClick={handleDelete} type="button">
            <TrashIcon size={14} />
            Delete
          </button>
        </div>
      </div>
    </main>
  );
}

export default App;
