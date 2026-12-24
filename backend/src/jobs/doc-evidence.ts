/**
 * docs/59. a doc task is done when its page resolves.
 *
 * the rule accepts ^publish:, so the proof is the URL that answered. a 200 with an empty body is
 * a placeholder, not a page, so the byte count is part of the verdict.
 */
export type DocVerdict =
  | { ok: true; source: string; value: number }
  | { ok: false; why: 'no_target' | 'bad_url' | 'unreachable' | 'status_not_ok' | 'empty_page' };

export interface DocProbe {
  status: number | null;
  bytes: number;
  error?: string;
}

export const MIN_PAGE_BYTES = 64;

export function docVerdict(target: string | null | undefined, probe: DocProbe | null): DocVerdict {
  const url = (target ?? '').trim();
  if (!url) return { ok: false, why: 'no_target' };
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return { ok: false, why: 'bad_url' };
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return { ok: false, why: 'bad_url' };
  if (!probe || probe.error || probe.status === null) return { ok: false, why: 'unreachable' };
  if (probe.status < 200 || probe.status >= 300) return { ok: false, why: 'status_not_ok' };
  if (probe.bytes < MIN_PAGE_BYTES) return { ok: false, why: 'empty_page' };
  return { ok: true, source: `publish:${url}`, value: probe.status };
}
