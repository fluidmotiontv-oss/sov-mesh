import React, { useState } from 'react';
import { 
  Radio, 
  X, 
  Layers, 
  Activity, 
  Router, 
  Globe, 
  TrendingUp, 
  FolderDown, 
  ShieldCheck, 
  Cpu, 
  Zap, 
  ArrowRight, 
  CheckCircle,
  HelpCircle,
  Command,
  Flame,
  GitBranch
} from 'lucide-react';
import { AppTab, MeshNode } from '../types';
import { playRadioChirp } from '../utils/audio';

interface WelcomeModalProps {
  localNode: MeshNode;
  onClose: () => void;
  onNavigateTab: (tab: AppTab) => void;
}

export const WelcomeModal: React.FC<WelcomeModalProps> = ({
  localNode,
  onClose,
  onNavigateTab,
}) => {
  const [dontShowAgain, setDontShowAgain] = useState<boolean>(() => {
    return localStorage.getItem('sovereign_mesh_welcome_dismissed') === 'true';
  });

  const [activeTourIndex, setActiveTourIndex] = useState<number>(0);

  const handleDismiss = () => {
    if (dontShowAgain) {
      localStorage.setItem('sovereign_mesh_welcome_dismissed', 'true');
    } else {
      localStorage.removeItem('sovereign_mesh_welcome_dismissed');
    }
    playRadioChirp(720, 0.05);
    onClose();
  };

  const handleJumpToTab = (tab: AppTab) => {
    if (dontShowAgain) {
      localStorage.setItem('sovereign_mesh_welcome_dismissed', 'true');
    }
    playRadioChirp(840, 0.06);
    onNavigateTab(tab);
    onClose();
  };

  const TOUR_MODULES = [
    {
      tab: 'TOPOLOGY_3D' as AppTab,
      hotkey: '1',
      title: '3D WebGL Mesh Topology',
      badge: 'SPATIAL VIEW',
      badgeColor: 'text-cyan-400 bg-cyan-950/60 border-cyan-500/30',
      icon: Layers,
      description:
        'Interactive 3D orbit visualization of regional mesh nodes, fiber backbones, directional Wi-Fi links, and solar edge repeaters. Drag to orbit, scroll to zoom, and select any node to inspect telemetry.',
      keyCapabilities: [
        'Live throughput rates & link status',
        'Camera orbital presets & auto-rotation',
        'Node hardware & antenna telemetry',
      ],
    },
    {
      tab: 'HEALTH_MAP' as AppTab,
      hotkey: '2',
      title: 'Mesh Health & Thermal Map',
      badge: 'GAUSSIAN HEATMAP',
      badgeColor: 'text-rose-400 bg-rose-950/60 border-rose-500/30',
      icon: Flame,
      description:
        'Multi-point Gaussian thermal radiance field overlaid across the mesh topology. Color-coded spectrum ranges from Optimal Emerald (<15ms RTT, <0.3% loss) to Critical Crimson (>50ms RTT, >2.5% loss).',
      keyCapabilities: [
        'Composite, Latency, and Packet Loss layers',
        'Adjustable thermal radiance & diffusion radius',
        'Interactive link inspector & chaos simulation',
      ],
    },
    {
      tab: 'ROUTING_PEERS' as AppTab,
      hotkey: '3',
      title: 'Babel Router & Auto-Rebalancer',
      badge: 'RFC 8966 ENGINE',
      badgeColor: 'text-emerald-400 bg-emerald-950/60 border-emerald-500/30',
      icon: GitBranch,
      description:
        'Autonomous distance-vector routing daemon with dynamic route rebalancing. Automatically inflates Babel metric costs and diverts transit traffic when packet loss exceeds configurable thresholds.',
      keyCapabilities: [
        'Configurable loss threshold (0.2%–3.0%)',
        'Proportional ETX & fast-failover algorithms',
        'Autonomous background tuning daemon',
      ],
    },
    {
      tab: 'SOVEREIGN_DNS' as AppTab,
      hotkey: '4',
      title: 'Sovereign Decentralized DNS',
      badge: 'P2P RESOLVER',
      badgeColor: 'text-purple-400 bg-purple-950/60 border-purple-500/30',
      icon: Globe,
      description:
        'Decentralized name authority operating independent of ICANN. Publish and resolve local .mesh, .i2p, and .onion domains with cryptographic DNSSEC signatures and zero tracking.',
      keyCapabilities: [
        'Instant A, AAAA, and TXT record publishing',
        'Local trustless cache with peer replication',
        'Zero upstream telecom or authority censorship',
      ],
    },
    {
      tab: 'TRANSIT_BILLING' as AppTab,
      hotkey: '5',
      title: 'Bandwidth Transit Accounting',
      badge: 'MICROPAYMENTS',
      badgeColor: 'text-amber-400 bg-amber-950/60 border-amber-500/30',
      icon: TrendingUp,
      description:
        'Autonomous micropayment ledger crediting your station in MESH-CR tokens for forwarding neighbor packets and relaying egress traffic through your high-speed uplink.',
      keyCapabilities: [
        'Configurable credit transit pricing per GB',
        'Real-time transit accounting ledgers',
        'Automated settlement proofs',
      ],
    },
    {
      tab: 'IPFS_STORAGE' as AppTab,
      hotkey: '6',
      title: 'IPFS Cache & Reticulum Radio',
      badge: 'OFF-GRID',
      badgeColor: 'text-cyan-400 bg-cyan-950/60 border-cyan-500/30',
      icon: FolderDown,
      description:
        'Store and pin critical offline emergency manuals, maps, and packages via local IPFS caching, and broadcast encrypted off-grid telemetry over 868MHz LoRa radio packets.',
      keyCapabilities: [
        'Content-addressed distributed pinning',
        'Multi-hop LoRa radio packet dispatch',
        'Autonomous offline survivability',
      ],
    },
  ];

  return (
    <div
      id="welcome-modal-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200"
      onClick={handleDismiss}
    >
      <div
        id="welcome-modal-window"
        className="w-full max-w-4xl bg-[#0B1120] border border-cyan-500/30 rounded-2xl shadow-2xl shadow-cyan-500/10 flex flex-col max-h-[90vh] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Bar */}
        <div className="p-6 bg-[#070B12] border-b border-slate-800 flex items-start justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center shrink-0 text-cyan-400 shadow-lg shadow-cyan-500/10">
              <Radio className="w-6 h-6 animate-pulse" />
            </div>

            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-cyan-950 text-cyan-300 border border-cyan-500/40">
                  AUTONOMOUS MESH WORKSTATION
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-950/80 text-emerald-400 border border-emerald-500/40 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                  DAEMON ONLINE
                </span>
                <span className="text-slate-500 font-mono text-xs">v4.2.0-x86_64</span>
              </div>

              <h2 className="text-xl font-black text-white tracking-wide font-mono mt-1">
                WELCOME TO SOVEREIGN MESH
              </h2>
              <p className="text-slate-400 text-xs mt-1 max-w-2xl leading-relaxed">
                You are operating local node <strong className="text-cyan-300 font-mono">{localNode.name}</strong> ({localNode.asn} · {localNode.meshIpv6}). 
                This workstation gives you complete sovereignty over regional mesh routing, telemetry diagnostics, peer discovery, and decentralized transit accounting.
              </p>
            </div>
          </div>

          <button
            id="welcome-modal-close-btn"
            onClick={handleDismiss}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition border border-slate-700 shrink-0"
            title="Close welcome screen"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body: Two Column Layout */}
        <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Interactive Feature Walkthrough (7 cols) */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                <HelpCircle className="w-3.5 h-3.5 text-cyan-400" />
                Workstation Modules & Capabilities
              </span>
              <span className="text-[11px] font-mono text-slate-500">
                Module {activeTourIndex + 1} of {TOUR_MODULES.length}
              </span>
            </div>

            {/* Module Selector Pill Tabs */}
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 p-1 bg-[#070B12] rounded-xl border border-slate-800">
              {TOUR_MODULES.map((mod, idx) => {
                const IconComponent = mod.icon;
                const isActive = activeTourIndex === idx;
                return (
                  <button
                    key={mod.title}
                    onClick={() => {
                      setActiveTourIndex(idx);
                      playRadioChirp(680 + idx * 40, 0.03);
                    }}
                    className={`flex flex-col items-center justify-center p-2 rounded-lg text-xs font-mono transition ${
                      isActive
                        ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                    }`}
                  >
                    <IconComponent className="w-4 h-4 mb-1" />
                    <span className="text-[10px] font-bold">[{mod.hotkey}]</span>
                  </button>
                );
              })}
            </div>

            {/* Active Tour Module Card */}
            {(() => {
              const activeMod = TOUR_MODULES[activeTourIndex];
              const ModIcon = activeMod.icon;
              return (
                <div className="p-5 rounded-xl bg-[#070B12] border border-cyan-500/20 flex flex-col justify-between gap-4">
                  <div className="flex flex-col gap-2.5">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-lg bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
                          <ModIcon className="w-4 h-4" />
                        </div>
                        <h3 className="text-white font-bold text-sm font-mono">
                          {activeMod.title}
                        </h3>
                      </div>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border ${activeMod.badgeColor}`}>
                        {activeMod.badge}
                      </span>
                    </div>

                    <p className="text-slate-300 text-xs leading-relaxed">
                      {activeMod.description}
                    </p>

                    <div className="mt-2 pt-3 border-t border-slate-800/80">
                      <div className="text-[10px] font-bold text-slate-500 uppercase font-mono mb-2">
                        Key Operational Capabilities
                      </div>
                      <div className="flex flex-col gap-1.5">
                        {activeMod.keyCapabilities.map((cap) => (
                          <div key={cap} className="flex items-center gap-2 text-xs text-slate-300">
                            <CheckCircle className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                            <span>{cap}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-800/60">
                    <span className="text-[11px] font-mono text-slate-500">
                      Shortcut: Press <kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-cyan-300 font-bold border border-slate-700">[{activeMod.hotkey}]</kbd>
                    </span>

                    <button
                      onClick={() => handleJumpToTab(activeMod.tab)}
                      className="px-3 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/40 text-xs font-bold font-mono transition flex items-center gap-1.5"
                    >
                      <span>Open View</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Right Column: Mission, Quick Controls & Hotkeys (5 cols) */}
          <div className="lg:col-span-5 flex flex-col gap-4">
            {/* Autonomous ISP Philosophy Card */}
            <div className="p-4 rounded-xl bg-[#070B12] border border-slate-800 flex flex-col gap-2">
              <span className="text-[10px] font-bold text-cyan-400 uppercase tracking-wider font-mono flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" />
                Zero-Trust Mesh Architecture
              </span>
              <p className="text-slate-400 text-xs leading-relaxed">
                Operating a Sovereign Mesh node creates censorship-proof, self-healing local infrastructure. If commercial internet cables are severed or restricted, local packet routing, VoIP, DNS, and IPFS content remain 100% operational.
              </p>
            </div>

            {/* Quick Keyboard Hotkeys Cheat Sheet */}
            <div className="p-4 rounded-xl bg-[#070B12] border border-slate-800 flex flex-col gap-2.5">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono flex items-center gap-1.5">
                <Command className="w-3.5 h-3.5 text-cyan-400" />
                Workstation Keyboard Shortcuts
              </span>

              <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                <div className="flex items-center justify-between p-1.5 rounded bg-[#0B1120] border border-slate-800">
                  <span className="text-slate-400 text-[11px]">3D Topology</span>
                  <kbd className="px-1.5 py-0.5 rounded bg-slate-900 text-cyan-300 font-bold border border-slate-700">1</kbd>
                </div>
                <div className="flex items-center justify-between p-1.5 rounded bg-[#0B1120] border border-slate-800">
                  <span className="text-slate-400 text-[11px]">Health Map</span>
                  <kbd className="px-1.5 py-0.5 rounded bg-slate-900 text-rose-300 font-bold border border-slate-700">2</kbd>
                </div>
                <div className="flex items-center justify-between p-1.5 rounded bg-[#0B1120] border border-slate-800">
                  <span className="text-slate-400 text-[11px]">Babel Router</span>
                  <kbd className="px-1.5 py-0.5 rounded bg-slate-900 text-emerald-300 font-bold border border-slate-700">3</kbd>
                </div>
                <div className="flex items-center justify-between p-1.5 rounded bg-[#0B1120] border border-slate-800">
                  <span className="text-slate-400 text-[11px]">Sovereign DNS</span>
                  <kbd className="px-1.5 py-0.5 rounded bg-slate-900 text-purple-300 font-bold border border-slate-700">4</kbd>
                </div>
                <div className="flex items-center justify-between p-1.5 rounded bg-[#0B1120] border border-slate-800">
                  <span className="text-slate-400 text-[11px]">Transit Ledger</span>
                  <kbd className="px-1.5 py-0.5 rounded bg-slate-900 text-amber-300 font-bold border border-slate-700">5</kbd>
                </div>
                <div className="flex items-center justify-between p-1.5 rounded bg-[#0B1120] border border-slate-800">
                  <span className="text-slate-400 text-[11px]">IPFS Storage</span>
                  <kbd className="px-1.5 py-0.5 rounded bg-slate-900 text-cyan-300 font-bold border border-slate-700">6</kbd>
                </div>
                <div className="flex items-center justify-between p-1.5 rounded bg-[#0B1120] border border-slate-800">
                  <span className="text-slate-400 text-[11px]">Radio Packets</span>
                  <kbd className="px-1.5 py-0.5 rounded bg-slate-900 text-blue-300 font-bold border border-slate-700">7</kbd>
                </div>
                <div className="flex items-center justify-between p-1.5 rounded bg-[#0B1120] border border-slate-800">
                  <span className="text-slate-400 text-[11px]">Announce Babel</span>
                  <kbd className="px-1.5 py-0.5 rounded bg-slate-900 text-cyan-300 font-bold border border-slate-700">P</kbd>
                </div>
              </div>
            </div>

            {/* Node Interface Summary Badge */}
            <div className="p-3 rounded-xl bg-cyan-950/30 border border-cyan-500/20 text-xs font-mono flex items-center justify-between text-slate-300">
              <div className="flex items-center gap-2">
                <Cpu className="w-4 h-4 text-cyan-400" />
                <span>Station: {localNode.hardware}</span>
              </div>
              <span className="text-emerald-400 font-bold">100% Operational</span>
            </div>
          </div>
        </div>

        {/* Modal Footer Controls */}
        <div className="p-4 bg-[#070B12] border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3">
          <label className="flex items-center gap-2 cursor-pointer select-none text-xs text-slate-400 hover:text-slate-200">
            <input
              id="dont-show-again-checkbox"
              type="checkbox"
              checked={dontShowAgain}
              onChange={(e) => setDontShowAgain(e.target.checked)}
              className="rounded bg-slate-900 border-slate-700 text-cyan-500 focus:ring-0 w-4 h-4"
            />
            <span>Don't show this intro automatically on launch</span>
          </label>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <button
              id="dismiss-welcome-btn"
              onClick={handleDismiss}
              className="px-5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 active:scale-95 text-[#070B12] text-xs font-bold font-mono transition shadow-lg shadow-cyan-500/20 flex items-center gap-1.5"
            >
              <Zap className="w-4 h-4" />
              <span>ENTER WORKSTATION</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
