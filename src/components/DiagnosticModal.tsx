import React, { useState } from 'react';
import { MeshNode } from '../types';
import { 
  X, 
  Terminal, 
  Cpu, 
  Radio, 
  ShieldCheck, 
  HardDrive, 
  Activity, 
  Play, 
  CheckCircle,
  Copy,
  Check
} from 'lucide-react';
import { playRadioChirp } from '../utils/audio';

interface DiagnosticModalProps {
  localNode: MeshNode;
  onClose: () => void;
}

export const DiagnosticModal: React.FC<DiagnosticModalProps> = ({
  localNode,
  onClose,
}) => {
  const [pingTarget, setPingTarget] = useState('fc00:7a91:e002::4');
  const [pingLogs, setPingLogs] = useState<string[]>([
    'PING fc00:7a91:e002::4 (Community Relay Bravo) 56 data bytes',
    '64 bytes from fc00:7a91:e002::4: icmp_seq=1 ttl=64 time=18.4 ms [Babel 802.11s]',
    '64 bytes from fc00:7a91:e002::4: icmp_seq=2 ttl=64 time=17.9 ms [Babel 802.11s]',
    '--- fc00:7a91:e002::4 ping statistics ---',
    '2 packets transmitted, 2 received, 0% packet loss, rtt min/avg/max = 17.9/18.1/18.4 ms',
  ]);
  const [isRunningPing, setIsRunningPing] = useState(false);
  const [copiedKey, setCopiedKey] = useState(false);

  const runPingTest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pingTarget) return;

    setIsRunningPing(true);
    playRadioChirp(740, 0.05);

    setPingLogs([
      `PING ${pingTarget} 56 data bytes...`,
      `Pinging mesh peer over autonomous IPv6 routing table...`,
    ]);

    setTimeout(() => {
      const rtt = (Math.random() * 15 + 8).toFixed(1);
      setPingLogs((prev) => [
        ...prev,
        `64 bytes from ${pingTarget}: icmp_seq=1 ttl=64 time=${rtt} ms (via Babel hop)`,
        `64 bytes from ${pingTarget}: icmp_seq=2 ttl=64 time=${(parseFloat(rtt) - 0.4).toFixed(1)} ms`,
        `--- ${pingTarget} ping statistics ---`,
        `2 packets transmitted, 2 received, 0% packet loss, avg rtt = ${rtt} ms`,
      ]);
      setIsRunningPing(false);
      playRadioChirp(980, 0.06);
    }, 600);
  };

  const handleCopyKey = () => {
    navigator.clipboard.writeText('mesh-pubkey-4a92c81f9b0e3d5a7c2e1b4f8a0d9e3c');
    setCopiedKey(true);
    playRadioChirp(840, 0.04);
    setTimeout(() => setCopiedKey(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm select-none">
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 rounded-2xl bg-[#0F172A] border border-cyan-500/40 shadow-2xl flex flex-col gap-5">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-cyan-950/70 border border-cyan-500/40 flex items-center justify-center text-cyan-400">
              <Cpu className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-white font-bold text-base">Node Station System Diagnostics</h3>
              <p className="text-slate-400 text-xs font-mono">
                {localNode.name} · {localNode.asn} · Linux 6.10.8-sovereign-mesh-x86_64
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* System Specs Overview */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
          <div className="p-3 rounded-xl bg-[#070B12] border border-slate-800">
            <div className="text-[10px] text-slate-500 font-bold uppercase">Babeld Uptime</div>
            <div className="text-emerald-400 font-bold text-sm mt-0.5">48d 14h 22m</div>
            <div className="text-[10px] text-slate-500 mt-0.5">Zero Crashes</div>
          </div>

          <div className="p-3 rounded-xl bg-[#070B12] border border-slate-800">
            <div className="text-[10px] text-slate-500 font-bold uppercase">CPU Load</div>
            <div className="text-cyan-400 font-bold text-sm mt-0.5">14% (16 Cores)</div>
            <div className="text-[10px] text-slate-500 mt-0.5">42°C Thermal</div>
          </div>

          <div className="p-3 rounded-xl bg-[#070B12] border border-slate-800">
            <div className="text-[10px] text-slate-500 font-bold uppercase">RAM Allocation</div>
            <div className="text-white font-bold text-sm mt-0.5">4.2 / 64 GB</div>
            <div className="text-[10px] text-slate-500 mt-0.5">ZFS ARC Cache</div>
          </div>

          <div className="p-3 rounded-xl bg-[#070B12] border border-slate-800">
            <div className="text-[10px] text-slate-500 font-bold uppercase">WireGuard Peers</div>
            <div className="text-emerald-400 font-bold text-sm mt-0.5">6 Active</div>
            <div className="text-[10px] text-slate-500 mt-0.5">ChaCha20-Poly1305</div>
          </div>
        </div>

        {/* Cryptographic Identity */}
        <div className="p-3.5 rounded-xl bg-[#070B12] border border-slate-800 flex items-center justify-between gap-3 text-xs font-mono">
          <div className="min-w-0">
            <div className="text-[10px] text-slate-500 font-bold uppercase">Node Cryptographic Public Key (Ed25519)</div>
            <div className="text-cyan-400 truncate mt-0.5">
              mesh-pubkey-4a92c81f9b0e3d5a7c2e1b4f8a0d9e3c
            </div>
          </div>
          <button
            onClick={handleCopyKey}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold shrink-0 transition"
          >
            {copiedKey ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedKey ? 'Copied' : 'Copy Key'}</span>
          </button>
        </div>

        {/* Interactive Mesh Ping / Traceroute Tool */}
        <div className="p-4 rounded-xl bg-[#070B12] border border-slate-800">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <Terminal className="w-4 h-4 text-cyan-400" />
              <span className="text-xs font-bold font-mono text-white uppercase">
                Autonomous Mesh Ping & Traceroute Utility
              </span>
            </div>
            <span className="text-[10px] font-mono text-slate-500">ICMPv6 / Babel Cost Metric</span>
          </div>

          <form onSubmit={runPingTest} className="flex gap-2 mb-3">
            <input
              type="text"
              value={pingTarget}
              onChange={(e) => setPingTarget(e.target.value)}
              placeholder="Target mesh IPv6 address..."
              className="flex-1 px-3 py-2 rounded-lg bg-[#0F172A] border border-slate-700 text-white font-mono text-xs focus:border-cyan-400 outline-none"
            />
            <button
              type="submit"
              disabled={isRunningPing}
              className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-[#070B12] font-bold text-xs font-mono transition flex items-center gap-1.5 disabled:opacity-50"
            >
              <Play className="w-3.5 h-3.5" />
              <span>{isRunningPing ? 'TESTING...' : 'RUN PING'}</span>
            </button>
          </form>

          {/* Terminal log output */}
          <div className="p-3 rounded-lg bg-black/80 border border-slate-900 font-mono text-[11px] text-emerald-400 h-32 overflow-y-auto flex flex-col gap-1 leading-relaxed">
            {pingLogs.map((log, idx) => (
              <div key={idx} className={log.startsWith('---') ? 'text-cyan-400 font-bold' : ''}>
                {log}
              </div>
            ))}
          </div>
        </div>

        {/* Close Button */}
        <div className="flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold transition"
          >
            Close Diagnostics
          </button>
        </div>
      </div>
    </div>
  );
};
