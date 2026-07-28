export type CaptureMode = 'tab' | 'screen';
export type BubbleShape = 'circle' | 'square' | 'rounded';
export type BubbleCorner = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
export type CameraFilter = 'none' | 'vivid' | 'warm' | 'cool' | 'soft' | 'grayscale' | 'sepia';

export interface RecordingOptions {
  mode: CaptureMode;
  mic: boolean;
  /** Capture the tab/system audio output (what you'd hear through the speakers). */
  speaker: boolean;
  camera: boolean;
  bubbleShape: BubbleShape;
  bubbleSize: number; // px diameter/side at 1280px canvas width, scales with canvas
  bubbleCorner: BubbleCorner;
  cameraFilter: CameraFilter;
  /** Tab to capture when mode === 'tab'. Ignored for 'screen'. */
  tabId?: number;
  /** Tab that should regain focus once the recorder window is ready (mode === 'tab'). */
  originTabId?: number;
}

export const DEFAULT_RECORDING_OPTIONS: RecordingOptions = {
  mode: 'tab',
  mic: true,
  speaker: true,
  camera: true,
  bubbleShape: 'circle',
  bubbleSize: 160,
  bubbleCorner: 'bottom-left',
  cameraFilter: 'none',
};

/** bubbleSize is defined relative to a 1280px-wide canvas baseline (see drawBubble). */
export const BUBBLE_SIZE_MIN = 80;
export const BUBBLE_SIZE_MAX = 320;
export const BUBBLE_SIZE_BASELINE = 1280;

export function clampBubbleSize(size: number): number {
  return Math.min(BUBBLE_SIZE_MAX, Math.max(BUBBLE_SIZE_MIN, size));
}

/** Fields the recorder's setup screen owns and persists between sessions. */
export const RECORDER_PREFS_KEYS = [
  'mic',
  'speaker',
  'camera',
  'bubbleShape',
  'bubbleSize',
  'bubbleCorner',
  'cameraFilter',
] as const satisfies readonly (keyof RecordingOptions)[];

export const RECORDER_PREFS_STORAGE_KEY = 'recorderPrefs';
