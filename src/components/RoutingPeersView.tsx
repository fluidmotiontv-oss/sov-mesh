import React, { useState } from 'react';
import { MeshNode, MeshLink, ROLE_METAS } from '../types';
import { 
  RefreshCw, 
  Plus, 
  Lock, 
  Wifi, 
  ArrowUpDown, 
  ShieldCheck, 
  Activity, 
  Sliders,
  CheckCircle,
  ExternalLink,
  Zap,
  AlertTriangle
} from 'lucide-react';
import { playRadioChirp } from '../utils/audio';
import { RouteRebalancer } from './RouteRebalancer';

interface RoutingPeersViewProps {
  nodes: MeshNode[];
  links: MeshLink[];
  selectedNodeId: string;
  onSelectNode: (nodeId: string) => void;
  onAnnounceRoutes: () => void;
  onAddPeerLink: (source: string, target: string, protocol: string, throughput: number) => void;
  onApplyRebalance: (linkId: string, newCost: number, rationale?: string) => void;
  onResetAllMetrics: () => void;
  onInjectTestLoss?: (linkId: string, lossPercent: number) => void;
}

export const RoutingPeersView: React.FC<RoutingPeersViewProps> = ({
  nodes,
  links,
  selectedNodeId,
  onSelectNode,
  onAnnounceRoutes,
  onAddPeerLink,
  onApplyRebalance,
  onResetAllMetrics,
  onInjectTestLoss,
}) => {
  const [isAnnouncing, setIsAnnouncing] = useState(false);
  const [filterRole, setFilterRole] = useState<string>('ALL');
  const [showAddModal, setShowAddModal] = useState(false);

  // New link form
  const [newTarget, setNewTarget] = useState(nodes[1]?.id || '');
  const [newProtocol, setNewProtocol] = useState('Babel / 802.11s');
  const [newThroughput, setNewThroughput] = useState(54);

  const handleAnnounce = () => {
    setIsAnnouncing(true);
    playRadioChirp(840, 0.08);
    onAnnounceRoutes();
    setTimeout(() => {
      setIsAnnouncing(false);
    }, 1200);
  };

  const handleCreateLink = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTarget) return;
    onAddPeerLink('node-alpha-gw', newTarget, newProtocol, newThroughput);
    setShowAddModal(false);
    playRadioChirp(960, 0.06);
  };

  const filteredNodes = nodes.filter((n) => {
    if (filterRole === 'ALL') return true;
    return n.role === filterRole;
  });

  return (
    <div id="routing-peers-view" className="w-full h-full overflow-y-auto p-6 bg-[#070B12] text-[#F8FAFC]">
      {/* Top Banner / Engine Summary */}
      <div className="p-5 rounded-2xl bg-[#0F172A] border border-cyan-500/30 shadow-xl mb-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-pulse shadow-[0_0_8px_#00F0FF]" />
              <h2 className="text-cyan-400 font-bold text-sm tracking-wider uppercase font-mono">
                BABEL ROUTING DAEMON & BGP PEERING ENGINE
              </h2>
            </div>
            <p className="text-slate-400 text-xs mt-1">
              Autonomous wireless mesh route propagation using ETX (Expected Transmission Count) metric and cryptographically validated links.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              id="announce-routes-btn"
              onClick={handleAnnounce}
              disabled={isAnnouncing}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 active:scale-95 border border-cyan-500/40 text-cyan-300 text-xs font-bold transition shadow-md disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isAnnouncing ? 'animate-spin text-cyan-400' : ''}`} />
              <span>{isAnnouncing ? 'BROADCASTING BABEL HELLO...' : 'ANNOUNCE ROUTES'}</span>
            </button>

            <button
              id="open-add-peer-btn"
              onClick={() => setShowAddModal(true)}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 active:scale-95 text-[#070B12] text-xs font-bold transition shadow-lg shadow-cyan-500/20"
            >
              <Plus className="w-4 h-4" />
              <span>ESTABLISH PEER</span>
            </button>
          </div>
        </div>

        {/* Quick Stats Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5 pt-4 border-t border-slate-800">
          <div className="p-3 rounded-xl bg-[#070B12] border border-slate-800">
            <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider font-mono">Total Nodes</div>
            <div className="text-lg font-bold text-white font-mono mt-0.5">{nodes.length} Active</div>
            <div className="text-[10px] text-emerald-400 flex items-center gap-1 mt-0.5">
              <CheckCircle className="w-3 h-3" />
              <span>100% Reachable</span>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-[#070B12] border border-slate-800">
            <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider font-mono">Mesh Links</div>
            <div className="text-lg font-bold text-cyan-400 font-mono mt-0.5">{links.length} Connected</div>
            <div className="text-[10px] text-slate-400">All Encrypted</div>
          </div>

          <div className="p-3 rounded-xl bg-[#070B12] border border-slate-800">
            <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider font-mono">Rebalanced Routes</div>
            <div className="text-lg font-bold text-emerald-400 font-mono mt-0.5">
              {links.filter((l) => l.isRebalanced).length} / {links.length}
            </div>
            <div className="text-[10px] text-cyan-400">
              {links.filter((l) => l.isRebalanced).length > 0 ? 'Babel Costs Tuned' : 'Base Factory Costs'}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-[#070B12] border border-slate-800">
            <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider font-mono">Avg Packet Loss</div>
            <div className="text-lg font-bold text-white font-mono mt-0.5">
              {(links.reduce((acc, l) => acc + l.lossRatePercent, 0) / Math.max(1, links.length)).toFixed(2)}%
            </div>
            <div className="text-[10px] text-emerald-400">
              {links.some((l) => l.lossRatePercent > 1.0) ? 'Degradation Detected' : 'Sub-1% Optimal'}
            </div>
          </div>
        </div>
      </div>

      {/* Automated Route Rebalancer Section */}
      <div className="mb-6">
        <RouteRebalancer
          nodes={nodes}
          links={links}
          onApplyRebalance={onApplyRebalance}
          onResetAllMetrics={onResetAllMetrics}
          onInjectTestLoss={onInjectTestLoss}
        />
      </div>

      {/* Main Grid: Peer Nodes & Active Physical/Virtual Links */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Neighbor Mesh Nodes Table (7 cols) */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h3 className="text-white font-bold text-sm tracking-wide flex items-center gap-2">
              <Activity className="w-4 h-4 text-cyan-400" />
              <span>NEIGHBOR ROUTING NODES ({filteredNodes.length})</span>
            </h3>

            {/* Role Filter Tabs */}
            <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-900 border border-slate-800 text-xs">
              {['ALL', 'GATEWAY_UPLINK', 'COMMUNITY_RELAY', 'SOVEREIGN_DNS'].map((role) => (
                <button
                  key={role}
                  onClick={() => setFilterRole(role)}
                  className={`px-2 py-1 rounded text-[10px] font-semibold transition ${
                    filterRole === role
                      ? 'bg-slate-700 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {role.replace('_', ' ')}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2.5">
            {filteredNodes.map((node) => {
              const isSelected = node.id === selectedNodeId;
              const meta = ROLE_METAS[node.role];

              return (
                <div
                  key={node.id}
                  id={`node-row-${node.id}`}
                  onClick={() => {
                    onSelectNode(node.id);
                    playRadioChirp(680, 0.04);
                  }}
                  className={`p-4 rounded-xl cursor-pointer border transition-all ${
                    isSelected
                      ? 'bg-[#1E293B] border-cyan-500 shadow-lg shadow-cyan-500/10'
                      : 'bg-[#0F172A] border-slate-800/80 hover:border-slate-700 hover:bg-slate-800/50'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-3">
                      <span
                        className="w-3.5 h-3.5 rounded-full mt-1 shrink-0"
                        style={{ backgroundColor: meta.colorHex, boxShadow: `0 0 8px ${meta.colorHex}` }}
                      />
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-white font-bold text-sm">{node.name}</span>
                          {node.isLocalHostNode && (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-cyan-500/20 text-cyan-400 border border-cyan-500/40 font-mono">
                              LOCAL HOST
                            </span>
                          )}
                          <span className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${meta.badgeClass}`}>
                            {meta.label}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 mt-1 font-mono text-xs text-slate-400">
                          <span className="text-cyan-400 font-bold">{node.asn}</span>
                          <span>·</span>
                          <span className="text-slate-300">{node.meshIpv6}</span>
                        </div>
                        <div className="text-[11px] text-slate-500 mt-1">
                          {node.hardware}
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="text-xs font-mono font-bold text-emerald-400">
                        ETX {node.etx}
                      </div>
                      <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                        {node.latencyMs} ms · +{node.snrDb} dB SNR
                      </div>
                      <div className="text-[10px] font-mono text-slate-500 mt-1">
                        TX: {(node.txRateKbps / 1000).toFixed(1)}M / RX: {(node.rxRateKbps / 1000).toFixed(1)}M
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Physical & Virtual Mesh Links (5 cols) */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h3 className="text-white font-bold text-sm tracking-wide flex items-center gap-2">
              <Wifi className="w-4 h-4 text-emerald-400" />
              <span>PEER LINKS & CHANNELS ({links.length})</span>
            </h3>
            <span className="text-xs font-mono text-slate-400">Babel/WireGuard</span>
          </div>

          <div className="flex flex-col gap-3">
            {links.map((link) => {
              const srcNode = nodes.find((n) => n.id === link.source);
              const dstNode = nodes.find((n) => n.id === link.target);
              const qualityPercent = Math.round(link.quality * 100);

              return (
                <div
                  key={link.id}
                  id={`link-card-${link.id}`}
                  className="p-3.5 rounded-xl bg-[#0F172A] border border-slate-800 flex flex-col gap-2.5"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs font-bold text-white">
                      <span>{srcNode?.name || link.source}</span>
                      <ArrowUpDown className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                      <span>{dstNode?.name || link.target}</span>
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap justify-end">
                      {link.isRebalanced && (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[10px] font-mono font-bold">
                          REBALANCED
                        </span>
                      )}
                      {link.lossRatePercent > 1.0 && (
                        <span className="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-400 border border-rose-500/30 text-[10px] font-mono font-bold animate-pulse">
                          LOSS ALERT
                        </span>
                      )}
                      <div className="flex items-center gap-1.5 px-2 py-0.5 rounded bg-slate-800 text-[11px] font-mono text-cyan-300">
                        <Lock className="w-3 h-3 text-emerald-400" />
                        <span>{link.protocol}</span>
                      </div>
                    </div>
                  </div>

                  {/* Progress Quality Bar */}
                  <div>
                    <div className="flex justify-between text-[11px] font-mono mb-1 text-slate-400">
                      <span>Link Health & Signal</span>
                      <span className="text-cyan-400 font-bold">{qualityPercent}% Quality</span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-emerald-500 to-cyan-400 rounded-full transition-all duration-500"
                        style={{ width: `${qualityPercent}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 pt-1 border-t border-slate-800/60 flex-wrap gap-1">
                    <span className="flex items-center gap-1">
                      <Zap className="w-3 h-3 text-cyan-400" />
                      <strong className={link.isRebalanced ? 'text-emerald-400' : 'text-slate-300'}>
                        Babel Cost: {link.babelCost || link.baseBabelCost || 96}
                      </strong>
                    </span>
                    <span className="text-slate-500">{link.channelFreq || '802.11s Mesh'}</span>
                    <span
                      className={
                        link.lossRatePercent > 1.0
                          ? 'text-rose-400 font-bold'
                          : link.lossRatePercent > 0.5
                          ? 'text-amber-400'
                          : 'text-emerald-400'
                      }
                    >
                      {link.lossRatePercent}% Loss
                    </span>
                  </div>

                  {link.rebalanceNotes && (
                    <div className="text-[10px] text-slate-400 bg-[#070B12] p-1.5 rounded border border-slate-800 font-mono">
                      <span className="text-cyan-400 font-bold">Policy: </span>
                      {link.rebalanceNotes}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Add Peer Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="w-full max-w-md p-6 rounded-2xl bg-[#0F172A] border border-cyan-500/50 shadow-2xl">
            <h3 className="text-white font-bold text-base mb-1">Establish Autonomous Mesh Peer Link</h3>
            <p className="text-slate-400 text-xs mb-4">
              Configure Babel link cost metrics and cryptographic tunnel parameters to a neighboring node.
            </p>

            <form onSubmit={handleCreateLink} className="flex flex-col gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1 font-mono uppercase">
                  Target Destination Node
                </label>
                <select
                  value={newTarget}
                  onChange={(e) => setNewTarget(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#070B12] border border-slate-700 text-white text-xs font-mono focus:border-cyan-500 outline-none"
                >
                  {nodes.filter((n) => n.id !== 'node-alpha-gw').map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.name} ({n.asn} - {n.meshIpv6})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1 font-mono uppercase">
                  Routing / Tunnel Protocol
                </label>
                <select
                  value={newProtocol}
                  onChange={(e) => setNewProtocol(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#070B12] border border-slate-700 text-white text-xs font-mono focus:border-cyan-500 outline-none"
                >
                  <option value="Babel / 802.11s">Babel / 802.11s (5GHz Mesh)</option>
                  <option value="WireGuard UDP">WireGuard UDP (Encrypted Overlay)</option>
                  <option value="BGP Peering">BGP Peering (Autonomous System ASN)</option>
                  <option value="CJDNS IPv6">CJDNS End-to-End Cryptographic</option>
                  <option value="Reticulum / LoRa">Reticulum / LoRa (Long Range Radio)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1 font-mono uppercase">
                  Advertised Link Throughput (Mbps): {newThroughput} Mbps
                </label>
                <input
                  type="range"
                  min="5"
                  max="120"
                  value={newThroughput}
                  onChange={(e) => setNewThroughput(Number(e.target.value))}
                  className="w-full accent-cyan-400"
                />
              </div>

              <div className="flex items-center justify-end gap-3 mt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-400 hover:text-white hover:bg-slate-800 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-[#070B12] text-xs font-bold transition shadow-md"
                >
                  Initiate Handshake
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
