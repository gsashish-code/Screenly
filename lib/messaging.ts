import type { RecordingOptions } from '@/lib/types';

export const MSG = {
  START_RECORDING: 'start-recording',
  GET_TAB_STREAM_ID: 'get-tab-stream-id',
  FOCUS_TAB: 'focus-tab',
} as const;

export interface StartRecordingMessage {
  type: typeof MSG.START_RECORDING;
  options: RecordingOptions;
}

export interface GetTabStreamIdMessage {
  type: typeof MSG.GET_TAB_STREAM_ID;
  targetTabId: number;
  consumerTabId: number;
}

export interface GetTabStreamIdResponse {
  streamId?: string;
  error?: string;
}

export interface FocusTabMessage {
  type: typeof MSG.FOCUS_TAB;
  tabId: number;
}

export const PENDING_RECORDING_KEY = 'pendingRecording';
