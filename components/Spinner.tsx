import './Spinner.css';

interface SpinnerProps {
  size?: number;
  label?: string;
}

export function Spinner({ size = 32, label }: SpinnerProps) {
  return (
    <div className="spinner-wrap">
      <div className="spinner" style={{ width: size, height: size }} />
      {label && <p className="spinner-label">{label}</p>}
    </div>
  );
}
