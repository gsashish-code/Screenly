import {
  MSG,
  PENDING_RECORDING_KEY,
  type FocusTabMessage,
  type GetTabStreamIdMessage,
  type GetTabStreamIdResponse,
  type StartRecordingMessage,
} from '@/lib/messaging';
import type { RecordingOptions } from '@/lib/types';

export default defineBackground(() => {
  browser.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (!message || typeof message !== 'object') return undefined;

    if (message.type === MSG.START_RECORDING) {
      handleStartRecording((message as StartRecordingMessage).options);
      return undefined;
    }

    if (message.type === MSG.GET_TAB_STREAM_ID) {
      const { targetTabId, consumerTabId } = message as GetTabStreamIdMessage;
      chrome.tabCapture.getMediaStreamId(
        { targetTabId, consumerTabId },
        (streamId) => {
          const response: GetTabStreamIdResponse = {
            streamId,
            error: chrome.runtime.lastError?.message,
          };
          sendResponse(response);
        },
      );
      return true; // keep the message channel open for the async sendResponse
    }

    if (message.type === MSG.FOCUS_TAB) {
      const { tabId } = message as FocusTabMessage;
      browser.tabs.update(tabId, { active: true }).catch(() => {});
      return undefined;
    }

    return undefined;
  });
});

async function handleStartRecording(options: RecordingOptions) {
  await browser.storage.session.set({ [PENDING_RECORDING_KEY]: options });
  await browser.tabs.create({
    url: browser.runtime.getURL('/recorder.html' as any),
    active: true,
  });
}
