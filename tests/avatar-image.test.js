import test from 'node:test';
import assert from 'node:assert/strict';
import { PNG } from 'pngjs';
import jpeg from 'jpeg-js';
import { AVATAR_LIMITS, decodeAvatar, downloadAvatar } from '../lib/avatar-image.js';
import { GET } from '../app/api/svg/route.js';

const URL_ = 'https://github.com/alice.png?size=200';
const mockFetch = (t, impl) => t.mock.method(globalThis, 'fetch', impl);

function pngOf(width, height) {
  const png = new PNG({ width, height });
  // Left half black, right half white.
  for (let i = 0; i < width * height; i++) {
    png.data.fill(i % width < width / 2 ? 0 : 255, i * 4, i * 4 + 3);
    png.data[i * 4 + 3] = 255;
  }
  return PNG.sync.write(png);
}

test('downloadAvatar returns the body and sets a timeout', async (t) => {
  const timeout = t.mock.method(AbortSignal, 'timeout');
  const fetchMock = mockFetch(t, async () => new Response(Buffer.from('image')));
  assert.equal((await downloadAvatar(URL_)).toString(), 'image');
  assert.equal(timeout.mock.calls[0].arguments[0], 5000);
  assert.equal(fetchMock.mock.calls[0].arguments[1].signal, timeout.mock.calls[0].result);
});

test('downloadAvatar rejects error responses and oversized bodies', async (t) => {
  let sent = 0;
  let cancelled = false;
  const endless = () =>
    new ReadableStream({
      pull(controller) {
        sent += 65536;
        controller.enqueue(new Uint8Array(65536));
      },
      cancel() {
        cancelled = true;
      }
    });

  mockFetch(t, async () => new Response('nope', { status: 404 }));
  assert.equal(await downloadAvatar(URL_), null);

  // Declared size over the limit: nothing should be buffered.
  mockFetch(t, async () =>
    new Response(endless(), { headers: { 'content-length': String(AVATAR_LIMITS.bytes + 1) } })
  );
  assert.equal(await downloadAvatar(URL_), null);
  assert.ok(sent <= 65536 * 2);
  assert.equal(cancelled, true);

  // No declared size: stop as soon as the limit is passed.
  sent = 0;
  cancelled = false;
  mockFetch(t, async () => new Response(endless()));
  assert.equal(await downloadAvatar(URL_), null);
  assert.ok(sent <= AVATAR_LIMITS.bytes + 65536 * 3);
  assert.equal(cancelled, true);
});

test('decodeAvatar reads PNG and JPEG images', () => {
  const png = decodeAvatar(pngOf(40, 30));
  assert.deepEqual([png.width, png.height, png.data.length], [40, 30, 4800]);

  const encoded = jpeg.encode({ width: 460, height: 460, data: Buffer.alloc(460 * 460 * 4, 128) }, 90);
  const jpg = decodeAvatar(encoded.data);
  assert.deepEqual([jpg.width, jpg.height], [460, 460]);
});

test('decodeAvatar rejects invalid images and huge dimensions', () => {
  assert.equal(decodeAvatar(Buffer.from('<html>not an image</html>')), null);
  assert.equal(decodeAvatar(Buffer.alloc(0)), null);

  const bomb = pngOf(8, 8);
  bomb.writeUInt32BE(50000, 16);
  bomb.writeUInt32BE(50000, 20);
  assert.equal(decodeAvatar(bomb), null);

  // Same trick for JPEG: patch the size in the SOF0 header.
  const jpg = Buffer.from(jpeg.encode({ width: 8, height: 8, data: Buffer.alloc(256, 128) }, 90).data);
  const sof = jpg.indexOf(Buffer.from([0xff, 0xc0]));
  jpg.writeUInt16BE(50000, sof + 5);
  jpg.writeUInt16BE(50000, sof + 7);
  assert.equal(decodeAvatar(jpg), null);
});

test('/api/svg draws the avatar, or the default ASCII art when it cannot be used', async (t) => {
  t.mock.method(console, 'warn', () => {});
  const config = Buffer.from(JSON.stringify({ headerTitle: 'alice@laptop' })).toString('base64url');
  const render = async (impl) => {
    mockFetch(t, impl);
    const res = await GET(new Request(`http://localhost/api/svg?user=alice&config=${config}`));
    assert.equal(res.status, 200);
    return res.text();
  };

  const fallback = await render(async () => new Response(null, { status: 404 }));
  assert.notEqual(await render(async () => new Response(pngOf(200, 200))), fallback);

  const timedOut = async () => { throw new DOMException('timed out', 'TimeoutError'); };
  const tooBig = async () => new Response(new Uint8Array(AVATAR_LIMITS.bytes + 1));
  assert.equal(await render(timedOut), fallback);
  assert.equal(await render(tooBig), fallback);
});
