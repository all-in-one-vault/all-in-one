import { ApiError, setCachedToken } from './client';
import { fetchPosts } from './posts';

jest.mock('@/lib/secure-storage', () => ({
  KEYS: { authToken: 'auth.token' },
  secureStorage: { get: jest.fn(async () => null), set: jest.fn(), remove: jest.fn() },
}));

function jsonResponse(body: unknown, status = 200): Response {
  return { ok: status >= 200 && status < 300, status, json: async () => body } as unknown as Response;
}

const fetchMock = jest.fn();

beforeEach(() => {
  setCachedToken(null);
  fetchMock.mockReset();
  global.fetch = fetchMock as unknown as typeof fetch;
});

test('parses a valid post list', async () => {
  fetchMock.mockResolvedValue(jsonResponse([{ id: 1, userId: 1, title: 'Hi', body: 'There' }]));
  await expect(fetchPosts()).resolves.toEqual([{ id: 1, userId: 1, title: 'Hi', body: 'There' }]);
});

test('rejects a response with the wrong shape', async () => {
  fetchMock.mockResolvedValue(jsonResponse([{ id: 'one' }]));
  await expect(fetchPosts()).rejects.toBeInstanceOf(ApiError);
});

test('maps HTTP errors to ApiError with the status', async () => {
  fetchMock.mockResolvedValue(jsonResponse({}, 404));
  await expect(fetchPosts()).rejects.toMatchObject({ status: 404 });
});

test('sends the bearer token when signed in', async () => {
  setCachedToken('abc123');
  fetchMock.mockResolvedValue(jsonResponse([]));
  await fetchPosts();
  const init = fetchMock.mock.calls[0][1] as RequestInit;
  expect((init.headers as Record<string, string>).Authorization).toBe('Bearer abc123');
});
