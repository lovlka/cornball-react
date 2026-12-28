export function Loader({ label }: { label?: string }) {
  return (
    <div className="loader" role="status" aria-label={label}>
      <span />
      <span />
      <span />
    </div>
  );
}
