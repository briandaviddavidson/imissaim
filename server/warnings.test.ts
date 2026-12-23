import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, ChildProcess } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { io, Socket } from 'socket.io-client';

const PORT = 3917;
const URL = `http://localhost:${PORT}`;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function startServer(dataDir: string, protectedNames: string): Promise<ChildProcess> {
  const child = spawn(process.execPath, ['--import', 'tsx', 'server/index.ts'], {
    env: { ...process.env, PORT: String(PORT), DATA_DIR: dataDir, PROTECTED_SCREEN_NAMES: protectedNames },
    stdio: ['ignore', 'ignore', 'inherit'],
  });
  for (let i = 0; i < 100; i++) {
    try {
      if ((await fetch(`${URL}/api/health`)).ok) return child;
    } catch {
      await sleep(100);
    }
  }
  child.kill();
  throw new Error('server did not start');
}

async function stopServer(child: ChildProcess) {
  const exited = new Promise((r) => child.once('exit', r));
  child.kill();
  await exited;
}

let nextIp = 0;
async function signOn(screenName: string, mode: 'register' | 'login' = 'register'): Promise<Socket> {
  const res = await fetch(`${URL}/api/auth/${mode}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-forwarded-for': `10.0.0.${++nextIp}` },
    body: JSON.stringify({ screenName, password: 'test-pass' }),
  });
  const body = (await res.json()) as { token: string };
  assert.ok(body.token, JSON.stringify(body));
  const socket = io(URL, { auth: { token: body.token }, transports: ['websocket'] });
  await new Promise<void>((resolve, reject) => {
    socket.once('connect', () => resolve());
    socket.once('connect_error', reject);
  });
  return socket;
}

type Reply = { ok?: boolean; error?: string; newLevel?: number };
const call = (socket: Socket, event: string, payload: unknown): Promise<Reply> =>
  socket.timeout(2000).emitWithAck(event, payload);

async function withServer(run: (dataDir: string, sockets: Socket[]) => Promise<void>, protectedNames = 'bdd') {
  const dataDir = mkdtempSync(path.join(tmpdir(), 'imissaim-test-'));
  const server = await startServer(dataDir, protectedNames);
  const sockets: Socket[] = [];
  try {
    await run(dataDir, sockets);
  } finally {
    sockets.forEach((s) => s.close());
    await stopServer(server);
    rmSync(dataDir, { recursive: true, force: true });
  }
}

async function warnTimes(target: string, count: number, sockets: Socket[]) {
  for (let i = 0; i < count; i++) {
    const warner = await signOn(`warner${i}`);
    sockets.push(warner);
    assert.equal((await call(warner, 'user:warn', { target })).ok, true);
  }
}

test('a protected screen name cannot be warned, named or anonymously', () =>
  withServer(async (_dir, sockets) => {
    sockets.push(await signOn('bdd'), await signOn('troll'));
    for (const anonymous of [false, true]) {
      const reply = await call(sockets[1], 'user:warn', { target: 'B D D', anonymous });
      assert.match(reply.error ?? '', /cannot be warned/);
    }
  }));

test('under 50% warned there is no throttle', () =>
  withServer(async (_dir, sockets) => {
    const sender = await signOn('sender');
    sockets.push(sender, await signOn('friend'));
    await warnTimes('sender', 4, sockets);
    assert.equal((await call(sender, 'im:send', { to: 'friend', text: 'one' })).ok, true);
    assert.equal((await call(sender, 'im:send', { to: 'friend', text: 'two' })).ok, true);
  }));

test('at 50% warned, IMs and room messages share a 2 second wait', () =>
  withServer(async (_dir, sockets) => {
    const sender = await signOn('sender');
    sockets.push(sender, await signOn('friend'));
    assert.equal((await call(sender, 'room:join', { room: 'Music' })).error, undefined);
    await warnTimes('sender', 5, sockets);

    assert.equal((await call(sender, 'im:send', { to: 'friend', text: 'one' })).ok, true);
    const im = await call(sender, 'im:send', { to: 'friend', text: 'two' });
    assert.match(im.error ?? '', /Warning Level is 50%.*2s/);
    const room = await call(sender, 'room:message', { room: 'Music', text: 'three' });
    assert.match(room.error ?? '', /Warning Level is 50%/);

    await sleep(2100);
    assert.equal((await call(sender, 'room:message', { room: 'Music', text: 'four' })).ok, true);
  }));

test('a warning level earned before protection reads as 0 afterwards', async () => {
  const dataDir = mkdtempSync(path.join(tmpdir(), 'imissaim-test-'));
  const sockets: Socket[] = [];
  let server = await startServer(dataDir, '');
  try {
    sockets.push(await signOn('bdd'));
    await warnTimes('bdd', 5, sockets);
    sockets.splice(0).forEach((s) => s.close());
    await stopServer(server);

    server = await startServer(dataDir, 'bdd');
    const bdd = await signOn('bdd', 'login');
    sockets.push(bdd, await signOn('friend'));
    assert.equal((await call(bdd, 'im:send', { to: 'friend', text: 'one' })).ok, true);
    assert.equal((await call(bdd, 'im:send', { to: 'friend', text: 'two' })).ok, true);
  } finally {
    sockets.forEach((s) => s.close());
    await stopServer(server);
    rmSync(dataDir, { recursive: true, force: true });
  }
});
