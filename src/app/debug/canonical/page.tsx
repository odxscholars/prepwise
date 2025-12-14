import { runCanonicalDebugTests } from '@/lib/debug/canonical-tests';

export default function CanonicalDebugPage() {
  const results = runCanonicalDebugTests();
  return (
    <div className="space-y-4 rounded-2xl border border-slate-800 bg-[var(--surface)]/80 p-6 text-sm text-slate-200">
      <h1 className="text-2xl font-semibold text-white">Canonical Mapping Checks</h1>
      <p className="text-slate-400">
        Lightweight diagnostics to validate fuzzy matching, migrations, and canonical ingredient logic.
      </p>
      <ul className="space-y-3">
        {results.map((result) => (
          <li
            key={result.name}
            className={`rounded-xl border px-4 py-3 ${
              result.passed
                ? 'border-emerald-500/40 bg-emerald-500/10'
                : 'border-rose-400/40 bg-rose-500/10'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="font-semibold">{result.name}</span>
              <span className="text-xs uppercase tracking-wide">
                {result.passed ? 'PASS' : 'FAIL'}
              </span>
            </div>
            <pre className="mt-2 whitespace-pre-wrap text-xs text-slate-200">
              {result.details}
            </pre>
          </li>
        ))}
      </ul>
    </div>
  );
}
