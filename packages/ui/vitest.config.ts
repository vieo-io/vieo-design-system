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
					exclude: ['test/react/**'],
					setupFiles: ['test/setup.ts'],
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
