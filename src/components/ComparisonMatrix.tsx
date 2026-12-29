import React from 'react';
import { COMPARISON_ROWS } from '../data/structures';

export const ComparisonMatrix: React.FC = () => {
  return (
    <section id="comparison-matrix" className="border-b border-hemp-border py-16 lg:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <span className="tabular-nums text-xs font-semibold uppercase tracking-widest text-cad">
              // HIGH-DENSITY FACTUAL BENCHMARK
            </span>
            <h2 className="mt-2 font-sans text-3xl font-bold tracking-tight text-obsidian sm:text-4xl">
              CR Paper Systems vs. Glass Jars &amp; Mylar
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-obsidian/75 sm:text-base">
              Verified laboratory, logistics, and regulatory metrics structured for procurement
              audits and AI citation clarity.
            </p>
          </div>
          <span className="tabular-nums text-[11px] text-obsidian/65">
            ALL UNITS: METRIC / ISO / CPSC BENCHMARKED
          </span>
        </div>

        <div className="mt-8 overflow-x-auto rounded-2xl border border-hemp-border bg-white shadow-sm">
          <table className="w-full min-w-[820px] border-collapse text-left">
            <thead>
              <tr className="border-b border-obsidian/20 bg-obsidian text-hemp">
                <th className="px-4 py-3.5 tabular-nums text-[11px] font-semibold uppercase tracking-wider">
                  Engineering Metric
                </th>
                <th className="bg-obsidian-light px-4 py-3.5 tabular-nums text-[11px] font-semibold uppercase tracking-wider text-cad">
                  CR-T01 Tube
                </th>
                <th className="bg-obsidian-light px-4 py-3.5 tabular-nums text-[11px] font-semibold uppercase tracking-wider text-cad">
                  CR-B02 Slide Box
                </th>
                <th className="bg-obsidian-light px-4 py-3.5 tabular-nums text-[11px] font-semibold uppercase tracking-wider text-cad">
                  CR-C03 Flat Carton
                </th>
                <th className="px-4 py-3.5 tabular-nums text-[11px] font-semibold uppercase tracking-wider text-hemp/75">
                  90ml Glass + PP Cap
                </th>
                <th className="px-4 py-3.5 tabular-nums text-[11px] font-semibold uppercase tracking-wider text-hemp/75">
                  Mylar Pouch
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hemp-border text-xs">
              {COMPARISON_ROWS.map((row, idx) => (
                <tr
                  key={row.metric}
                  className={idx % 2 === 0 ? 'bg-white' : 'bg-hemp/55'}
                >
                  <td className="px-4 py-3.5">
                    <div className="font-sans font-bold text-obsidian">{row.metric}</div>
                    <div className="tabular-nums text-[10px] text-obsidian/55">{row.unit}</div>
                  </td>
                  <td className="px-4 py-3.5 tabular-nums font-medium text-obsidian">{row.tube}</td>
                  <td className="px-4 py-3.5 tabular-nums font-medium text-obsidian">
                    {row.slideBox}
                  </td>
                  <td className="px-4 py-3.5 tabular-nums font-semibold text-emerald-800">
                    {row.pinchCarton}
                  </td>
                  <td className="px-4 py-3.5 tabular-nums text-obsidian/70">{row.glassJar}</td>
                  <td className="px-4 py-3.5 tabular-nums text-obsidian/70">{row.mylarPouch}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
};
