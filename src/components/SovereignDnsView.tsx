import React, { useState } from 'react';
import { DnsRecord } from '../types';
import { 
  Search, 
  Plus, 
  ShieldCheck, 
  Globe, 
  CheckCircle2, 
  FileCode, 
  Clock, 
  Sparkles,
  Database,
  ArrowRight,
  Filter
} from 'lucide-react';
import { playRadioChirp } from '../utils/audio';

interface SovereignDnsViewProps {
  records: DnsRecord[];
  onPublishRecord: (domain: string, type: 'AAAA' | 'A' | 'IPFS_CID' | 'TXT', target: string, ttl: number) => void;
}

export const SovereignDnsView: React.FC<SovereignDnsViewProps> = ({
  records,
  onPublishRecord,
}) => {
  const [queryInput, setQueryInput] = useState('gateway.mesh');
  const [isResolving, setIsResolving] = useState(false);
  const [queryResult, setQueryResult] = useState<DnsRecord | null>(records[0] || null);
  const [filterType, setFilterType] = useState<string>('ALL');
  const [searchFilter, setSearchFilter] = useState<string>('');

  // Publish form modal
  const [showPublishModal, setShowPublishModal] = useState(false);
  const [newDomain, setNewDomain] = useState('');
  const [newType, setNewType] = useState<'AAAA' | 'A' | 'IPFS_CID' | 'TXT'>('AAAA');
  const [newTarget, setNewTarget] = useState('');
  const [newTtl, setNewTtl] = useState(300);

  const handleResolve = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanQuery = queryInput.trim().toLowerCase();
    if (!cleanQuery) return;

    setIsResolving(true);
    playRadioChirp(700, 0.05);

    setTimeout(() => {
      const match = records.find(
        (r) => r.domain.toLowerCase() === cleanQuery || r.domain.toLowerCase().includes(cleanQuery)
      );

      if (match) {
        setQueryResult(match);
      } else {
        // Synthesize authoritative dynamic mesh discovery
        setQueryResult({
          id: `dyn-${Math.random().toString(36).substring(2, 7)}`,
          domain: cleanQuery,
          recordType: 'AAAA',
          target: `fc00:7a91:e009::${Math.floor(Math.random() * 899 + 100)}`,
          ttl: 300,
          isAuthoritative: false,
          dnssecVerified: true,
          updatedAt: 'Just now (P2P DHT)',
        });
      }
      setIsResolving(false);
      playRadioChirp(920, 0.06);
    }, 450);
  };

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDomain || !newTarget) return;

    let formattedDomain = newDomain.trim().toLowerCase();
    if (!formattedDomain.includes('.')) {
      formattedDomain += '.mesh';
    }

    onPublishRecord(formattedDomain, newType, newTarget.trim(), newTtl);
    setNewDomain('');
    setNewTarget('');
    setShowPublishModal(false);
    playRadioChirp(1020, 0.08);
  };

  const filteredRecords = records.filter((r) => {
    if (filterType !== 'ALL' && r.recordType !== filterType) return false;
    if (searchFilter) {
      const q = searchFilter.toLowerCase();
      return r.domain.toLowerCase().includes(q) || r.target.toLowerCase().includes(q);
    }
    return true;
  });

  return (
    <div id="sovereign-dns-view" className="w-full h-full overflow-y-auto p-6 bg-[#070B12] text-[#F8FAFC]">
      {/* Header Banner */}
      <div className="p-5 rounded-2xl bg-[#0F172A] border border-sky-500/30 shadow-xl mb-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-sky-400 animate-pulse shadow-[0_0_8px_#38BDF8]" />
              <h2 className="text-sky-400 font-bold text-sm tracking-wider uppercase font-mono">
                SOVEREIGN DNS & HANDSHAKE ROOT ZONE DAEMON
              </h2>
            </div>
            <p className="text-slate-400 text-xs mt-1">
              Decentralized peer-to-peer naming system. Resolves censorship-resistant domains (.mesh, .hns, .sovereign) without ICANN dependence.
            </p>
          </div>

          <button
            id="open-publish-dns-btn"
            onClick={() => setShowPublishModal(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 active:scale-95 text-[#070B12] text-xs font-bold transition shadow-lg shadow-sky-500/20"
          >
            <Plus className="w-4 h-4" />
            <span>PUBLISH MESH RECORD</span>
          </button>
        </div>

        {/* Live Query Interactive Sandbox */}
        <form onSubmit={handleResolve} className="mt-5 pt-4 border-t border-slate-800">
          <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono mb-1.5">
            P2P Distributed Resolver Diagnostic Console
          </label>
          <div className="flex items-center gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="dns-query-input"
                type="text"
                value={queryInput}
                onChange={(e) => setQueryInput(e.target.value)}
                placeholder="Query sovereign domain (e.g. gateway.mesh, core.sovereign, wiki.sovereign.mesh)"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#070B12] border border-slate-700 focus:border-sky-400 text-white font-mono text-xs outline-none transition"
              />
            </div>
            <button
              id="resolve-dns-btn"
              type="submit"
              disabled={isResolving}
              className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 active:scale-95 border border-sky-500/40 text-sky-400 hover:text-sky-300 text-xs font-bold font-mono transition shadow-md disabled:opacity-50"
            >
              {isResolving ? 'RESOLVING DHT...' : 'RESOLVE RECORD'}
            </button>
          </div>
        </form>

        {/* Resolution Result Card */}
        {queryResult && (
          <div className="mt-4 p-4 rounded-xl bg-[#070B12] border border-emerald-500/40">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span className="font-mono text-sm font-bold text-white">{queryResult.domain}</span>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold font-mono bg-cyan-950 text-cyan-400 border border-cyan-800">
                  {queryResult.recordType}
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold font-mono bg-emerald-950 text-emerald-400 border border-emerald-800">
                  DNSSEC VERIFIED
                </span>
              </div>
              <div className="text-slate-400 text-xs font-mono">
                TTL: <span className="text-white">{queryResult.ttl}s</span> · {queryResult.updatedAt}
              </div>
            </div>

            <div className="mt-2.5 pt-2 border-t border-slate-800 flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <span className="text-slate-500 text-xs font-mono">TARGET:</span>
                <span className="font-mono text-xs text-emerald-400 font-bold selection:bg-emerald-900">
                  {queryResult.target}
                </span>
              </div>
              <span className="text-[10px] text-slate-500 font-mono">
                {queryResult.isAuthoritative ? 'AUTHORITATIVE ROOT ZONE' : 'P2P SWARM CACHED'}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Record Management Table Header & Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2">
          <Globe className="w-4 h-4 text-sky-400" />
          <h3 className="text-white font-bold text-sm tracking-wide">
            COMMUNITY ZONE DATABASE ({filteredRecords.length} RECORDS)
          </h3>
        </div>

        <div className="flex items-center gap-3">
          {/* Quick Search */}
          <input
            type="text"
            value={searchFilter}
            onChange={(e) => setSearchFilter(e.target.value)}
            placeholder="Filter records..."
            className="px-3 py-1.5 rounded-lg bg-[#0F172A] border border-slate-800 text-xs font-mono text-white focus:border-sky-500 outline-none w-48"
          />

          {/* Type Filter */}
          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-900 border border-slate-800 text-xs font-mono">
            {['ALL', 'AAAA', 'IPFS_CID', 'A'].map((t) => (
              <button
                key={t}
                onClick={() => setFilterType(t)}
                className={`px-2 py-1 rounded text-[10px] font-semibold transition ${
                  filterType === t ? 'bg-sky-500 text-[#070B12] font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Records List Table */}
      <div className="flex flex-col gap-2.5">
        {filteredRecords.map((rec) => (
          <div
            key={rec.id}
            id={`dns-record-${rec.id}`}
            className="p-4 rounded-xl bg-[#0F172A] border border-slate-800 hover:border-slate-700 transition flex flex-col md:flex-row md:items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="px-2.5 py-1 rounded text-xs font-bold font-mono bg-[#070B12] text-sky-400 border border-slate-700 shrink-0">
                {rec.recordType}
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-white text-sm font-mono truncate">{rec.domain}</span>
                  {rec.isAuthoritative && (
                    <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-emerald-950/70 text-emerald-400 border border-emerald-800 shrink-0">
                      AUTH ROOT
                    </span>
                  )}
                </div>
                <div className="font-mono text-xs text-slate-400 truncate mt-0.5">
                  {rec.target}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-4 text-xs font-mono text-slate-400 shrink-0">
              <span className="flex items-center gap-1 text-emerald-400">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>DNSSEC Valid</span>
              </span>
              <span className="text-slate-500">TTL {rec.ttl}s</span>
              <span className="text-slate-500">{rec.updatedAt}</span>
              <button
                onClick={() => {
                  setQueryInput(rec.domain);
                  handleResolve();
                }}
                className="p-1 text-slate-400 hover:text-sky-400 transition"
                title="Resolve in Console"
              >
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Publish Record Modal */}
      {showPublishModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="w-full max-w-lg p-6 rounded-2xl bg-[#0F172A] border border-sky-500/50 shadow-2xl">
            <h3 className="text-white font-bold text-base mb-1">Broadcast Decentralized DNS Record</h3>
            <p className="text-slate-400 text-xs mb-4">
              Publishes an authoritative record to the Sovereign Mesh Handshake DHT root zone.
            </p>

            <form onSubmit={handlePublish} className="flex flex-col gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1 font-mono uppercase">
                  Domain Name (.mesh / .hns / .sovereign)
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. library.mesh or studio.hns"
                  value={newDomain}
                  onChange={(e) => setNewDomain(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#070B12] border border-slate-700 text-white text-xs font-mono focus:border-sky-500 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1 font-mono uppercase">
                    Record Type
                  </label>
                  <select
                    value={newType}
                    onChange={(e) => setNewType(e.target.value as 'AAAA' | 'A' | 'IPFS_CID' | 'TXT')}
                    className="w-full px-3 py-2 rounded-lg bg-[#070B12] border border-slate-700 text-white text-xs font-mono focus:border-sky-500 outline-none"
                  >
                    <option value="AAAA">AAAA (IPv6 Address)</option>
                    <option value="IPFS_CID">IPFS_CID (InterPlanetary CID)</option>
                    <option value="A">A (IPv4 Local Relay)</option>
                    <option value="TXT">TXT (Verification Key)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1 font-mono uppercase">
                    TTL (Seconds)
                  </label>
                  <input
                    type="number"
                    min="60"
                    max="86400"
                    value={newTtl}
                    onChange={(e) => setNewTtl(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg bg-[#070B12] border border-slate-700 text-white text-xs font-mono focus:border-sky-500 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1 font-mono uppercase">
                  Target Destination / Payload
                </label>
                <input
                  type="text"
                  required
                  placeholder={
                    newType === 'AAAA'
                      ? 'fc00:7a91:e008::1'
                      : newType === 'IPFS_CID'
                      ? 'bafybeicg2k3p7q7q264z3...'
                      : '10.64.0.1'
                  }
                  value={newTarget}
                  onChange={(e) => setNewTarget(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#070B12] border border-slate-700 text-white text-xs font-mono focus:border-sky-500 outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 mt-2">
                <button
                  type="button"
                  onClick={() => setShowPublishModal(false)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-400 hover:text-white hover:bg-slate-800 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-[#070B12] text-xs font-bold transition shadow-md"
                >
                  Broadcast to DHT
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
