import { describe, it, expect } from 'vitest';

import constantsDefault, {
    LOG_LEVELS,
    MODOS,
    TIPOS_MENSAJE,
    MENSAJES_CRITICOS,
    ERRORES,
    ESTADOS,
    NIVELES_SEVERIDAD,
    TIPOS_METRICAS,
    CATEGORIAS_EVENTOS,
    CODIGOS_ERROR,
    THROTTLE_CONFIG,
} from '../constants.js';

describe('LOG_LEVELS', () => {
    it('defines ordered numeric levels from DEBUG to NONE', () => {
        expect(LOG_LEVELS).toEqual({ DEBUG: 0, INFO: 1, WARN: 2, ERROR: 3, NONE: 4 });
        expect(LOG_LEVELS.DEBUG).toBeLessThan(LOG_LEVELS.INFO);
        expect(LOG_LEVELS.ERROR).toBeLessThan(LOG_LEVELS.NONE);
    });
});

describe('MODOS', () => {
    it('exposes casa and aventura modes', () => {
        expect(MODOS.CASA).toBe('casa');
        expect(MODOS.AVENTURA).toBe('aventura');
    });
});

describe('TIPOS_MENSAJE', () => {
    it('uses the CATEGORIA.ACCION naming convention', () => {
        const values = Object.values(TIPOS_MENSAJE).flatMap((cat) => Object.values(cat));
        for (const value of values) {
            expect(value).toMatch(/^[A-Z]+\.[A-Z_]+$/);
        }
    });

    it('prefixes each value with its category name', () => {
        for (const [categoria, acciones] of Object.entries(TIPOS_MENSAJE)) {
            for (const valor of Object.values(acciones)) {
                expect(valor.startsWith(`${categoria}.`)).toBe(true);
            }
        }
    });

    it('contains no duplicate message type values', () => {
        const values = Object.values(TIPOS_MENSAJE).flatMap((cat) => Object.values(cat));
        expect(new Set(values).size).toBe(values.length);
    });
});

describe('MENSAJES_CRITICOS', () => {
    it('is a non-empty array of unique strings', () => {
        expect(Array.isArray(MENSAJES_CRITICOS)).toBe(true);
        expect(MENSAJES_CRITICOS.length).toBeGreaterThan(0);
        expect(new Set(MENSAJES_CRITICOS).size).toBe(MENSAJES_CRITICOS.length);
    });

    it('only references message types that exist in TIPOS_MENSAJE', () => {
        const known = new Set(
            Object.values(TIPOS_MENSAJE).flatMap((cat) => Object.values(cat))
        );
        for (const critico of MENSAJES_CRITICOS) {
            expect(known.has(critico)).toBe(true);
        }
    });
});

describe('ERRORES', () => {
    it('assigns a numeric codigo and string mensaje to each error', () => {
        for (const categoria of Object.values(ERRORES)) {
            for (const err of Object.values(categoria)) {
                expect(typeof err.codigo).toBe('number');
                expect(typeof err.mensaje).toBe('string');
                expect(err.mensaje.length).toBeGreaterThan(0);
            }
        }
    });

    it('uses unique error codes across categories', () => {
        const codes = Object.values(ERRORES).flatMap((cat) =>
            Object.values(cat).map((e) => e.codigo)
        );
        expect(new Set(codes).size).toBe(codes.length);
    });
});

describe('secondary constant maps', () => {
    it('exposes ESTADOS values', () => {
        expect(ESTADOS).toEqual({ INICIALIZANDO: 'inicializando', LISTO: 'listo', ERROR: 'error' });
    });

    it('exposes severity and metric catalogs', () => {
        expect(NIVELES_SEVERIDAD.CRITICO).toBe('critico');
        expect(TIPOS_METRICAS.TIEMPO_RESPUESTA).toBe('tiempo_respuesta');
        expect(CATEGORIAS_EVENTOS.SEGURIDAD).toBe('seguridad');
    });

    it('nests monitoring error codes under CODIGOS_ERROR.MONITOREO', () => {
        expect(CODIGOS_ERROR.INICIALIZACION).toBe('ERROR_INICIALIZACION');
        expect(CODIGOS_ERROR.MONITOREO.EVENTO_INVALIDO).toBe('ERROR_EVENTO_INVALIDO');
    });

    it('maps throttle intervals to known navigation/system message types', () => {
        expect(THROTTLE_CONFIG['NAVEGACION.ACTUALIZAR_POSICION']).toBe(10000);
        expect(THROTTLE_CONFIG['NAVEGACION.CAMBIO_PARADA']).toBe(1000);
        expect(THROTTLE_CONFIG['SISTEMA.ESTADO']).toBe(500);
    });
});

describe('default export', () => {
    it('re-exports the core constant groups', () => {
        expect(constantsDefault.LOG_LEVELS).toBe(LOG_LEVELS);
        expect(constantsDefault.MODOS).toBe(MODOS);
        expect(constantsDefault.TIPOS_MENSAJE).toBe(TIPOS_MENSAJE);
        expect(constantsDefault.ESTADOS).toBe(ESTADOS);
        expect(constantsDefault.CODIGOS_ERROR).toBe(CODIGOS_ERROR);
    });
});
