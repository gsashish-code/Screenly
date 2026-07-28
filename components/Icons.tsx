import type { ReactNode } from 'react';

interface IconProps {
  size?: number;
  className?: string;
}

function strokeIcon(paths: ReactNode, viewBox = '0 0 24 24') {
  return function IconComponent({ size = 18, className }: IconProps) {
    return (
      <svg
        width={size}
        height={size}
        viewBox={viewBox}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
        aria-hidden="true"
      >
        {paths}
      </svg>
    );
  };
}

function fillIcon(paths: ReactNode, viewBox = '0 0 24 24') {
  return function IconComponent({ size = 18, className }: IconProps) {
    return (
      <svg
        width={size}
        height={size}
        viewBox={viewBox}
        fill="currentColor"
        stroke="none"
        className={className}
        aria-hidden="true"
      >
        {paths}
      </svg>
    );
  };
}

export const CameraIcon = strokeIcon(
  <>
    <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
    <circle cx="12" cy="13" r="4" />
  </>,
);

export const MicIcon = strokeIcon(
  <>
    <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
    <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
    <line x1="12" y1="19" x2="12" y2="23" />
    <line x1="8" y1="23" x2="16" y2="23" />
  </>,
);

export const SpeakerIcon = strokeIcon(
  <>
    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
    <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
    <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
  </>,
);

export const CircleShapeIcon = strokeIcon(<circle cx="12" cy="12" r="8" />);
export const RoundedShapeIcon = strokeIcon(<rect x="4" y="4" width="16" height="16" rx="6" />);
export const SquareShapeIcon = strokeIcon(<rect x="4" y="4" width="16" height="16" rx="1.5" />);

export const PlayIcon = fillIcon(<polygon points="6 3 20 12 6 21 6 3" />);
export const PauseIcon = fillIcon(
  <>
    <rect x="6" y="4" width="4" height="16" rx="1" />
    <rect x="14" y="4" width="4" height="16" rx="1" />
  </>,
);
export const StopIcon = fillIcon(<rect x="5" y="5" width="14" height="14" rx="3" />);
export const RecordIcon = fillIcon(<circle cx="12" cy="12" r="7" />);

export const CloseIcon = strokeIcon(
  <>
    <line x1="18" y1="6" x2="6" y2="18" />
    <line x1="6" y1="6" x2="18" y2="18" />
  </>,
);

export const BrowserTabIcon = strokeIcon(
  <>
    <rect x="3" y="4" width="18" height="16" rx="2" />
    <line x1="3" y1="9" x2="21" y2="9" />
  </>,
);

export const MonitorIcon = strokeIcon(
  <>
    <rect x="2" y="3" width="20" height="14" rx="2" />
    <line x1="8" y1="21" x2="16" y2="21" />
    <line x1="12" y1="17" x2="12" y2="21" />
  </>,
);

export const ArrowRightIcon = strokeIcon(
  <>
    <line x1="5" y1="12" x2="19" y2="12" />
    <polyline points="12 5 19 12 12 19" />
  </>,
);

export const ChevronRightIcon = strokeIcon(<polyline points="9 18 15 12 9 6" />);
export const ChevronLeftIcon = strokeIcon(<polyline points="15 18 9 12 15 6" />);

export const SizeIcon = strokeIcon(
  <>
    <polyline points="15 3 21 3 21 9" />
    <polyline points="9 21 3 21 3 15" />
    <line x1="21" y1="3" x2="14" y2="10" />
    <line x1="3" y1="21" x2="10" y2="14" />
  </>,
);

export const SlidersIcon = strokeIcon(
  <>
    <line x1="4" y1="21" x2="4" y2="14" />
    <line x1="4" y1="10" x2="4" y2="3" />
    <line x1="12" y1="21" x2="12" y2="12" />
    <line x1="12" y1="8" x2="12" y2="3" />
    <line x1="20" y1="21" x2="20" y2="16" />
    <line x1="20" y1="12" x2="20" y2="3" />
    <line x1="1" y1="14" x2="7" y2="14" />
    <line x1="9" y1="8" x2="15" y2="8" />
    <line x1="17" y1="16" x2="23" y2="16" />
  </>,
);

export const ShapesIcon = strokeIcon(
  <>
    <circle cx="9" cy="9" r="6" />
    <rect x="11" y="11" width="10" height="10" rx="2.5" />
  </>,
);

export const LayoutGridIcon = strokeIcon(
  <>
    <rect x="3" y="3" width="7" height="7" rx="1.4" />
    <rect x="14" y="3" width="7" height="7" rx="1.4" />
    <rect x="3" y="14" width="7" height="7" rx="1.4" />
    <rect x="14" y="14" width="7" height="7" rx="1.4" />
  </>,
);

export const FilterIcon = strokeIcon(
  <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />,
);

export const DownloadIcon = strokeIcon(
  <>
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <polyline points="7 10 12 15 17 10" />
    <line x1="12" y1="15" x2="12" y2="3" />
  </>,
);

export const TrashIcon = strokeIcon(
  <>
    <polyline points="3 6 5 6 21 6" />
    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
  </>,
);

export const ScissorsIcon = strokeIcon(
  <>
    <circle cx="6" cy="6" r="3" />
    <circle cx="6" cy="18" r="3" />
    <line x1="20" y1="4" x2="8.12" y2="15.88" />
    <line x1="14.47" y1="14.48" x2="20" y2="20" />
    <line x1="8.12" y1="8.12" x2="12" y2="12" />
  </>,
);

/** A small screen outline with a filled dot at the given corner — used to preview bubble placement. */
export function CornerIcon({
  corner,
  size = 18,
  className,
}: IconProps & { corner: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' }) {
  const cx = corner.includes('right') ? 17.5 : 6.5;
  const cy = corner.includes('bottom') ? 13.5 : 6.5;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect x="2" y="3" width="20" height="14" rx="2.5" stroke="currentColor" strokeWidth="1.6" />
      <circle cx={cx} cy={cy} r="2.6" fill="currentColor" />
    </svg>
  );
}
