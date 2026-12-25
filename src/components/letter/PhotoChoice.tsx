/** A file field that looks like a button. */
type Props = { children: React.ReactNode; className: string; camera?: boolean; onPick: (photo: File) => void };

export function PhotoChoice({ children, className, camera = false, onPick }: Props) {
  return (
    <label className={`${className} w-full has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-ink`}>
      {children}
      <input
        type="file"
        accept="image/*"
        capture={camera ? "environment" : undefined}
        className="sr-only"
        onChange={(event) => {
          const photo = event.target.files?.[0];
          // Cleared, so that choosing the same photo again still counts.
          event.target.value = "";
          if (photo) onPick(photo);
        }}
      />
    </label>
  );
}
