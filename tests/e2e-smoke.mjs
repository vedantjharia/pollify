/**
 * Cross-platform E2E verification script against a running Pollify gateway.
 * Usage: node tests/e2e-smoke.mjs [http://localhost:8080]
 */
const baseUrl = process.argv[2] || 'http://localhost:8080';

async function run() {
  const health = await fetch(`${baseUrl}/health`);
  if (!health.ok) throw new Error(`Gateway health failed: ${health.status}`);
  console.log('1. Gateway /health OK');

  const unique = Date.now();
  const regRes = await fetch(`${baseUrl}/api/users/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username: `e2e_${unique}`,
      email: `e2e_${unique}@example.com`,
      password: 'Password123!',
    }),
  });
  if (!regRes.ok) throw new Error(`Register failed: ${regRes.status}`);
  const { token } = await regRes.json();
  console.log('2. User registration OK');

  const pollRes = await fetch(`${baseUrl}/api/polls`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      title: `E2E Poll ${unique}`,
      options: ['Option A', 'Option B'],
    }),
  });
  if (!pollRes.ok) throw new Error(`Create poll failed: ${pollRes.status}`);
  const { poll } = await pollRes.json();
  console.log('3. Poll creation OK');

  const voteRes = await fetch(`${baseUrl}/api/votes`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      poll_id: poll.id,
      option_id: poll.options[0].id,
    }),
  });
  if (!voteRes.ok) throw new Error(`Vote failed: ${voteRes.status}`);
  console.log('4. Vote submission OK');

  const dupRes = await fetch(`${baseUrl}/api/votes`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      poll_id: poll.id,
      option_id: poll.options[1].id,
    }),
  });
  if (dupRes.status !== 409) throw new Error(`Expected 409 duplicate vote, got ${dupRes.status}`);
  console.log('5. Duplicate vote prevention OK');

  const resultsRes = await fetch(`${baseUrl}/api/results/${poll.id}`);
  if (!resultsRes.ok) throw new Error(`Results fetch failed: ${resultsRes.status}`);
  const results = await resultsRes.json();
  if (results.total_votes !== 1) throw new Error(`Expected 1 vote, got ${results.total_votes}`);
  console.log('6. Results aggregation OK');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
