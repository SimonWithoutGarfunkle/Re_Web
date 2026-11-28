import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getGameAdminAccess, listGameCatalogs, saveGameQuestion, reorderGameQuestions,
  uploadGameImage, gamePosterUrl,
} from '../src/api/gameAdmin.js';

const token = `header.${btoa(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 3600 }))}.signature`;
globalThis.localStorage = { getItem: () => token };

test('access is read from the server, not from a local email or role', async () => {
  globalThis.fetch = async (url, options) => {
    assert.ok(url.endsWith('/api/users/me/game-admin'));
    assert.equal(options.headers.Authorization, `Bearer ${token}`);
    return Response.json({ canManageGames: false, minYear: 1980, maxYear: 2026 });
  };
  assert.equal((await getGameAdminAccess()).canManageGames, false);
  globalThis.fetch = async () => Response.json({});
  await assert.rejects(getGameAdminAccess(), /Droits/);
});

test('both game endpoints load questions in position order', async () => {
  for (const [kind, suffix] of [['poster', 'movie-posters'], ['year', 'movie-years']]) {
    globalThis.fetch = async url => {
      assert.ok(url.endsWith(suffix));
      return Response.json([{ code: 'catalog', questions: [{ position: 2 }, { position: 1 }] }]);
    };
    assert.equal((await listGameCatalogs(kind))[0].questions[0].position, 1);
  }
  await assert.rejects(listGameCatalogs('unknown'), /inconnu/);
});

test('creation and update use distinct endpoints and preserve choices', async () => {
  const payload = { code: 'q1', posterUrl: '/gaming/poster/test.jpg', choices: [{ label: 'Film', isCorrect: true }] };
  globalThis.fetch = async (url, options) => {
    assert.ok(url.endsWith('/movie-posters/fr/questions'));
    assert.equal(options.method, 'POST');
    assert.deepEqual(JSON.parse(options.body), payload);
    return Response.json(payload, { status: 201 });
  };
  await saveGameQuestion('poster', 'fr', null, payload);
  globalThis.fetch = async (url, options) => {
    assert.ok(url.endsWith('/movie-years/year/questions/q1'));
    assert.equal(options.method, 'PUT');
    return Response.json({});
  };
  await saveGameQuestion('year', 'year', 'q1', { releaseYear: 2001, posterUrls: [] });
});

test('reordering sends the full ordered code list', async () => {
  globalThis.fetch = async (_url, options) => {
    assert.equal(options.method, 'PATCH');
    assert.deepEqual(JSON.parse(options.body), { orderedQuestionCodes: ['q2', 'q1'] });
    return Response.json({});
  };
  await reorderGameQuestions('year', 'year', ['q2', 'q1']);
});

test('403 and malformed server replies are visible errors', async () => {
  globalThis.fetch = async () => Response.json({}, { status: 403 });
  await assert.rejects(listGameCatalogs('poster'), error => error.status === 403);
  globalThis.fetch = async () => new Response('<html>error</html>', { status: 502 });
  await assert.rejects(listGameCatalogs('poster'), /illisible/);
});

test('uploads use multipart and require a confirmed server-generated image path', async () => {
  const file = new File(['image'], 'poster.png', { type: 'image/png' });
  const path = `/gaming/poster/uploads/${'a'.repeat(32)}.png`;
  globalThis.fetch = async (url, options) => {
    assert.ok(url.endsWith('/api/admin/games/images'));
    assert.ok(options.body instanceof FormData);
    assert.equal(options.headers['Content-Type'], undefined);
    return Response.json({ posterUrl: path }, { status: 201 });
  };
  assert.equal(await uploadGameImage(file), path);
  assert.ok(gamePosterUrl(path).endsWith(path));
  assert.throws(() => gamePosterUrl('/gaming/poster/../secret.png'), /invalide/);
  globalThis.fetch = async () => { throw new Error('should not upload'); };
  await assert.rejects(uploadGameImage(new File(['svg'], 'poster.svg', { type: 'image/svg+xml' })), /JPEG/);
  await assert.rejects(uploadGameImage(new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'big.png', { type: 'image/png' })), /5 Mo/);
});
