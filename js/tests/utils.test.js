import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

import utilsDefault, {
    configurarUtils,
    crearObjetoError,
    validarObjeto,
    generarId,
    generarIdUnico,
    debounce,
    throttle,
    generarHashContenido,
    getFromStorage,
    setToStorage,
    DOMCache,
} from '../utils.js';

describe('configurarUtils', () => {
    it('merges provided options into the running config', () => {
        const result = configurarUtils({ iframeId: 'test-frame', debug: true });
        expect(result.iframeId).toBe('test-frame');
        expect(result.debug).toBe(true);
        // reset so other tests are not affected
        configurarUtils({ iframeId: 'unknown', debug: false });
    });

    it('tolerates being called with no arguments', () => {
        expect(() => configurarUtils()).not.toThrow();
    });
});

describe('crearObjetoError', () => {
    it('wraps a string message into a formatted error object', () => {
        const obj = crearObjetoError('E_TEST', 'algo falló', { id: 7 });
        expect(obj.codigo).toBe('E_TEST');
        expect(obj.mensaje).toBe('algo falló');
        expect(obj.datos).toEqual({ id: 7 });
        expect(obj.nombre).toBe('Error');
        expect(typeof obj.timestamp).toBe('string');
        expect(typeof obj.stack).toBe('string');
    });

    it('preserves the name of a real Error instance', () => {
        const err = new TypeError('bad type');
        const obj = crearObjetoError('E_TYPE', err);
        expect(obj.mensaje).toBe('bad type');
        expect(obj.nombre).toBe('TypeError');
        expect(obj.datos).toEqual({});
    });
});

describe('validarObjeto', () => {
    it('returns true when all required properties are present and defined', () => {
        expect(validarObjeto({ a: 1, b: 'x' }, ['a', 'b'])).toBe(true);
    });

    it('returns false when a required property is missing, null or undefined', () => {
        expect(validarObjeto({ a: 1 }, ['a', 'b'])).toBe(false);
        expect(validarObjeto({ a: null }, ['a'])).toBe(false);
        expect(validarObjeto({ a: undefined }, ['a'])).toBe(false);
    });

    it('returns false for non-object inputs', () => {
        expect(validarObjeto(null, ['a'])).toBe(false);
        expect(validarObjeto('string', ['a'])).toBe(false);
        expect(validarObjeto(42, ['a'])).toBe(false);
    });

    it('returns true when no properties are required', () => {
        expect(validarObjeto({}, [])).toBe(true);
    });
});

describe('generarId / generarIdUnico', () => {
    it('generarId produces unique id- prefixed strings', () => {
        const a = generarId();
        const b = generarId();
        expect(a).toMatch(/^id-\d+-[a-z0-9]+$/);
        expect(a).not.toBe(b);
    });

    it('generarIdUnico uses the default msg prefix', () => {
        expect(generarIdUnico()).toMatch(/^msg-\d+-/);
    });

    it('generarIdUnico honors a custom prefix', () => {
        expect(generarIdUnico('evt')).toMatch(/^evt-\d+-/);
    });
});

describe('generarHashContenido', () => {
    it('is deterministic for identical input', () => {
        const h1 = generarHashContenido('AUDIO.PLAY', { id: 1 });
        const h2 = generarHashContenido('AUDIO.PLAY', { id: 1 });
        expect(h1).toBe(h2);
    });

    it('differs when the payload changes', () => {
        const h1 = generarHashContenido('AUDIO.PLAY', { id: 1 });
        const h2 = generarHashContenido('AUDIO.PLAY', { id: 2 });
        expect(h1).not.toBe(h2);
    });

    it('returns a hexadecimal string and defaults datos to {}', () => {
        expect(generarHashContenido('X')).toMatch(/^[0-9a-f]+$/);
    });
});

