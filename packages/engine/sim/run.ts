/**
 * Many games on all processor cores: npm run sim
 * --games=10000 for every mode and number of players, --policy=low|medium|high|random|all, --from=1 the first seed
 */
import { availableParallelism } from 'node:os';
import { parseArgs } from 'node:util';
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { BOT_LEVELS, type Mode } from '../src/index.ts';
import { simulate, type Policy } from '../src/testing/simulate.ts';

interface Job {
  mode: Mode;
  players: number;
  policy: Policy;
  from: number;
  to: number;
}

interface Report {
  games: number;
  actions: number;
  longest: number;
  draws: number;
  took: number;
  transfers: number;
  chains: number;
  fullBouts: number;
  failures: string[];
}

const empty = (): Report => ({
  games: 0,
  actions: 0,
  longest: 0,
  draws: 0,
  took: 0,
  transfers: 0,
  chains: 0,
  fullBouts: 0,
  failures: [],
});

function add(total: Report, part: Report): void {
  total.games += part.games;
  total.actions += part.actions;
  total.longest = Math.max(total.longest, part.longest);
  total.draws += part.draws;
  total.took += part.took;
  total.transfers += part.transfers;
  total.chains += part.chains;
  total.fullBouts += part.fullBouts;
  total.failures.push(...part.failures);
}

function run({ mode, players, policy, from, to }: Job): Report {
  const report = empty();
  const policies = Array.from({ length: players }, () => policy);
  for (let seed = from; seed < to; seed++) {
    let transfersInBout = 0;
    let sixCards = false;
    try {
      const { state, actions } = simulate({
        seed,
        players,
        mode,
        policies,
        onStep: (current, events) => {
          for (const event of events) {
            if (event.type === 'played' && event.as === 'transfer') {
              report.transfers += 1;
              transfersInBout += 1;
              if (transfersInBout === 2) report.chains += 1;
            }
            if (event.type === 'took') report.took += 1;
            const sixth = event.type === 'played' && event.as !== 'defend';
            if (sixth && current.table.length === 6) sixCards = true;
            if (event.type === 'took' || event.type === 'beaten') {
              if (event.cards.length >= 6 && sixCards) report.fullBouts += 1;
              transfersInBout = 0;
              sixCards = false;
            }
          }
        },
      });
      report.actions += actions;
      report.longest = Math.max(report.longest, actions);
      if (state.result?.fool === null) report.draws += 1;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      report.failures.push(`${mode}, ${players} players, ${policy}, seed ${seed}: ${message}`);
    }
    report.games += 1;
  }
  return report;
}

async function main(): Promise<void> {
  const { values } = parseArgs({
    options: {
      games: { type: 'string', default: '10000' },
      policy: { type: 'string', default: 'all' },
      from: { type: 'string', default: '1' },
    },
  });
  const games = Number(values.games);
  const first = Number(values.from);
  if (!Number.isInteger(games) || games < 1 || !Number.isInteger(first)) {
    throw new Error('--games and --from must be whole numbers');
  }
  const known: Policy[] = [...BOT_LEVELS, 'random'];
  const one = known.find((policy) => policy === values.policy);
  const policies = one ? [one] : known;

  const PART = 250;
  const jobs: Job[] = [];
  const totals = new Map<string, Report>();
  for (const policy of policies) {
    for (const mode of ['throwIn', 'transfer'] as const) {
      for (const players of [2, 3, 4, 5, 6]) {
        totals.set(`${policy} ${mode} ${players}`, empty());
        for (let from = first; from < first + games; from += PART) {
          jobs.push({ mode, players, policy, from, to: Math.min(from + PART, first + games) });
        }
      }
    }
  }

  const started = Date.now();
  // Two cores are left for the computer itself.
  const threads = Math.max(1, availableParallelism() - 2);
  await Promise.all(
    Array.from(
      { length: Math.min(threads, jobs.length) },
      () =>
        new Promise<void>((resolve, reject) => {
          const worker = new Worker(new URL(import.meta.url));
          const next = (): void => {
            const job = jobs.shift();
            if (job) worker.postMessage(job);
            else void worker.terminate().then(() => resolve());
          };
          worker.on('message', ({ job, report }: { job: Job; report: Report }) => {
            const total = totals.get(`${job.policy} ${job.mode} ${job.players}`);
            if (total) add(total, report);
            next();
          });
          worker.on('error', reject);
          next();
        }),
    ),
  );

  const all = empty();
  console.table(
    [...totals].map(([kind, report]) => {
      add(all, report);
      const [policy, mode, players] = kind.split(' ');
      return {
        moves: policy,
        mode,
        players,
        games: report.games,
        errors: report.failures.length,
        'moves per game': Math.round(report.actions / report.games),
        longest: report.longest,
        draws: report.draws,
        taken: report.took,
        transfers: report.transfers,
        chains: report.chains,
        'six cards': report.fullBouts,
      };
    }),
  );
  console.log(`Games: ${all.games}, errors: ${all.failures.length}`);
  console.log(`Time: ${Math.round((Date.now() - started) / 1000)} s, threads: ${threads}`);
  for (const failure of all.failures.slice(0, 20)) console.log(failure);
  if (all.failures.length > 0) process.exitCode = 1;
}

if (isMainThread) {
  await main();
} else {
  parentPort?.on('message', (job: Job) => {
    parentPort?.postMessage({ job, report: run(job) });
  });
}
