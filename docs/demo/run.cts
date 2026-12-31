// Run from the repository root. The test only sees a fresh loopback PostgreSQL.
const { execFileSync, spawnSync } = require('node:child_process');
const { randomBytes } = require('node:crypto');
const { setTimeout: sleep } = require('node:timers/promises');
const docker = (...args: string[]) => execFileSync('docker', args, { encoding: 'utf8' }).trim();

async function run() {
  const password = randomBytes(24).toString('hex');
  const container = execFileSync(
    'docker',
    [
      'run',
      '--rm',
      '-d',
      '--tmpfs',
      '/var/lib/postgresql/data',
      '-p',
      '127.0.0.1::5432',
      '-e',
      'POSTGRES_PASSWORD',
      '-e',
      'POSTGRES_DB=expim_video',
      'postgres:17-alpine',
    ],
    { encoding: 'utf8', env: { ...process.env, POSTGRES_PASSWORD: password } },
  ).trim();
  try {
    const address = docker('port', container, '5432/tcp');
    if (!/^127\.0\.0\.1:\d+$/.test(address)) throw new Error('Ожидался локальный порт PostgreSQL');
    for (let attempt = 0; ; attempt++) {
      const probe = spawnSync('docker', [
        'exec',
        container,
        'pg_isready',
        '-h',
        '127.0.0.1',
        '-U',
        'postgres',
      ]);
      if (probe.status === 0) break;
      if (attempt === 60) throw new Error('Не удалось запустить PostgreSQL');
      await sleep(500);
    }
    const result = spawnSync(process.execPath, ['--test', 'docs/demo/operations.test.cts'], {
      env: {
        ...process.env,
        DATABASE_URL: 'postgresql://postgres:' + password + '@' + address + '/expim_video',
      },
      stdio: 'inherit',
    });
    if (result.error) throw result.error;
    process.exitCode = result.status ?? 1;
  } finally {
    docker('stop', container);
  }
}
void run();
