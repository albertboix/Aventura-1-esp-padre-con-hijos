import { describe, it, expect, vi, beforeAll, afterAll } from 'vitest';

// suppress-warnings.js is a side-effecting IIFE with no exports. It captures the
// current console.warn/error as "originals" at import time and installs filtering
// wrappers. We spy BEFORE importing so the captured originals are our spies.
let warnSpy;
let errorSpy;

beforeAll(async () => {
    warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    await import('../suppress-warnings.js');
});

afterAll(() => {
    warnSpy.mockRestore();
    errorSpy.mockRestore();
});

describe('suppress-warnings', () => {
    it('suppresses the unload-deprecation warning', () => {
        warnSpy.mockClear();
        console.warn('Unload event listeners are deprecated and will be removed');
        expect(warnSpy).not.toHaveBeenCalled();
    });

    it('suppresses permissions-policy unload violation warnings', () => {
        warnSpy.mockClear();
        console.warn('Permissions policy violation: unload is not allowed in this document.');
        expect(warnSpy).not.toHaveBeenCalled();
    });

    it('lets unrelated warnings through', () => {
        warnSpy.mockClear();
        console.warn('a totally normal warning');
        expect(warnSpy).toHaveBeenCalledWith('a totally normal warning');
    });

    it('does not suppress warnings whose first argument is not a string', () => {
        warnSpy.mockClear();
        console.warn({ some: 'object' });
        expect(warnSpy).toHaveBeenCalled();
    });

    it('suppresses matching errors but forwards unrelated ones', () => {
        errorSpy.mockClear();
        console.error('Permissions policy violation: unload is not allowed');
        expect(errorSpy).not.toHaveBeenCalled();

        errorSpy.mockClear();
        console.error('real error');
        expect(errorSpy).toHaveBeenCalledWith('real error');
    });
});
