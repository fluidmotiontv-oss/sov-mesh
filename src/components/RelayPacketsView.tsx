import React, { useState } from 'react';
import { RelayPacket, MeshNode } from '../types';
import { 
  Radio, 
  Send, 
  Lock, 
  CheckCircle, 
  Cpu, 
  Terminal, 
  Antenna, 
  Activity, 
  Filter,
  Layers,
  Sparkles
} from 'lucide-react';
import { playRadioChirp } from '../utils/audio';

interface RelayPacketsViewProps {
  packets: RelayPacket[];
  nodes: MeshNode[];
  onSendPacket: (recipient: string, payload: string) => void;
}

export const RelayPacketsView: React.FC<RelayPacketsViewProps> = ({
  packets,
  nodes,
  onSendPacket,
}) => {
  const [recipient, setRecipient] = useState(nodes[1]?.id || 'node-bravo-relay');
  const [payloadText, setPayloadText] = useState('');
  const [isTransmitting, setIsTransmitting] = useState(false);
  const [searchFilter, setSearchFilter] = useState('');

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = payloadText.trim();
    if (!clean) return;

    setIsTransmitting(true);
    playRadioChirp(920, 0.08);

    setTimeout(() => {
      onSendPacket(recipient, clean);
      setPayloadText('');
      setIsTransmitting(false);
      playRadioChirp(1200, 0.05);
    }, 400);
  };

  const filteredPackets = packets.filter((p) => {
    if (!searchFilter) return true;
    const q = searchFilter.toLowerCase();
    return (
      p.packetId.toLowerCase().includes(q) ||
      p.payload.toLowerCase().includes(q) ||
      p.sender.toLowerCase().includes(q) ||
      p.destination.toLowerCase().includes(q)
    );
  });

  return (
    <div id="relay-packets-view" className="w-full h-full overflow-y-auto p-6 bg-[#070B12] text-[#F8FAFC]">
      {/* Dispatch Terminal Banner */}
      <div className="p-5 rounded-2xl bg-[#0F172A] border border-cyan-500/30 shadow-xl mb-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-pulse shadow-[0_0_8px_#00F0FF]" />
              <h2 className="text-cyan-400 font-bold text-sm tracking-wider uppercase font-mono">
                RETICULUM & LORA RADIO RELAY TERMINAL
              </h2>
            </div>
            <p className="text-slate-400 text-xs mt-1">
              End-to-end encrypted cryptographic mesh packet dispatch. Transmits over dual 802.11s Wi-Fi mesh and 868MHz LoRa radio modems.
            </p>
          </div>

          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#070B12] border border-slate-800 text-xs font-mono text-cyan-300">
            <Radio className="w-4 h-4 text-emerald-400" />
            <span>MODEM: ONLINE (868.1 MHz SF7 / 5.8GHz Mesh)</span>
          </div>
        </div>

        {/* Outbound Packet Dispatcher Form */}
        <form onSubmit={handleSend} className="mt-5 pt-4 border-t border-slate-800">
          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono mb-2">
            Target Destination Node & Hop Path
          </div>

          {/* Quick Target Chips */}
          <div className="flex flex-wrap gap-2 mb-3">
            {nodes.filter((n) => !n.isLocalHostNode).map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => {
                  setRecipient(n.id);
                  playRadioChirp(640, 0.03);
                }}
                className={`px-3 py-1 rounded-lg text-xs font-mono transition ${
                  recipient === n.id
                    ? 'bg-cyan-500 text-[#070B12] font-bold shadow-md shadow-cyan-500/20'
                    : 'bg-[#070B12] border border-slate-700 text-slate-300 hover:text-white hover:border-slate-500'
                }`}
              >
                {n.name}
              </button>
            ))}
          </div>

          {/* Input & Send */}
          <div className="flex items-center gap-3">
            <div className="relative flex-1">
              <Terminal className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="packet-payload-input"
                type="text"
                value={payloadText}
                onChange={(e) => setPayloadText(e.target.value)}
                placeholder="Broadcast payload / encrypted zero-net telemetry message..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#070B12] border border-slate-700 focus:border-cyan-400 text-white font-mono text-xs outline-none transition"
              />
            </div>

            <button
              id="send-packet-btn"
              type="submit"
              disabled={isTransmitting || !payloadText.trim()}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 active:scale-95 disabled:opacity-50 text-[#070B12] text-xs font-bold font-mono transition shadow-lg shadow-cyan-500/20"
            >
              <Send className={`w-3.5 h-3.5 ${isTransmitting ? 'animate-pulse' : ''}`} />
              <span>{isTransmitting ? 'TRANSMITTING...' : 'DISPATCH PACKET'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Packet Stream Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-cyan-400" />
          <h3 className="text-white font-bold text-sm tracking-wide">
            LIVE RELAY PACKET TRACE STREAM ({filteredPackets.length} PACKETS)
          </h3>
        </div>

        <input
          type="text"
          value={searchFilter}
          onChange={(e) => setSearchFilter(e.target.value)}
          placeholder="Filter packets by ID or payload..."
          className="px-3 py-1.5 rounded-lg bg-[#0F172A] border border-slate-800 text-xs font-mono text-white focus:border-cyan-500 outline-none w-64"
        />
      </div>

      {/* Packet Rows */}
      <div className="flex flex-col gap-3">
        {filteredPackets.map((pkt) => {
          const senderNode = nodes.find((n) => n.id === pkt.sender);
          const destNode = nodes.find((n) => n.id === pkt.destination);

          return (
            <div
              key={pkt.packetId}
              id={`packet-card-${pkt.packetId}`}
              className="p-4 rounded-xl bg-[#0F172A] border border-slate-800 hover:border-slate-700 transition flex flex-col gap-2.5"
            >
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                  <span className="font-mono text-xs font-bold text-cyan-400">{pkt.packetId}</span>
                  <div className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-800 text-[10px] font-mono text-slate-300">
                    <Lock className="w-3 h-3 text-emerald-400" />
                    <span>ENCRYPTED</span>
                  </div>
                  <span className="text-xs font-mono text-slate-500">[{pkt.channel}]</span>
                </div>

                <div className="text-xs font-mono text-slate-400">
                  <span className="text-slate-500">{pkt.rssi} dBm</span> ·{' '}
                  <span className="text-emerald-400">SNR +{pkt.snr.toFixed(1)} dB</span> ·{' '}
                  <span className="text-slate-400">{new Date(pkt.timestamp).toLocaleTimeString()}</span>
                </div>
              </div>

              {/* Hop Path Bar */}
              <div className="p-2 rounded-lg bg-[#070B12] border border-slate-800/80 font-mono text-xs flex items-center gap-2 overflow-x-auto">
                <span className="text-slate-500 text-[10px] uppercase font-bold shrink-0">Hops:</span>
                <div className="flex items-center gap-1.5 shrink-0">
                  {pkt.hopPath.map((hop, idx) => {
                    const hopNode = nodes.find((n) => n.id === hop);
                    const isLast = idx === pkt.hopPath.length - 1;

                    return (
                      <React.Fragment key={idx}>
                        <span className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                          idx === 0
                            ? 'bg-cyan-950 text-cyan-300 border border-cyan-800'
                            : isLast
                            ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                            : 'bg-slate-800 text-slate-300'
                        }`}>
                          {hopNode ? hopNode.name : hop}
                        </span>
                        {!isLast && <span className="text-slate-600">→</span>}
                      </React.Fragment>
                    );
                  })}
                </div>
              </div>

              {/* Payload text */}
              <div className="text-xs font-mono text-slate-200 bg-[#070B12]/50 p-2.5 rounded-lg border border-slate-900 leading-relaxed selection:bg-cyan-950">
                {pkt.payload}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
