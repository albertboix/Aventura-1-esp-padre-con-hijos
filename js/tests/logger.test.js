import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

import logger, {
    LEVEL_NAMES,
    DEFAULT_COLORS,
    registrarErrorCritico,
    registrarConfirmacion,
    registrarEvento,
    registrarDiagnostico,
    registrarMetrica,
    manejarErrorCritico,
} from '../logger.js';

describe('logger constants', () => {
    it('orders LEVEL_NAMES to match numeric levels', () => {
        expect(LEVEL_NAMES).toEqual(['DEBUG', 'INFO', 'WARN', 'ERROR', 'NONE']);
    });

    it('provides default colors for every level', () => {
        for (const name of ['DEBUG', 'INFO', 'WARN', 'ERROR', 'NONE']) {
            expect(DEFAULT_COLORS[name]).toMatch(/^#/);
        }
    });

    it('registers itself and LOG_LEVELS on window', () => {
        expect(window.Logger).toBe(logger);
        expect(window.LOG_LEVELS).toBe(logger.LOG_LEVELS);
    });
});

describe('logger configuration', () => {
    let saved;
    beforeEach(() => {
        saved = logger.getConfig();
        logger.clearLogHistory();
    });
    afterEach(() => {
        logger.configure({ ...saved, colors: saved.colors });
        logger.clearLogHistory();
    });

    it('getConfig returns a copy, not the live object', () => {
        const a = logger.getConfig();
        a.iframeId = 'mutated';
        expect(logger.getConfig().iframeId).not.toBe('mutated');
    });

    it('configure merges options and returns the new config', () => {
        const result = logger.configure({ iframeId: 'frame-9', logLevel: logger.LOG_LEVELS.DEBUG });
        expect(result.iframeId).toBe('frame-9');
        expect(logger.getConfig().logLevel).toBe(logger.LOG_LEVELS.DEBUG);
    });

    it('merges custom colors over defaults and supports disabling colors', () => {
        expect(logger.configure({ colors: { DEBUG: '#111111' } }).colors.DEBUG).toBe('#111111');
        expect(logger.configure({ colors: false }).colors).toBe(false);
    });
});

describe('logger history and level filtering', () => {
    beforeEach(() => {
        logger.configure({ logLevel: logger.LOG_LEVELS.INFO, debug: false, iframeId: 'unknown' });
        logger.clearLogHistory();
    });

    it('records entries at or above the configured level', () => {
        logger.info('hola', { a: 1 });
        logger.warn('cuidado');
        const history = logger.getLogHistory();
        expect(history).toHaveLength(2);
        expect(history[0].message).toBe('hola');
        expect(history[0].levelName).toBe('INFO');
        expect(history[0].data).toEqual({ a: 1 });
    });

    it('drops entries below the configured level', () => {
        logger.debug('no debería aparecer');
        expect(logger.getLogHistory()).toHaveLength(0);
    });

    it('limits the number of returned entries', () => {
        for (let i = 0; i < 5; i++) logger.info(`m${i}`);
        expect(logger.getLogHistory(2)).toHaveLength(2);
        expect(logger.getLogHistory(2)[1].message).toBe('m4');
    });

    it('clearLogHistory returns the number of removed entries', () => {
        logger.info('x');
        logger.info('y');
        expect(logger.clearLogHistory()).toBe(2);
        expect(logger.getLogHistory()).toHaveLength(0);
    });

    it('captures error metadata when logging an Error instance', () => {
        logger.error(new Error('kaboom'));
        const entry = logger.getLogHistory().at(-1);
        expect(entry.levelName).toBe('ERROR');
        expect(entry.message).toBe('kaboom');
        expect(entry.error.name).toBe('Error');
        expect(entry.error.stack).toBeDefined();
    });

    it('supports logger.error(message, errorObject)', () => {
        logger.error('contexto', new Error('detalle'));
        const entry = logger.getLogHistory().at(-1);
        expect(entry.message).toBe('contexto');
        expect(entry.error.message).toBe('detalle');
    });
});

describe('logger monitoring helpers', () => {
    beforeEach(() => {
        logger.configure({ logLevel: logger.LOG_LEVELS.INFO, debug: false });
        logger.clearLogHistory();
    });

    it('registrarErrorCritico logs to console without throwing when no sender is set', () => {
        const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
        const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
        expect(() => registrarErrorCritico(new Error('crit'), { ctx: 1 })).not.toThrow();
        expect(errSpy).toHaveBeenCalled();
        errSpy.mockRestore();
        warnSpy.mockRestore();
    });

    it('registrarConfirmacion records an info entry', () => {
        registrarConfirmacion('ACK', { mensajeId: 'abc-1' });
        expect(logger.getLogHistory().at(-1).message).toContain('abc-1');
    });

    it('registrarEvento and registrarDiagnostico do not throw', () => {
        const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
        expect(() => registrarEvento('SISTEMA.ESTADO', { ok: true }, 'info')).not.toThrow();
        expect(() => registrarDiagnostico('SISTEMA.DIAGNOSTICO', { ok: true })).not.toThrow();
        logSpy.mockRestore();
    });

    it('registrarMetrica records a metric info entry', () => {
        registrarMetrica('latencia', 42, 'ms');
        expect(logger.getLogHistory().at(-1).message).toContain('latencia');
    });

    it('manejarErrorCritico swallows internal errors and does not throw', () => {
        const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
        expect(() => manejarErrorCritico(new Error('x'), 'origen', {})).not.toThrow();
        errSpy.mockRestore();
    });
});
