import { AlertTriangleIcon, RotateCcwIcon } from "lucide-react";
import { describeApiError } from "../lib/axios";

/**
 * One consistent failure surface for every data-backed card and page.
 *
 * Loading states are guaranteed to end (10s read timeout + one retry), so a
 * failed request must never leave a skeleton on screen — it has to say what
 * happened and offer a way out. `onRetry` is react-query's `refetch`.
 */
function QueryError({ error, onRetry, title = "Could not load this data", compact = false }) {
  const message = describeApiError(error);

  if (compact) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-error/10 border border-error/30 p-3">
        <div className="flex items-center gap-2 min-w-0">
          <AlertTriangleIcon className="size-4 text-error shrink-0" />
          <span className="text-sm text-base-content/80 truncate">{message}</span>
        </div>
        {onRetry && (
          <button type="button" onClick={() => onRetry()} className="btn btn-ghost btn-xs gap-1">
            <RotateCcwIcon className="size-3.5" />
            Retry
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
      <div className="p-3 rounded-full bg-error/10">
        <AlertTriangleIcon className="size-8 text-error" />
      </div>
      <div>
        <p className="font-semibold">{title}</p>
        <p className="text-sm text-base-content/60 max-w-sm mt-1">{message}</p>
      </div>
      {onRetry && (
        <button type="button" onClick={() => onRetry()} className="btn btn-sm btn-primary gap-2">
          <RotateCcwIcon className="size-4" />
          Try again
        </button>
      )}
    </div>
  );
}

export default QueryError;
