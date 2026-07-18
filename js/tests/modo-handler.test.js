import { describe, it, expect, vi, beforeEach } from 'vitest';

import modoHandlerDefault, { modoHandler, TIPO_MODOS } from '../modo-handler.js';
import { MODOS } from '../constants.js';

describe('modoHandler singleton', () => {
    beforeEach(async () => {
        // Return the singleton to a known state before each test.
        await modoHandler.cambiarModo(MODOS.CASA);
        for (const id of modoHandler.obtenerEstadisticas().suscriptores) {
            modoHandler.desuscribir(id);
        }
    });

    it('exposes the same instance via default and named export', () => {
        expect(modoHandlerDefault).toBe(modoHandler);
        expect(TIPO_MODOS).toBe(MODOS);
    });

    it('defaults to casa mode', () => {
        expect(modoHandler.obtenerModoActual()).toBe(MODOS.CASA);
        expect(modoHandler.modoActual).toBe(MODOS.CASA);
    });

    it('exposes modoActual as a read-only getter', () => {
        expect(() => {
            modoHandler.modoActual = MODOS.AVENTURA;
        }).toThrow();
        expect(modoHandler.modoActual).toBe(MODOS.CASA);
    });

    it('changes to a valid mode and notifies subscribers', async () => {
        const cb = vi.fn();
        expect(modoHandler.suscribir('comp-a', cb)).toBe(true);

        const ok = await modoHandler.cambiarModo(MODOS.AVENTURA, 'test');
        expect(ok).toBe(true);
        expect(modoHandler.obtenerModoActual()).toBe(MODOS.AVENTURA);
        expect(cb).toHaveBeenCalledWith(MODOS.AVENTURA, MODOS.CASA);
    });

    it('rejects invalid modes', async () => {
        expect(await modoHandler.cambiarModo('volar')).toBe(false);
        expect(modoHandler.obtenerModoActual()).toBe(MODOS.CASA);
    });

    it('is a no-op (returns true) when already in the target mode', async () => {
        const cb = vi.fn();
        modoHandler.suscribir('comp-b', cb);
        expect(await modoHandler.cambiarModo(MODOS.CASA)).toBe(true);
        expect(cb).not.toHaveBeenCalled();
    });

    it('rejects invalid subscriptions', () => {
        expect(modoHandler.suscribir('', () => {})).toBe(false);
        expect(modoHandler.suscribir('x', 'not-a-fn')).toBe(false);
    });

    it('continues notifying other subscribers if one throws', async () => {
        const bad = vi.fn(() => { throw new Error('boom'); });
        const good = vi.fn();
        modoHandler.suscribir('bad', bad);
        modoHandler.suscribir('good', good);

        const ok = await modoHandler.cambiarModo(MODOS.AVENTURA);
        expect(ok).toBe(true);
        expect(bad).toHaveBeenCalled();
        expect(good).toHaveBeenCalled();
    });

    it('desuscribir removes a subscriber and returns false for unknown ids', async () => {
        const cb = vi.fn();
        modoHandler.suscribir('comp-c', cb);
        expect(modoHandler.desuscribir('comp-c')).toBe(true);
        expect(modoHandler.desuscribir('comp-c')).toBe(false);
        expect(modoHandler.desuscribir('')).toBe(false);

        await modoHandler.cambiarModo(MODOS.AVENTURA);
        expect(cb).not.toHaveBeenCalled();
    });

    it('reports statistics about current state and subscribers', () => {
        modoHandler.suscribir('comp-d', vi.fn());
        const stats = modoHandler.obtenerEstadisticas();
        expect(stats.modoActual).toBe(MODOS.CASA);
        expect(stats.suscriptores).toContain('comp-d');
        expect(stats.totalSuscriptores).toBe(1);
        expect(() => new Date(stats.ultimoCambio).toISOString()).not.toThrow();
    });
});