describe('debounce', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it('invokes the function only once after the wait window', () => {
        const fn = vi.fn();
        const debounced = debounce(fn, 200);
        debounced();
        debounced();
        debounced();
        expect(fn).not.toHaveBeenCalled();
        vi.advanceTimersByTime(200);
        expect(fn).toHaveBeenCalledTimes(1);
    });

    it('passes the latest arguments through', () => {
        const fn = vi.fn();
        const debounced = debounce(fn, 100);
        debounced('a');
        debounced('b');
        vi.advanceTimersByTime(100);
        expect(fn).toHaveBeenCalledWith('b');
    });
});

describe('throttle', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it('runs immediately then blocks until the limit elapses', () => {
        const fn = vi.fn();
        const throttled = throttle(fn, 300);
        throttled();
        throttled();
        expect(fn).toHaveBeenCalledTimes(1);
        vi.advanceTimersByTime(300);
        throttled();
        expect(fn).toHaveBeenCalledTimes(2);
    });
});

describe('getFromStorage / setToStorage', () => {
    beforeEach(() => localStorage.clear());

    it('round-trips a JSON-serializable value', () => {
        expect(setToStorage('user', { name: 'Ana' })).toBe(true);
        expect(getFromStorage('user')).toEqual({ name: 'Ana' });
    });

    it('stores plain strings without double encoding', () => {
        setToStorage('token', 'abc123');
        expect(getFromStorage('token')).toBe('abc123');
    });

    it('returns the default when the key is absent', () => {
        expect(getFromStorage('missing', 'fallback')).toBe('fallback');
        expect(getFromStorage('missing')).toBeNull();
    });

    it('returns the default when the stored type does not match expectedType', () => {
        setToStorage('count', 5);
        expect(getFromStorage('count', 0, 'number')).toBe(5);
        expect(getFromStorage('count', [], 'array')).toEqual([]);
    });

    it('recognizes arrays via the array expectedType', () => {
        setToStorage('list', [1, 2, 3]);
        expect(getFromStorage('list', [], 'array')).toEqual([1, 2, 3]);
    });
});

describe('DOMCache', () => {
    beforeEach(() => {
        DOMCache.clear();
        document.body.innerHTML = '';
    });

    it('caches getElementById lookups', () => {
        const div = document.createElement('div');
        div.id = 'target';
        document.body.appendChild(div);

        const first = DOMCache.getElementById('target');
        expect(first).toBe(div);

        // Remove from DOM; cached reference should still be returned.
        div.remove();
        expect(DOMCache.getElementById('target')).toBe(div);
    });

    it('returns null for empty ids and unknown elements', () => {
        expect(DOMCache.getElementById('')).toBeNull();
        expect(DOMCache.getElementById('nope')).toBeNull();
    });

    it('caches querySelectorAll results', () => {
        document.body.innerHTML = '<p class="x"></p><p class="x"></p>';
        const list = DOMCache.querySelectorAll('.x');
        expect(list).toHaveLength(2);
        document.body.innerHTML = '';
        expect(DOMCache.querySelectorAll('.x')).toHaveLength(2); // served from cache
    });

    it('caches querySelector single results and handles empty selectors', () => {
        document.body.innerHTML = '<span id="s"></span>';
        expect(DOMCache.querySelector('#s').id).toBe('s');
        expect(DOMCache.querySelector('')).toBeNull();
    });

    it('supports manual set / remove / pattern clear', () => {
        const el = document.createElement('div');
        DOMCache.set('manual', el);
        expect(DOMCache.getElementById('manual')).toBe(el);

        DOMCache.remove('manual');
        DOMCache.set('nope', null); // ignored
        expect(DOMCache.getElementById('manual')).toBeNull();

        DOMCache.set('foo_a', el);
        DOMCache.set('foo_b', el);
        DOMCache.set('bar', el);
        DOMCache.clear('foo');
        expect(DOMCache.getElementById('bar')).toBe(el);
    });
});

describe('default export', () => {
    it('exposes the full utility surface', () => {
        expect(utilsDefault.generarId).toBe(generarId);
        expect(utilsDefault.debounce).toBe(debounce);
        expect(utilsDefault.DOMCache).toBe(DOMCache);
        expect(typeof utilsDefault.crearObjetoError).toBe('function');
    });
});
