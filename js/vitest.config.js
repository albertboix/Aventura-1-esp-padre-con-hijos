import { defineConfig } from 'vitest/config';

export default defineConfig({
    test: {
        environment: 'jsdom',
        include: ['tests/**/*.test.js'],
        coverage: {
            provider: 'v8',
            reporter: ['text', 'text-summary'],
            include: ['*.js'],
            exclude: ['vitest.config.js', 'server.js'],
        },
    },
});
