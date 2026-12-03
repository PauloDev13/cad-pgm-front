import { HttpParams } from '@angular/common/http';

export function buildCleanHttpParams(
  filters: Record<string, string | number | boolean | null | undefined>
): HttpParams {
  let params = new HttpParams();

  for (const [key, value] of Object.entries(filters)) {
    if (value === undefined || value === null) continue;

    if (typeof value === 'string') {
      const trimmed = value.trim();

      if (trimmed === '') continue;

      params = params.set(key, trimmed);

    } else {
      params = params.set(key, String(value));
    }
  }

  return params;
}
