import React from 'react';
import { MeshNode, TransitAccount } from '../types';
import { 
  Power, 
  Volume2, 
  VolumeX, 
  Maximize, 
  Minimize, 
  Radio, 
  Cpu, 
  ArrowUp, 
  ArrowDown, 
  Activity, 
  ShieldCheck, 
  Settings2,
  HardDrive,
  HelpCircle
} from 'lucide-react';
import { playRadioChirp } from '../utils/audio';

interface TopbarProps {
  localNode: MeshNode;
  nodeServiceRunning: boolean;
  transitAccount: TransitAccount;
  audioEnabled: boolean;
  isFullscreen: boolean;
  onToggleNodeService: () => void;
  onToggleAudio: () => void;
  onToggleFullscreen: () => void;
  onOpenDiagnostics: () => void;
  onOpenWelcome: () => void;
}

export const Topbar: React.FC<TopbarProps> = ({
  localNode,
  nodeServiceRunning,
  transitAccount,
  audioEnabled,
  isFullscreen,
  onToggleNodeService,
  onToggleAudio,
  onToggleFullscreen,
  onOpenDiagnostics,
  onOpenWelcome,
}) => {
  const txMbps = (localNode.txRateKbps / 1000).toFixed(1);
  const rxMbps = (localNode.rxRateKbps / 1000).toFixed(1);

  return (
    <header
      id="desktop-topbar"
      className="h-16 px-6 bg-[#0B1120] border-b border-slate-800 flex items-center justify-between gap-4 select-none shrink-0"
    >
      {/* Left: Station Identity & Service Toggle */}
      <div className="flex items-center gap-3.5">
        <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-[#0F172A] border border-cyan-500/40 text-cyan-400 shadow-lg shadow-cyan-500/10">
          <Radio className="w-5 h-5" />
        </div>

        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-white font-extrabold text-sm tracking-wider uppercase font-mono">
              SOVEREIGN MESH NODE
            </h1>
            <span className="text-slate-600 font-mono">/</span>
            <span className="text-cyan-400 font-mono text-xs font-bold">{localNode.name}</span>
            <div
              className={`flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold border transition ${
                nodeServiceRunning
                  ? 'bg-emerald-950/70 border-emerald-500/50 text-emerald-400'
                  : 'bg-rose-950/70 border-rose-500/50 text-rose-400'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  nodeServiceRunning ? 'bg-emerald-400 animate-pulse' : 'bg-rose-400'
                }`}
              />
              <span>{nodeServiceRunning ? 'ONLINE' : 'HALTED'}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs font-mono text-slate-400 mt-0.5">
            <span className="text-slate-300">{localNode.asn}</span>
            <span>·</span>
            <span className="text-cyan-300 font-semibold">{localNode.meshIpv6}</span>
            <span>·</span>
            <span className="text-slate-500 hidden xl:inline">{localNode.hardware}</span>
          </div>
        </div>
      </div>

      {/* Middle: Live Throughput Telemetry Badges */}
      <div className="hidden lg:flex items-center gap-6 px-4 py-1.5 rounded-xl bg-[#070B12] border border-slate-800 text-xs font-mono">
        <div className="flex items-center gap-1.5">
          <ArrowUp className="w-3.5 h-3.5 text-cyan-400" />
          <span className="text-slate-400">TX:</span>
          <span className="font-bold text-white">{txMbps} Mb/s</span>
        </div>

        <div className="flex items-center gap-1.5">
          <ArrowDown className="w-3.5 h-3.5 text-emerald-400" />
          <span className="text-slate-400">RX:</span>
          <span className="font-bold text-white">{rxMbps} Mb/s</span>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="text-slate-400">ETX:</span>
          <span className="font-bold text-emerald-400">{localNode.etx}</span>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="text-slate-400">RTT:</span>
          <span className="font-bold text-cyan-400">{localNode.latencyMs}ms</span>
        </div>
      </div>

      {/* Right: Balance Pill & Desktop Utility Controls */}
      <div className="flex items-center gap-3">
        {/* Transit Balance Pill */}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#0F172A] border border-amber-500/40 text-amber-400 text-xs font-mono font-bold shadow-md">
          <span className="text-slate-400 font-normal">BALANCE:</span>
          <span className="text-white font-extrabold">{transitAccount.balanceCredits.toFixed(2)}</span>
          <span className="text-[10px] text-amber-400">MESH-CR</span>
        </div>

        {/* Welcome & Intro Guide Trigger */}
        <button
          id="welcome-guide-btn"
          onClick={onOpenWelcome}
          title="Station Welcome & Quick Intro Guide"
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 text-cyan-300 hover:text-cyan-200 transition text-xs font-mono font-bold"
        >
          <HelpCircle className="w-4 h-4 text-cyan-400" />
          <span className="hidden md:inline">INTRO</span>
        </button>

        {/* Diagnostics Modal Trigger */}
        <button
          id="system-diagnostics-btn"
          onClick={onOpenDiagnostics}
          title="System Diagnostics & Interfaces"
          className="p-2 rounded-xl bg-[#0F172A] hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-cyan-400 transition"
        >
          <Settings2 className="w-4 h-4" />
        </button>

        {/* Audio Toggle */}
        <button
          id="audio-toggle-btn"
          onClick={() => {
            onToggleAudio();
            if (!audioEnabled) {
              setTimeout(() => playRadioChirp(880, 0.05), 50);
            }
          }}
          title={audioEnabled ? 'Mute Radio Audio' : 'Enable Radio SFX (Chirps & Packet Pings)'}
          className="p-2 rounded-xl bg-[#0F172A] hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white transition"
        >
          {audioEnabled ? <Volume2 className="w-4 h-4 text-cyan-400" /> : <VolumeX className="w-4 h-4 text-slate-500" />}
        </button>

        {/* Fullscreen Button */}
        <button
          id="fullscreen-toggle-btn"
          onClick={onToggleFullscreen}
          title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
          className="p-2 rounded-xl bg-[#0F172A] hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white transition"
        >
          {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
        </button>

        {/* Power Service Button */}
        <button
          id="node-service-power-btn"
          onClick={onToggleNodeService}
          title={nodeServiceRunning ? 'Halt Mesh Daemon' : 'Start Mesh Daemon'}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition active:scale-95 ${
            nodeServiceRunning
              ? 'bg-rose-950/40 hover:bg-rose-900/60 border-rose-500/50 text-rose-400'
              : 'bg-emerald-950/40 hover:bg-emerald-900/60 border-emerald-500/50 text-emerald-400'
          }`}
        >
          <Power className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">{nodeServiceRunning ? 'HALT' : 'START'}</span>
        </button>
      </div>
    </header>
  );
};
