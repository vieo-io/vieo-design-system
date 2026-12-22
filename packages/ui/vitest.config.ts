import solid from '@solidjs/vite-plugin'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
	test: {
		projects: [
			{
				plugins: [solid()],
				test: {
					name: 'solid',
					environment: 'jsdom',
					globals: true,
					include: ['test/**/*.test.{ts,tsx}'],
					exclude: [
						'test/react/**',
						'test/package.test.ts',
						'test/lint.test.ts',
						'test/hover.test.ts',
					],
					setupFiles: ['test/setup.ts'],
				},
			},
			{
				test: {
					name: 'node',
					environment: 'node',
					globals: true,
					include: [
						'tokens/test/**/*.test.ts',
						'test/package.test.ts',
						'test/lint.test.ts',
						'test/hover.test.ts',
					],
				},
			},
			{
				plugins: [react()],
				test: {
					name: 'react',
					environment: 'jsdom',
					globals: true,
					include: ['test/react/**/*.test.{ts,tsx}'],
				},
			},
		],
	},
})
