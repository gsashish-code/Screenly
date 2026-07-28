import type { CameraFilter } from '@/lib/types';

export const CAMERA_FILTERS: { value: CameraFilter; label: string; css: string }[] = [
  { value: 'none', label: 'None', css: 'none' },
  { value: 'vivid', label: 'Vivid', css: 'saturate(1.6) contrast(1.12)' },
  { value: 'warm', label: 'Warm', css: 'sepia(0.25) saturate(1.3) brightness(1.05)' },
  { value: 'cool', label: 'Cool', css: 'saturate(1.15) hue-rotate(170deg) brightness(1.02)' },
  { value: 'soft', label: 'Soft', css: 'contrast(0.92) brightness(1.08) saturate(0.95)' },
  { value: 'grayscale', label: 'B&W', css: 'grayscale(1) contrast(1.05)' },
  { value: 'sepia', label: 'Sepia', css: 'sepia(0.75)' },
];

export function getCameraFilterCss(filter: CameraFilter): string {
  return CAMERA_FILTERS.find((f) => f.value === filter)?.css ?? 'none';
}

export function getCameraFilterLabel(filter: CameraFilter): string {
  return CAMERA_FILTERS.find((f) => f.value === filter)?.label ?? 'None';
}
