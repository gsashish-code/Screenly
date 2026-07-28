import type { ReactNode } from 'react';
import './Toggle.css';

interface ToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  icon?: ReactNode;
  label: ReactNode;
  sublabel?: string;
}

export function Toggle({ checked, onChange, icon, label, sublabel }: ToggleProps) {
  return (
    <div className="toggle-row" onClick={() => onChange(!checked)}>
      <span className="toggle-label">
        {icon && <span className={checked ? 'toggle-icon active' : 'toggle-icon'}>{icon}</span>}
        <span className="toggle-text">
          <span>{label}</span>
          {sublabel && <span className="toggle-sublabel">{sublabel}</span>}
        </span>
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={typeof label === 'string' ? label : undefined}
        className={checked ? 'switch on' : 'switch'}
        onClick={(e) => {
          e.stopPropagation();
          onChange(!checked);
        }}
      >
        <span className="switch-thumb" />
      </button>
    </div>
  );
}
