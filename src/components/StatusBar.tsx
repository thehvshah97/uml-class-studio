interface StatusBarProps {
  message: string;
  classCount: number;
  relationshipCount: number;
  zoom: number;
}

export function StatusBar({
  message,
  classCount,
  relationshipCount,
  zoom,
}: StatusBarProps) {
  return (
    <footer className="statusbar">
      <span className="status-msg">{message}</span>
      <div className="status-meta">
        <span>
          {classCount} {classCount === 1 ? 'class' : 'classes'}
        </span>
        <span>
          {relationshipCount}{' '}
          {relationshipCount === 1 ? 'relationship' : 'relationships'}
        </span>
        <span>{Math.round(zoom * 100)}%</span>
      </div>
    </footer>
  );
}
