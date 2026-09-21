import React from 'react';
import { AppTab } from '../types';
import { 
  Layers, 
  Router, 
  Globe, 
  TrendingUp, 
  FolderDown, 
  Radio, 
  Server, 
  ShieldCheck, 
  Wifi, 
  Cpu,
  Activity,
  HelpCircle
} from 'lucide-react';
import { playRadioChirp } from '../utils/audio';

interface SidebarProps {
  currentTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  nodeCount: number;
  linkCount: number;
  onOpenWelcome?: () => void;
}

interface NavItem {
  id: AppTab;
  label: string;
  sub: string;
  hotkey: string;
  icon: React.ElementType;
  badge?: string;
  accentColor: string;
}

const NAV_ITEMS: NavItem[] = [
  {
    id: 'TOPOLOGY_3D',
    label: '3D WebGL Topology',
    sub: 'Interactive Mesh Orbit',
    hotkey: '1',
    icon: Layers,
    accentColor: 'text-cyan-400',
  },
  {
    id: 'HEALTH_MAP',
    label: 'Mesh Health Map',
    sub: 'Latency & Loss Heatmap',
    hotkey: '2',
    icon: Activity,
    accentColor: 'text-rose-400',
    badge: 'HEAT',
  },
  {
    id: 'ROUTING_PEERS',
    label: 'Mesh Router & Peers',
    sub: 'Babel / ASN / Links',
    hotkey: '3',
    icon: Router,
    accentColor: 'text-emerald-400',
  },
  {
    id: 'SOVEREIGN_DNS',
    label: 'Sovereign Root DNS',
    sub: 'Handshake / .mesh Zone',
    hotkey: '4',
    icon: Globe,
    accentColor: 'text-sky-400',
  },
  {
    id: 'TRANSIT_BILLING',
    label: 'Bandwidth Transit',
    sub: 'Althea Pay-Per-Forward',
    hotkey: '5',
    icon: TrendingUp,
    accentColor: 'text-amber-400',
  },
  {
    id: 'IPFS_STORAGE',
    label: 'IPFS Community CDN',
    sub: 'Offline dWeb Swarm',
    hotkey: '6',
    icon: FolderDown,
    accentColor: 'text-amber-400',
  },
  {
    id: 'RELAY_PACKETS',
    label: 'Relay Radio Comms',
    sub: 'Reticulum Terminal',
    hotkey: '7',
    icon: Radio,
    accentColor: 'text-cyan-400',
  },
];

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  onSelectTab,
  nodeCount,
  linkCount,
  onOpenWelcome,
}) => {
  return (
    <aside
      id="desktop-sidebar"
      className="w-64 bg-[#090E17] border-r border-slate-800 flex flex-col justify-between shrink-0 select-none"
    >
      {/* Navigation Group */}
      <div className="p-4 flex flex-col gap-1.5">
        <div className="px-3 py-2 text-[10px] font-bold text-slate-500 uppercase tracking-widest font-mono">
          WORKSTATION MODULES
        </div>

        {NAV_ITEMS.map((item) => {
          const isActive = currentTab === item.id;
          const Icon = item.icon;

          return (
            <button
              key={item.id}
              id={`nav-tab-${item.id.toLowerCase()}`}
              onClick={() => {
                onSelectTab(item.id);
                playRadioChirp(720, 0.03);
              }}
              className={`flex items-center justify-between px-3 py-2.5 rounded-xl transition-all duration-200 text-left ${
                isActive
                  ? 'bg-[#1E293B] border border-cyan-500/40 text-white shadow-lg shadow-cyan-500/10'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50 border border-transparent'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <Icon
                  className={`w-4 h-4 shrink-0 transition ${
                    isActive ? item.accentColor : 'text-slate-500'
                  }`}
                />
                <div className="min-w-0">
                  <div className="text-xs font-bold truncate leading-tight">{item.label}</div>
                  <div className="text-[10px] font-mono text-slate-500 truncate mt-0.5">{item.sub}</div>
                </div>
              </div>

              {/* Hotkey Indicator */}
              <kbd className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-[#070B12] border border-slate-700 text-slate-400 shrink-0 ml-2">
                {item.hotkey}
              </kbd>
            </button>
          );
        })}
      </div>

      {/* Bottom Interface Status Panel */}
      <div className="p-4 border-t border-slate-800/80 bg-[#070B12]/80">
        {onOpenWelcome && (
          <button
            id="sidebar-welcome-guide-btn"
            onClick={onOpenWelcome}
            className="w-full mb-3 p-2 rounded-xl bg-cyan-950/40 hover:bg-cyan-900/50 border border-cyan-500/30 text-cyan-300 hover:text-white transition flex items-center justify-between text-xs font-mono group"
          >
            <span className="flex items-center gap-1.5">
              <HelpCircle className="w-3.5 h-3.5 text-cyan-400 group-hover:scale-110 transition-transform" />
              <span className="font-bold">Welcome & Quick Guide</span>
            </span>
            <span className="text-[10px] text-slate-500 uppercase">Intro</span>
          </button>
        )}

        <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider font-mono mb-2 flex items-center justify-between">
          <span>Active Interfaces</span>
          <span className="text-emerald-400 flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span>3 Up</span>
          </span>
        </div>

        <div className="flex flex-col gap-1.5 font-mono text-[11px]">
          <div className="flex items-center justify-between text-slate-400">
            <span className="flex items-center gap-1.5">
              <Wifi className="w-3 h-3 text-cyan-400" />
              <span>wlan0 (802.11s)</span>
            </span>
            <span className="text-emerald-400 font-bold">54 Mbps</span>
          </div>

          <div className="flex items-center justify-between text-slate-400">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-3 h-3 text-emerald-400" />
              <span>tun0 (WireGuard)</span>
            </span>
            <span className="text-emerald-400 font-bold">100 Mbps</span>
          </div>

          <div className="flex items-center justify-between text-slate-400">
            <span className="flex items-center gap-1.5">
              <Server className="w-3 h-3 text-purple-400" />
              <span>eth0 (SFP+ WAN)</span>
            </span>
            <span className="text-cyan-400 font-bold">10 Gbps</span>
          </div>
        </div>

        <div className="mt-3 pt-2.5 border-t border-slate-800 text-[10px] text-slate-500 font-mono flex justify-between">
          <span>Mesh v4.2.0-x86_64</span>
          <span>Babeld v1.12</span>
        </div>
      </div>
    </aside>
  );
};
