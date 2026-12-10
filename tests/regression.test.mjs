import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

async function connect(t) {
  const child = spawn(process.execPath, [fileURLToPath(new URL('../dist/index.js', import.meta.url))], {
    cwd: tmpdir(), stdio: ['pipe', 'pipe', 'pipe'],
  });
  const closed = new Promise(resolve => child.once('close', resolve));
  const lines = createInterface({ input: child.stdout });
  const pending = new Map();
  let id = 0;
  let stderr = '';
  let failure;
  child.stderr.setEncoding('utf8').on('data', chunk => { stderr = (stderr + chunk).slice(-4000); });
  function fail(error) {
    failure = error;
    for (const request of pending.values()) request.reject(error);
    pending.clear();
  }
  child.on('error', fail);
  child.stdin.on('error', fail);
  child.on('exit', (code, signal) => fail(new Error(`Server exited (${code ?? signal}). ${stderr}`)));
  lines.on('line', line => {
    try {
      const message = JSON.parse(line);
      const request = pending.get(message.id);
      if (request) {
        pending.delete(message.id);
        request.resolve(message);
      }
    } catch (error) { fail(new Error(`Invalid protocol output: ${error.message}`)); }
  });
  t.after(async () => {
    fail(new Error('Test finished'));
    lines.close();
    child.stdin.end();
    child.kill();
    const force = setTimeout(() => child.kill('SIGKILL'), 1000);
    try { await closed; } finally { clearTimeout(force); }
  });
  function request(method, params = {}) {
    if (failure) return Promise.reject(failure);
    return new Promise((resolve, reject) => {
      const requestId = ++id;
      const timer = setTimeout(() => {
        pending.delete(requestId);
        reject(new Error(`Timed out: ${method}. ${stderr}`));
      }, 3000);
      pending.set(requestId, {
        resolve: value => { clearTimeout(timer); resolve(value); },
        reject: error => { clearTimeout(timer); reject(error); },
      });
      child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: requestId, method, params }) + '\n');
    });
  }
  const initialized = await request('initialize', {
    protocolVersion: '2025-03-26', capabilities: {},
    clientInfo: { name: 'tutor-regression-tests', version: '1.0.0' },
  });
  assert.equal(initialized.error, undefined, 'MCP initialization must succeed');
  assert.equal(initialized.result?.serverInfo.name, 'personalized-learning-tutor');
  child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n');
  return (name, args) => request('tools/call', { name, arguments: args });
}

function text(response, label) {
  assert.equal(response.error, undefined, `${label}: unexpected protocol error`);
  assert.ok(response.result && !response.result.isError, `${label}: tool must succeed`);
  return response.result.content.filter(item => item.type === 'text').map(item => item.text).join('\n');
}

const base = {
  topic: 'Sampling uncertainty',
  sourceText: '[Section 2, p. 7]\nA larger sample can reduce uncertainty; it does NOT remove bias.\n\nCaveat: independence is required.  Keep this qualification.\n',
};

test('source text, caveats and section references survive all four teaching tools verbatim', { timeout: 10000 }, async t => {
  const call = await connect(t);
  const personalizedText = 'A larger sample is not a cure for bias.';
  const calls = [
    ['start_lesson', base],
    ['create_learning_view', { ...base, view: 'plain_language', personalizedText }],
    ['make_practice_quiz', base],
    ['give_formative_feedback', { ...base, question: 'Does sample size remove bias?', learnerAnswer: 'No.' }],
  ];
  for (const [name, args] of calls) {
    const output = text(await call(name, args), name);
    assert.ok(output.includes(`\n---\n${base.sourceText}\n---\n`), `${name}: source block must remain verbatim, including caveat, reference and whitespace`);
    if (name === 'create_learning_view') {
      assert.ok(output.includes(`\n---\n${personalizedText}\n---\n`), 'View must retain personalized text separately from authoritative source');
    }
  }
});

test('quiz optional defaults apply and explicit count, difficulty and format override them', { timeout: 10000 }, async t => {
  const call = await connect(t);
  const defaults = text(await call('make_practice_quiz', base), 'Quiz defaults');
  assert.match(defaults, /^QUESTION COUNT: 5$/m);
  assert.match(defaults, /^DIFFICULTY: mixed$/m);
  assert.match(defaults, /^FORMAT: mixed$/m);
  const override = text(await call('make_practice_quiz', {
    ...base, count: 12, difficulty: 'challenging', format: 'worked problem',
  }), 'Quiz override');
  assert.match(override, /^QUESTION COUNT: 12$/m);
  assert.match(override, /^DIFFICULTY: challenging$/m);
  assert.match(override, /^FORMAT: worked problem$/m);
});

test('source length and view schema reject invalid inputs while accepting boundary controls', { timeout: 10000 }, async t => {
  const call = await connect(t);
  const boundary = 'x'.repeat(60000);
  for (const [name, extra] of [
    ['start_lesson', {}], ['create_learning_view', { view: 'plain_language' }],
    ['make_practice_quiz', {}],
    ['give_formative_feedback', { question: 'Why?', learnerAnswer: 'Because.' }],
  ]) {
    text(await call(name, { ...base, ...extra, sourceText: boundary }), `${name}: 60000 characters`);
    for (const sourceText of ['', boundary + 'x']) {
      const invalid = await call(name, { ...base, ...extra, sourceText });
      assert.ok(invalid.error || invalid.result?.isError, `${name}: ${sourceText.length} source characters must be rejected`);
      assert.match(JSON.stringify(invalid.error ?? invalid.result), /sourceText/, `${name}: rejection must identify the source field`);
    }
  }
  const invalidView = await call('create_learning_view', { ...base, view: 'unsupported_view' });
  assert.ok(invalidView.error || invalidView.result?.isError, 'Unsupported view must be rejected');
  assert.match(JSON.stringify(invalidView.error ?? invalidView.result), /view/, 'Rejection must identify the view field');
  text(await call('create_learning_view', { ...base, sourceText: 'x', view: 'plain_language' }), 'Valid view and minimum source after rejected calls');
});
