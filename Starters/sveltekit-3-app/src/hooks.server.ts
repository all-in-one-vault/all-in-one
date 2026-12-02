import type { Handle, HandleServerError } from '@sveltejs/kit/hooks';

export const handle: Handle = async ({ event, resolve }) => {
	event.locals.requestId = crypto.randomUUID();
	const response = await resolve(event);
	response.headers.set('x-request-id', event.locals.requestId);
	response.headers.set('referrer-policy', 'strict-origin-when-cross-origin');
	response.headers.set('x-content-type-options', 'nosniff');
	return response;
};

export const handleError: HandleServerError = ({ kind, error, event }) => {
	if (kind === 'unknown') {
		const errorId = event.locals.requestId ?? crypto.randomUUID();
		console.error(
			JSON.stringify({ level: 'error', errorId, path: event.url.pathname, error: String(error) })
		);
		return { message: 'Something went wrong', errorId };
	}
};
