/** A small bar plus "n / total", with a screen-reader label in words. */
export function ProgressBar({
  value,
  total,
  color,
  label,
  width = 'w-[120px]',
}: {
  value: number;
  total: number;
  color: string;
  label: string;
  width?: string;
}) {
  const pct = total ? (value / total) * 100 : 0;
  return (
    <div className="flex items-center gap-2.5">
      <span className="text-sm text-muted">
        <b className="text-ink">
          <bdi dir="ltr">
            {value} / {total}
          </bdi>
        </b>
      </span>
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={value}
        aria-label={label}
        className={`h-2 ${width} overflow-hidden rounded-full bg-line`}
      >
        <div
          className="h-full rounded-full"
          style={{ width: `${pct}%`, minWidth: value ? 6 : 0, background: color }}
        />
      </div>
    </div>
  );
}
