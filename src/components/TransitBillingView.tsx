import React, { useState } from 'react';
import { TransitAccount, MeshNode } from '../types';
import { 
  Wallet, 
  ArrowUpRight, 
  ArrowDownLeft, 
  TrendingUp, 
  Sliders, 
  Download, 
  Coins, 
  Radio, 
  Gauge, 
  CheckCircle,
  Clock
} from 'lucide-react';
import { playRadioChirp } from '../utils/audio';

interface TransitBillingViewProps {
  account: TransitAccount;
  localNode: MeshNode;
  onUpdateRate: (rate: number) => void;
}

export const TransitBillingView: React.FC<TransitBillingViewProps> = ({
  account,
  localNode,
  onUpdateRate,
}) => {
  const [filterType, setFilterType] = useState<'ALL' | 'EARNING' | 'SPENT'>('ALL');

  const handleRateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    onUpdateRate(val);
    playRadioChirp(700 + val * 2000, 0.02);
  };

  const handleExportCsv = () => {
    playRadioChirp(880, 0.06);
    const header = 'ID,Timestamp,Peer,Megabytes,Amount_CR,Type,Memo\n';
    const rows = account.transactions.map((tx) =>
      `"${tx.id}","${new Date(tx.timestamp).toISOString()}","${tx.peerNode}",${tx.megabytes},${tx.amount},"${tx.isEarning ? 'EARNING' : 'SPENT'}","${tx.memo}"`
    ).join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sovereign_mesh_transit_ledger_${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredTxs = account.transactions.filter((tx) => {
    if (filterType === 'EARNING') return tx.isEarning;
    if (filterType === 'SPENT') return !tx.isEarning;
    return true;
  });

  const txMbps = (localNode.txRateKbps / 1000).toFixed(2);
  const rxMbps = (localNode.rxRateKbps / 1000).toFixed(2);

  return (
    <div id="transit-billing-view" className="w-full h-full overflow-y-auto p-6 bg-[#070B12] text-[#F8FAFC]">
      {/* Wallet Overview Banner */}
      <div className="p-6 rounded-2xl bg-[#0F172A] border border-amber-500/30 shadow-xl mb-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse shadow-[0_0_8px_#F59E0B]" />
              <h2 className="text-amber-400 font-bold text-sm tracking-wider uppercase font-mono">
                COOPERATIVE BANDWIDTH TRANSIT ACCOUNTING
              </h2>
            </div>
            <p className="text-slate-400 text-xs mt-1">
              Althea-protocol pay-per-forwarding settlement. Automatically monetizes bandwidth forwarded for neighboring mesh nodes.
            </p>
          </div>

          <button
            id="export-ledger-csv-btn"
            onClick={handleExportCsv}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 active:scale-95 border border-slate-700 text-slate-200 text-xs font-bold transition shadow-md"
          >
            <Download className="w-4 h-4 text-amber-400" />
            <span>EXPORT CSV LEDGER</span>
          </button>
        </div>

        {/* Balance Card & Micro-economics */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6 pt-5 border-t border-slate-800">
          <div className="p-4 rounded-xl bg-[#070B12] border border-slate-800 flex flex-col justify-between">
            <div>
              <span className="text-[10px] font-bold text-slate-500 uppercase font-mono tracking-wider">
                Node Transit Balance
              </span>
              <div className="text-2xl font-black text-white font-mono mt-1 flex items-baseline gap-1.5">
                <span>{account.balanceCredits.toFixed(2)}</span>
                <span className="text-xs text-amber-400 font-bold">MESH-CR</span>
              </div>
            </div>
            <div className="mt-3 pt-2 border-t border-slate-800/80 text-[11px] font-mono text-slate-400 truncate">
              {account.walletAddress}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#070B12] border border-slate-800 flex flex-col justify-between">
            <div>
              <span className="text-[10px] font-bold text-slate-500 uppercase font-mono tracking-wider">
                Transit Forwarded
              </span>
              <div className="text-2xl font-black text-cyan-400 font-mono mt-1">
                {(account.totalForwardedMb / 1024).toFixed(2)} <span className="text-sm font-semibold">GB</span>
              </div>
            </div>
            <div className="mt-3 pt-2 border-t border-slate-800/80 text-[11px] font-mono text-emerald-400 flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>+{account.revenueEarned.toFixed(2)} CR Earned</span>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#070B12] border border-slate-800 flex flex-col justify-between">
            <div>
              <span className="text-[10px] font-bold text-slate-500 uppercase font-mono tracking-wider">
                WAN Uplink Settled
              </span>
              <div className="text-2xl font-black text-slate-200 font-mono mt-1">
                -{account.transitSpent.toFixed(2)} <span className="text-sm text-slate-400 font-semibold">CR</span>
              </div>
            </div>
            <div className="mt-3 pt-2 border-t border-slate-800/80 text-[11px] font-mono text-slate-400">
              Starlink / Fiber Gateway Transit
            </div>
          </div>
        </div>

        {/* Pricing Rate Configurator Slider */}
        <div className="mt-5 p-4 rounded-xl bg-[#070B12] border border-slate-800">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
            <div>
              <span className="text-xs font-bold text-white font-mono uppercase">
                Forwarding Rate Pricing Per Megabyte
              </span>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Dynamic price advertised in Babel routing table to neighbor hops for packet transit.
              </p>
            </div>
            <div className="text-sm font-bold text-amber-400 font-mono bg-[#0F172A] px-3 py-1 rounded-lg border border-slate-700 shrink-0">
              {account.forwardingRatePerMb.toFixed(3)} MESH-CR / MB
            </div>
          </div>

          <input
            id="forwarding-rate-slider"
            type="range"
            min="0.01"
            max="0.20"
            step="0.005"
            value={account.forwardingRatePerMb}
            onChange={handleRateChange}
            className="w-full accent-amber-400 cursor-pointer"
          />
          <div className="flex justify-between text-[10px] font-mono text-slate-500 mt-1">
            <span>0.010 CR/MB (Subsidized Community)</span>
            <span>0.100 CR/MB (Standard)</span>
            <span>0.200 CR/MB (High-Demand Congestion)</span>
          </div>
        </div>
      </div>

      {/* Live Ingress & Egress Gauges */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
        <div className="p-4 rounded-xl bg-[#0F172A] border border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-950/60 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
              <ArrowDownLeft className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider">
                Ingress Downstream Rate
              </div>
              <div className="text-xl font-bold font-mono text-white mt-0.5">{rxMbps} Mb/s</div>
            </div>
          </div>
          <span className="text-xs font-mono text-emerald-400 font-semibold px-2 py-1 rounded bg-emerald-950/40 border border-emerald-800/60">
            RECEIVING
          </span>
        </div>

        <div className="p-4 rounded-xl bg-[#0F172A] border border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-950/60 border border-cyan-500/40 flex items-center justify-center text-cyan-400">
              <ArrowUpRight className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider">
                Egress Upstream Rate
              </div>
              <div className="text-xl font-bold font-mono text-white mt-0.5">{txMbps} Mb/s</div>
            </div>
          </div>
          <span className="text-xs font-mono text-cyan-400 font-semibold px-2 py-1 rounded bg-cyan-950/40 border border-cyan-800/60">
            FORWARDING
          </span>
        </div>
      </div>

      {/* Micro-settlement Ledger Transactions */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Coins className="w-4 h-4 text-amber-400" />
          <h3 className="text-white font-bold text-sm tracking-wide">
            MICRO-SETTLEMENT LEDGER TRACE ({filteredTxs.length} TRANSACTIONS)
          </h3>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-900 border border-slate-800 text-xs font-mono">
          {(['ALL', 'EARNING', 'SPENT'] as const).map((filter) => (
            <button
              key={filter}
              onClick={() => setFilterType(filter)}
              className={`px-3 py-1 rounded text-[10px] font-semibold transition ${
                filterType === filter ? 'bg-amber-500 text-[#070B12] font-bold' : 'text-slate-400 hover:text-white'
              }`}
            >
              {filter}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-2.5">
        {filteredTxs.map((tx) => (
          <div
            key={tx.id}
            id={`tx-row-${tx.id}`}
            className="p-3.5 rounded-xl bg-[#0F172A] border border-slate-800 hover:border-slate-700 transition flex items-center justify-between gap-4"
          >
            <div className="flex items-center gap-3">
              <div
                className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                  tx.isEarning
                    ? 'bg-emerald-950/70 border border-emerald-500/40 text-emerald-400'
                    : 'bg-amber-950/70 border border-amber-500/40 text-amber-400'
                }`}
              >
                {tx.isEarning ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownLeft className="w-4 h-4" />}
              </div>

              <div>
                <div className="text-sm font-bold text-white">{tx.memo}</div>
                <div className="text-xs font-mono text-slate-400 mt-0.5">
                  Peer: <span className="text-cyan-400">{tx.peerNode}</span> · {tx.megabytes.toFixed(1)} MB Transferred
                </div>
              </div>
            </div>

            <div className="text-right shrink-0">
              <div
                className={`text-sm font-bold font-mono ${
                  tx.isEarning ? 'text-emerald-400' : 'text-amber-400'
                }`}
              >
                {tx.isEarning ? '+' : '-'}{tx.amount.toFixed(2)} CR
              </div>
              <div className="text-[10px] font-mono text-slate-500 mt-0.5">
                {new Date(tx.timestamp).toLocaleTimeString()}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
