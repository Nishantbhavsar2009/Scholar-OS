/**
 * smartParser.test.js — Unit tests for the shared Smart Capture parser.
 *
 * Run:  node frontend/tests/smartParser.test.js
 * (No test framework needed — uses Node assert)
 */
import assert from 'node:assert';
import { parseSmartTaskInput, splitIntoFragments, parseSingleTask } from '../src/lib/smartParser.js';

let passed = 0;
let failed = 0;

function test(name, fn) {
    try {
        fn();
        passed++;
        console.log(`  ✓ ${name}`);
    } catch (err) {
        failed++;
        console.error(`  ✗ ${name}`);
        console.error(`    ${err.message}`);
    }
}

// ─── Fragment Splitting ────────────────────────────────────────────────────────

console.log('\n── Fragment Splitting ──');

test('splits on comma', () => {
    const f = splitIntoFragments('physics tomorrow, chemistry friday');
    assert.strictEqual(f.length, 2);
});

test('splits on semicolon', () => {
    const f = splitIntoFragments('math 6pm; coding 9pm');
    assert.strictEqual(f.length, 2);
});

test('splits on "and"', () => {
    const f = splitIntoFragments('physics tomorrow and chemistry friday');
    assert.strictEqual(f.length, 2);
});

test('protects time ranges from splitting', () => {
    const f = splitIntoFragments('physics 8 to 10pm');
    assert.strictEqual(f.length, 1);
    assert.ok(f[0].includes('8 to 10pm'));
});

test('protects dash time ranges', () => {
    const f = splitIntoFragments('physics 8-10pm');
    assert.strictEqual(f.length, 1);
    assert.ok(f[0].includes('8-10pm'));
});

test('handles newline splitting', () => {
    const f = splitIntoFragments('physics tomorrow\nchemistry friday');
    assert.strictEqual(f.length, 2);
});

// ─── Single Task Parsing ───────────────────────────────────────────────────────

console.log('\n── Single Task Parsing ──');

test('parses subject', () => {
    const t = parseSingleTask('learn english ch-1 on tuesday');
    assert.strictEqual(t.subject, 'English');
});

test('parses chapter', () => {
    const t = parseSingleTask('physics ch-1');
    assert.strictEqual(t.chapter, '1');
});

test('parses chapter range', () => {
    const t = parseSingleTask('physics ch 2-3');
    assert.strictEqual(t.chapter, '2-3');
});

test('parses high priority', () => {
    const t = parseSingleTask('chemistry revision urgent');
    assert.strictEqual(t.priority, 'high');
});

test('parses low priority', () => {
    const t = parseSingleTask('read book low priority');
    assert.strictEqual(t.priority, 'low');
});

test('parses tags', () => {
    const t = parseSingleTask('study #chapter3 @physics');
    assert.ok(t.tags.includes('chapter3'));
    assert.ok(t.tags.includes('physics'));
});

test('parses tomorrow', () => {
    const t = parseSingleTask('math numericals tomorrow');
    assert.ok(t.dueDate);
    const d = new Date(t.dueDate);
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    assert.strictEqual(d.getDate(), tomorrow.getDate());
});

test('parses today', () => {
    const t = parseSingleTask('physics today');
    assert.ok(t.dueDate);
    const d = new Date(t.dueDate);
    assert.strictEqual(d.getDate(), new Date().getDate());
});

test('parses tonight', () => {
    const t = parseSingleTask('coding practice tonight');
    assert.ok(t.dueDate);
    const d = new Date(t.dueDate);
    assert.strictEqual(d.getHours(), 21);
});

test('parses time like 6pm', () => {
    const t = parseSingleTask('math tomorrow 6pm');
    assert.ok(t.dueDate);
    const d = new Date(t.dueDate);
    assert.strictEqual(d.getHours(), 18);
});

test('parses time range 8 to 10pm', () => {
    const t = parseSingleTask('physics friday 8 to 10pm');
    assert.ok(t.dueDate);
    assert.ok(t.endDate);
    const start = new Date(t.dueDate);
    const end = new Date(t.endDate);
    assert.strictEqual(start.getHours(), 20); // 8pm
    assert.strictEqual(end.getHours(), 22);   // 10pm
});

test('parses weekday', () => {
    const t = parseSingleTask('coding practice friday');
    assert.ok(t.dueDate);
    const d = new Date(t.dueDate);
    assert.strictEqual(d.getDay(), 5); // Friday
});

test('cleans up title', () => {
    const t = parseSingleTask('learn english ch-1 on tuesday');
    assert.ok(t.title);
    assert.ok(!t.title.toLowerCase().includes('tuesday'));
    assert.ok(!t.title.toLowerCase().includes('ch-1'));
});

test('Maths aliases to Math', () => {
    const t = parseSingleTask('maths homework');
    assert.strictEqual(t.subject, 'Math');
});

// ─── Multi-task Parsing ────────────────────────────────────────────────────────

console.log('\n── Multi-task Parsing ──');

test('parses multiple tasks from comma-separated input', () => {
    const { tasks } = parseSmartTaskInput('physics tomorrow, chemistry friday, coding saturday 9am');
    assert.strictEqual(tasks.length, 3);
});

test('strips "add tasks" prefix', () => {
    const { tasks } = parseSmartTaskInput('add tasks physics tomorrow, chemistry friday');
    assert.strictEqual(tasks.length, 2);
    assert.ok(!tasks[0].title.toLowerCase().includes('add tasks'));
});

test('handles single task input', () => {
    const { tasks } = parseSmartTaskInput('learn english ch-1 on tuesday');
    assert.strictEqual(tasks.length, 1);
    assert.strictEqual(tasks[0].subject, 'English');
    assert.strictEqual(tasks[0].chapter, '1');
});

test('handles empty input', () => {
    const { tasks } = parseSmartTaskInput('');
    assert.strictEqual(tasks.length, 0);
});

test('preserves per-task dates and subjects', () => {
    const { tasks } = parseSmartTaskInput('physics tomorrow, chemistry friday');
    assert.strictEqual(tasks[0].subject, 'Physics');
    assert.strictEqual(tasks[1].subject, 'Chemistry');
    assert.ok(tasks[0].dueDate);
    assert.ok(tasks[1].dueDate);
    const d0 = new Date(tasks[0].dueDate);
    const d1 = new Date(tasks[1].dueDate);
    assert.notStrictEqual(d0.getDate(), d1.getDate());
});

// ─── Results ───────────────────────────────────────────────────────────────────

console.log(`\n── Results: ${passed} passed, ${failed} failed ──\n`);
process.exit(failed > 0 ? 1 : 0);
