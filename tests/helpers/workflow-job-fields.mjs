import assert from 'node:assert/strict';

// Test-only reader for existing indented block mappings; not a general YAML parser.
export function directFields(source, indent) {
  const fields = new Map();
  let key;
  for (const line of source.split(/\r?\n/)) {
    if (!line.trim() || /^\s*#/.test(line)) continue;
    const depth = line.match(/^ */)[0].length;
    if (depth < indent) continue;
    if (depth === indent) {
      const entry = line.trimStart().match(/^([A-Za-z0-9_-]+):(?:[ \t]*(.*))$/);
      assert.ok(entry, 'expected block mapping at depth '+indent);
      key = entry[1];
      assert.ok(!fields.has(key), 'duplicate mapping key '+key);
      fields.set(key, entry[2]);
    } else if (key !== undefined) {
      fields.set(key, fields.get(key)+'\n'+line);
    }
  }
  return fields;
}

export function jobFields(yaml, job) {
  const root = directFields(yaml, 0);
  assert.ok(!root.has('concurrency'),
    'workflow-level queue would include events whose jobs are skipped');
  const jobs = directFields(root.get('jobs') ?? '', 2);
  assert.ok(jobs.has(job), 'missing job '+job);
  return directFields(jobs.get(job), 4);
}


export function assertMapping(fields, key, expected, indent=6) {
  assert.ok(fields.has(key), 'missing mapping '+key);
  const actual = directFields(fields.get(key), indent);
  assert.deepEqual([...actual].sort(), Object.entries(expected).sort(), key);
}
export function assertJobQueueMapping(yaml, job, group, queue='max') {
  const fields = jobFields(yaml, job);
  const expected = {group,'cancel-in-progress':'false'};
  if (queue !== null) expected.queue=queue;
  assertMapping(fields,'concurrency',expected);
  assert.ok(fields.has('if'), 'missing job admission condition');
  return fields;
}
