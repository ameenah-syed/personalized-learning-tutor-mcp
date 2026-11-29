// Exercise the compiled server over its public stdio protocol, from an unrelated cwd.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { createInterface } from 'node:readline';

const child = spawn(process.execPath, [fileURLToPath(new URL('../dist/index.js', import.meta.url))], {
  cwd: tmpdir(), stdio: ['pipe', 'pipe', 'pipe'],
});
let stderr = '';
child.stderr.setEncoding('utf8').on('data', chunk => { stderr += chunk; });
const pending = new Map();
let id = 0;
function failAll(error) {
  for (const { reject } of pending.values()) reject(error);
  pending.clear();
}
child.on('error', failAll);
child.on('exit', code => failAll(new Error(`Server exited (${code}). ${stderr}`)));
const lines = createInterface({ input: child.stdout });
lines.on('line', line => {
  try {
    const message = JSON.parse(line);
    if (pending.has(message.id)) {
      pending.get(message.id).resolve(message);
      pending.delete(message.id);
    }
  } catch (error) { failAll(new Error(`Invalid protocol output: ${error.message}`)); }
});
function request(method, params = {}) {
  return new Promise((resolve, reject) => {
    const requestId = ++id;
    const timer = setTimeout(() => {
      pending.delete(requestId);
      reject(new Error(`Timed out: ${method}. ${stderr}`));
    }, 10000);
    pending.set(requestId, {
      resolve: value => { clearTimeout(timer); resolve(value); },
      reject: error => { clearTimeout(timer); reject(error); },
    });
    child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: requestId, method, params }) + '\n');
  });
}
const base = {
  topic: 'Sampling distributions',
  sourceText: 'The sampling distribution of a statistic is its probability distribution across repeated samples of the same size from a population.',
};
const calls = [
  ['start_lesson', base],
  ['create_learning_view', { ...base, view: 'worked_example', personalizedText: 'Each new sample can produce a different sample mean.' }],
  ['make_practice_quiz', base], // Verify optional defaults through the public schema.
  ['give_formative_feedback', { ...base, question: 'What varies across samples?', learnerAnswer: 'The statistic can vary.' }],
  ['learning_framework', {}],
];
try {
  const initialized = await request('initialize', {
    protocolVersion: '2025-03-26', capabilities: {},
    clientInfo: { name: 'tutor-startup-check', version: '1.0.0' },
  });
  assert.equal(initialized.result?.serverInfo.name, 'personalized-learning-tutor');
  child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n');
  const listed = await request('tools/list');
  assert.deepEqual(listed.result.tools.map(tool => tool.name).sort(), calls.map(([name]) => name).sort());
  for (const [name, args] of calls) {
    const response = await request('tools/call', { name, arguments: args });
    assert.equal(response.error, undefined);
    assert.ok(!response.result.isError, `${name} returned an error`);
    const text = response.result.content.filter(item => item.type === 'text').map(item => item.text).join('\n');
    assert.ok(text.includes('PEDAGOGICAL CONTRACT'), `${name}: missing teaching contract`);
    if (name !== 'learning_framework') assert.ok(text.includes(base.sourceText), `${name}: missing source`);
    console.log(`PASS ${name}`);
  }
  const invalid = await request('tools/call', { name: 'start_lesson', arguments: { ...base, sourceText: '' } });
  assert.ok(invalid.error || invalid.result?.isError, 'Empty source should be rejected');
  console.log('PASS input validation; startup and all five tools verified');
} finally {
  lines.close();
  child.kill();
}
