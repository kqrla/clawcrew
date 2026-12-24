import { describe, expect, it } from 'vitest';
import { docVerdict } from '../src/jobs/doc-evidence.js';

describe('doc evidence', () => {
  it('accepts a page that answers 200 with content', () => {
    expect(docVerdict('https://trinketeer.example/docs', { status: 200, bytes: 4096 })).toEqual({
      ok: true,
      source: 'publish:https://trinketeer.example/docs',
      value: 200,
    });
  });

  it('refuses a task with no target', () => {
    expect(docVerdict(null, { status: 200, bytes: 999 })).toEqual({ ok: false, why: 'no_target' });
  });

  it('refuses a target that is not an http url', () => {
    expect(docVerdict('file:///etc/passwd', { status: 200, bytes: 999 })).toEqual({ ok: false, why: 'bad_url' });
    expect(docVerdict('not a url', { status: 200, bytes: 999 })).toEqual({ ok: false, why: 'bad_url' });
  });

  it('refuses a page that did not answer', () => {
    expect(docVerdict('https://x.example/', { status: null, bytes: 0, error: 'ENOTFOUND' })).toEqual({
      ok: false,
      why: 'unreachable',
    });
  });

  it('refuses a non-2xx status even when there is a body', () => {
    expect(docVerdict('https://x.example/', { status: 404, bytes: 5000 })).toEqual({ ok: false, why: 'status_not_ok' });
  });

  it('refuses a placeholder that is too small to be a page', () => {
    expect(docVerdict('https://x.example/', { status: 200, bytes: 12 })).toEqual({ ok: false, why: 'empty_page' });
  });
});
