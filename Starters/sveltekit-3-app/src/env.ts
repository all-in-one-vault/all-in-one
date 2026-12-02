import { defineEnvVars } from '@sveltejs/kit/env';
import { z } from 'zod';

export const variables = defineEnvVars({
	PUBLIC_APP_NAME: {
		public: true,
		static: true,
		schema: (value) => value ?? 'Todo Kit',
		description: 'Display name, inlined at build time'
	},
	SESSION_SECRET: {
		schema: z.string().min(32),
		description: 'Server-only secret, read when the app starts'
	},
	LOG_LEVEL: {
		schema: (value) => z.enum(['debug', 'info', 'warn', 'error']).parse(value ?? 'info')
	}
});
