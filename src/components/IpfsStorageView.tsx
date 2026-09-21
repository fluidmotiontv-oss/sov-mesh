import React, { useState } from 'react';
import { IpfsContent } from '../types';
import { 
  Pin, 
  FolderDown, 
  Plus, 
  Layers, 
  Share2, 
  FileText, 
  HardDrive, 
  CheckCircle, 
  Copy, 
  Check, 
  X, 
  Eye,
  Server
} from 'lucide-react';
import { playRadioChirp } from '../utils/audio';

interface IpfsStorageViewProps {
  items: IpfsContent[];
  onPinContent: (name: string, description: string, mimeType: string, sizeFormatted: string) => void;
}

export const IpfsStorageView: React.FC<IpfsStorageViewProps> = ({
  items,
  onPinContent,
}) => {
  const [showPinModal, setShowPinModal] = useState(false);
  const [inspectItem, setInspectItem] = useState<IpfsContent | null>(null);
  const [copiedCid, setCopiedCid] = useState<string | null>(null);

  // Pin form fields
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newMime, setNewMime] = useState('application/octet-stream');

  const handleCopyCid = (cid: string) => {
    navigator.clipboard.writeText(cid);
    setCopiedCid(cid);
    playRadioChirp(880, 0.04);
    setTimeout(() => setCopiedCid(null), 2000);
  };

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName) return;

    const fakeSize = `${Math.floor(Math.random() * 450 + 20)} MB`;
    onPinContent(
      newName.trim(),
      newDesc.trim() || 'Community dWeb decentralized asset pinned to sovereign cluster',
      newMime,
      fakeSize
    );

    setNewName('');
    setNewDesc('');
    setShowPinModal(false);
    playRadioChirp(960, 0.08);
  };

  const totalSizeGb = (
    items.reduce((acc, it) => acc + (it.sizeBytes || 100000000), 0) / 1073741824
  ).toFixed(2);

  return (
    <div id="ipfs-storage-view" className="w-full h-full overflow-y-auto p-6 bg-[#070B12] text-[#F8FAFC]">
      {/* Header Overview Card */}
      <div className="p-5 rounded-2xl bg-[#0F172A] border border-amber-500/30 shadow-xl mb-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse shadow-[0_0_8px_#F59E0B]" />
              <h2 className="text-amber-400 font-bold text-sm tracking-wider uppercase font-mono">
                IPFS COMMUNITY NODE & DECENTRALIZED CDN
              </h2>
            </div>
            <p className="text-slate-400 text-xs mt-1">
              Local interplanetary file system daemon. Caches Wikipedia, offline map tiles, emergency guides, and firmware images directly across the mesh swarm.
            </p>
          </div>

          <button
            id="open-pin-asset-btn"
            onClick={() => setShowPinModal(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 active:scale-95 text-[#070B12] text-xs font-bold transition shadow-lg shadow-amber-500/20"
          >
            <Plus className="w-4 h-4" />
            <span>PIN ASSET TO SWARM</span>
          </button>
        </div>

        {/* Swarm Metrics Ribbon */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5 pt-4 border-t border-slate-800">
          <div className="p-3 rounded-xl bg-[#070B12] border border-slate-800">
            <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider font-mono">Pinned Items</div>
            <div className="text-lg font-bold text-white font-mono mt-0.5">{items.length} CIDs</div>
            <div className="text-[10px] text-emerald-400 flex items-center gap-1 mt-0.5">
              <CheckCircle className="w-3 h-3" />
              <span>Locally Preserved</span>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-[#070B12] border border-slate-800">
            <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider font-mono">Cached Size</div>
            <div className="text-lg font-bold text-amber-400 font-mono mt-0.5">{totalSizeGb} GB</div>
            <div className="text-[10px] text-slate-400">Zero-Internet Ready</div>
          </div>

          <div className="p-3 rounded-xl bg-[#070B12] border border-slate-800">
            <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider font-mono">Swarm Peers</div>
            <div className="text-lg font-bold text-cyan-400 font-mono mt-0.5">18 Nodes</div>
            <div className="text-[10px] text-slate-400">DHT Active</div>
          </div>

          <div className="p-3 rounded-xl bg-[#070B12] border border-slate-800">
            <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider font-mono">Bitswap Throughput</div>
            <div className="text-lg font-bold text-white font-mono mt-0.5">42.8 MB/s</div>
            <div className="text-[10px] text-emerald-400">Full P2P Mesh</div>
          </div>
        </div>
      </div>

      {/* Pinned Assets List */}
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-white font-bold text-sm tracking-wide flex items-center gap-2">
          <Pin className="w-4 h-4 text-amber-400" />
          <span>COMMUNITY PINNED ASSETS & DATA ARCHIVES ({items.length})</span>
        </h3>
        <span className="text-xs font-mono text-slate-400">Kubo Cluster / Bitswap</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {items.map((item) => (
          <div
            key={item.cid}
            id={`ipfs-item-${item.cid}`}
            className="p-5 rounded-2xl bg-[#0F172A] border border-slate-800 hover:border-slate-700 transition flex flex-col justify-between"
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2">
                  <div className="w-9 h-9 rounded-xl bg-amber-950/60 border border-amber-500/40 flex items-center justify-center text-amber-400 shrink-0">
                    <HardDrive className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white">{item.name}</h4>
                    <span className="text-[11px] font-mono text-slate-400">{item.mimeType}</span>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <span className="text-xs font-mono font-bold text-cyan-400 bg-[#070B12] px-2.5 py-1 rounded-md border border-slate-800">
                    {item.sizeFormatted}
                  </span>
                </div>
              </div>

              <p className="text-xs text-slate-400 mt-3 leading-relaxed">
                {item.description}
              </p>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-800">
              <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-[#070B12] border border-slate-800/80 mb-3">
                <span className="text-[10px] font-mono text-slate-500 truncate">
                  CID: {item.cid}
                </span>
                <button
                  onClick={() => handleCopyCid(item.cid)}
                  className="p-1 text-slate-400 hover:text-white transition shrink-0"
                  title="Copy CID"
                >
                  {copiedCid === item.cid ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-xs font-mono text-emerald-400 font-semibold flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  <span>{item.replicasAcrossMesh} Mesh Swarm Replicas</span>
                </span>

                <button
                  onClick={() => {
                    setInspectItem(item);
                    playRadioChirp(720, 0.04);
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition"
                >
                  <Eye className="w-3.5 h-3.5 text-amber-400" />
                  <span>Inspect</span>
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Inspect Item Modal */}
      {inspectItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="w-full max-w-lg p-6 rounded-2xl bg-[#0F172A] border border-amber-500/50 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-4">
              <div className="flex items-center gap-2">
                <HardDrive className="w-5 h-5 text-amber-400" />
                <h3 className="text-white font-bold text-base">{inspectItem.name}</h3>
              </div>
              <button
                onClick={() => setInspectItem(null)}
                className="p-1 rounded text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex flex-col gap-3 text-xs font-mono">
              <div className="p-3 rounded-lg bg-[#070B12] border border-slate-800">
                <div className="text-[10px] text-slate-500 font-bold uppercase">Cryptographic Content Identifier (CID v1)</div>
                <div className="text-amber-400 break-all mt-1">{inspectItem.cid}</div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-lg bg-[#070B12] border border-slate-800">
                  <div className="text-[10px] text-slate-500 font-bold uppercase">Size</div>
                  <div className="text-white font-bold text-sm mt-0.5">{inspectItem.sizeFormatted}</div>
                </div>
                <div className="p-3 rounded-lg bg-[#070B12] border border-slate-800">
                  <div className="text-[10px] text-slate-500 font-bold uppercase">MIME Type</div>
                  <div className="text-cyan-400 font-bold text-sm mt-0.5">{inspectItem.mimeType}</div>
                </div>
              </div>

              <div className="p-3 rounded-lg bg-[#070B12] border border-slate-800">
                <div className="text-[10px] text-slate-500 font-bold uppercase">Description</div>
                <p className="text-slate-300 font-sans mt-1 text-xs">{inspectItem.description}</p>
              </div>

              <div className="p-3 rounded-lg bg-emerald-950/40 border border-emerald-500/40 text-emerald-400 flex items-center justify-between">
                <span>Swarm Availability: High</span>
                <span className="font-bold">{inspectItem.replicasAcrossMesh} Verified Nodes</span>
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-5">
              <button
                onClick={() => {
                  handleCopyCid(inspectItem.cid);
                }}
                className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold"
              >
                Copy Content URI
              </button>
              <button
                onClick={() => setInspectItem(null)}
                className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#070B12] text-xs font-bold"
              >
                Close Inspector
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Pin Asset Modal */}
      {showPinModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="w-full max-w-lg p-6 rounded-2xl bg-[#0F172A] border border-amber-500/50 shadow-2xl">
            <h3 className="text-white font-bold text-base mb-1">Pin New DWeb Asset Across Swarm</h3>
            <p className="text-slate-400 text-xs mb-4">
              Imports file blocks into local IPFS blockstore and announces CID chunks to the community mesh DHT.
            </p>

            <form onSubmit={handlePinSubmit} className="flex flex-col gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1 font-mono uppercase">
                  Asset Title
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Local Community Emergency Maps or Debian Repository Mirror"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#070B12] border border-slate-700 text-white text-xs focus:border-amber-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1 font-mono uppercase">
                  MIME Classification
                </label>
                <select
                  value={newMime}
                  onChange={(e) => setNewMime(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#070B12] border border-slate-700 text-white text-xs font-mono focus:border-amber-500 outline-none"
                >
                  <option value="application/x-zim">application/x-zim (ZIM Offline Encyclopedia)</option>
                  <option value="application/octet-stream">application/octet-stream (Firmware & Kernel)</option>
                  <option value="application/vnd.mapbox-vector-tile">application/vnd.mapbox-vector-tile (Map Tiles)</option>
                  <option value="application/pdf">application/pdf (Technical & Medical Docs)</option>
                  <option value="text/html">text/html (Decentralized Website)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1 font-mono uppercase">
                  Description & Context
                </label>
                <textarea
                  rows={3}
                  placeholder="Provide utility notes, checksum details, and version tags..."
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#070B12] border border-slate-700 text-white text-xs focus:border-amber-500 outline-none resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 mt-2">
                <button
                  type="button"
                  onClick={() => setShowPinModal(false)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-400 hover:text-white hover:bg-slate-800 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#070B12] text-xs font-bold transition shadow-md"
                >
                  Pin & Announce to Swarm
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
