import React, { useState, useEffect, useCallback } from 'react';
import { 
  AppTab, 
  MeshNode, 
  MeshLink, 
  DnsRecord, 
  IpfsContent, 
  TransitAccount, 
  RelayPacket 
} from './types';
import { 
  INITIAL_NODES, 
  INITIAL_LINKS, 
  INITIAL_DNS_RECORDS, 
  INITIAL_IPFS_ITEMS, 
  INITIAL_TRANSIT_ACCOUNT, 
  INITIAL_RELAY_PACKETS 
} from './mockData';
import { Topbar } from './components/Topbar';
import { Sidebar } from './components/Sidebar';
import { Topology3DView } from './components/Topology3DView';
import { MeshHealthMapView } from './components/MeshHealthMapView';
import { RoutingPeersView } from './components/RoutingPeersView';
import { SovereignDnsView } from './components/SovereignDnsView';
import { TransitBillingView } from './components/TransitBillingView';
import { IpfsStorageView } from './components/IpfsStorageView';
import { RelayPacketsView } from './components/RelayPacketsView';
import { DiagnosticModal } from './components/DiagnosticModal';
import { WelcomeModal } from './components/WelcomeModal';
import { setAudioEnabled, getAudioEnabled, playRadioChirp, playPacketBurstSound } from './utils/audio';

export default function App() {
  const [currentTab, setCurrentTab] = useState<AppTab>('TOPOLOGY_3D');
  const [nodes, setNodes] = useState<MeshNode[]>(INITIAL_NODES);
  const [links, setLinks] = useState<MeshLink[]>(INITIAL_LINKS);
  const [selectedNodeId, setSelectedNodeId] = useState<string>('node-alpha-gw');
  const [dnsRecords, setDnsRecords] = useState<DnsRecord[]>(INITIAL_DNS_RECORDS);
  const [ipfsItems, setIpfsItems] = useState<IpfsContent[]>(INITIAL_IPFS_ITEMS);
  const [transitAccount, setTransitAccount] = useState<TransitAccount>(INITIAL_TRANSIT_ACCOUNT);
  const [relayPackets, setRelayPackets] = useState<RelayPacket[]>(INITIAL_RELAY_PACKETS);

  const [nodeServiceRunning, setNodeServiceRunning] = useState<boolean>(true);
  const [audioActive, setAudioActive] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [showDiagnostics, setShowDiagnostics] = useState<boolean>(false);
  const [showWelcome, setShowWelcome] = useState<boolean>(() => {
    return localStorage.getItem('sovereign_mesh_welcome_dismissed') !== 'true';
  });

  const localNode = nodes.find((n) => n.isLocalHostNode) || nodes[0];

  // Sound toggle
  const toggleAudio = () => {
    const next = !audioActive;
    setAudioActive(next);
    setAudioEnabled(next);
  };

  // Fullscreen toggle
  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  // Service toggle
  const toggleNodeService = () => {
    setNodeServiceRunning((prev) => {
      const next = !prev;
      playRadioChirp(next ? 880 : 440, 0.08);
      setNodes((current) =>
        current.map((n) =>
          n.isLocalHostNode
            ? { ...n, status: next ? 'ONLINE' : 'OFFLINE' }
            : n
        )
      );
      return next;
    });
  };

  // Real-time Live Network Telemetry Simulation Loop
  useEffect(() => {
    if (!nodeServiceRunning) return;

    const interval = setInterval(() => {
      setNodes((prevNodes) =>
        prevNodes.map((node) => {
          if (!node.isLocalHostNode) return node;
          const txDelta = Math.floor(Math.random() * 81) - 40;
          const rxDelta = Math.floor(Math.random() * 121) - 60;
          return {
            ...node,
            txRateKbps: Math.max(1200, Math.min(9500, node.txRateKbps + txDelta)),
            rxRateKbps: Math.max(2400, Math.min(14500, node.rxRateKbps + rxDelta)),
          };
        })
      );

      // Micro-increment bandwidth transit revenue
      setTransitAccount((prevAcc) => {
        const addedMb = 0.35 + Math.random() * 0.25;
        const earned = addedMb * prevAcc.forwardingRatePerMb;
        return {
          ...prevAcc,
          totalForwardedMb: prevAcc.totalForwardedMb + addedMb,
          balanceCredits: prevAcc.balanceCredits + earned,
          revenueEarned: prevAcc.revenueEarned + earned,
        };
      });
    }, 2800);

    return () => clearInterval(interval);
  }, [nodeServiceRunning]);

  // Keyboard shortcuts for PC
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger if user is typing in an input or textarea
      const tag = (e.target as HTMLElement)?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

      if (e.key === '1') {
        setCurrentTab('TOPOLOGY_3D');
        playRadioChirp(600, 0.03);
      } else if (e.key === '2') {
        setCurrentTab('HEALTH_MAP');
        playRadioChirp(640, 0.03);
      } else if (e.key === '3') {
        setCurrentTab('ROUTING_PEERS');
        playRadioChirp(680, 0.03);
      } else if (e.key === '4') {
        setCurrentTab('SOVEREIGN_DNS');
        playRadioChirp(760, 0.03);
      } else if (e.key === '5') {
        setCurrentTab('TRANSIT_BILLING');
        playRadioChirp(840, 0.03);
      } else if (e.key === '6') {
        setCurrentTab('IPFS_STORAGE');
        playRadioChirp(920, 0.03);
      } else if (e.key === '7') {
        setCurrentTab('RELAY_PACKETS');
        playRadioChirp(1000, 0.03);
      } else if (e.key === 'p' || e.key === 'P') {
        toggleNodeService();
      } else if (e.key === 'm' || e.key === 'M') {
        toggleAudio();
      } else if (e.key === '?' || e.key === 'h' || e.key === 'H') {
        setShowWelcome(true);
        playRadioChirp(700, 0.04);
      } else if (e.key === 'Escape') {
        setShowDiagnostics(false);
        setShowWelcome(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [toggleAudio, toggleNodeService]);

  // Handlers
  const handleUpdateTransitRate = useCallback((rate: number) => {
    setTransitAccount((prev) => ({
      ...prev,
      forwardingRatePerMb: rate,
    }));
  }, []);

  const handlePublishDnsRecord = useCallback(
    (domain: string, type: 'AAAA' | 'A' | 'IPFS_CID' | 'TXT', target: string, ttl: number) => {
      const newRec: DnsRecord = {
        id: `dns-${Math.random().toString(36).substring(2, 8)}`,
        domain,
        recordType: type,
        target,
        ttl,
        isAuthoritative: true,
        dnssecVerified: true,
        updatedAt: 'Just now',
      };
      setDnsRecords((prev) => [newRec, ...prev]);
    },
    []
  );

  const handlePinContent = useCallback(
    (name: string, description: string, mimeType: string, sizeFormatted: string) => {
      const newCid = `bafybei${Math.random().toString(36).substring(2, 10)}${Math.random().toString(36).substring(2, 10)}`;
      const newItem: IpfsContent = {
        cid: newCid,
        name,
        sizeFormatted,
        sizeBytes: 150000000,
        mimeType,
        pinnedLocally: true,
        replicasAcrossMesh: 3,
        description,
        dateAdded: new Date().toISOString().split('T')[0],
      };
      setIpfsItems((prev) => [newItem, ...prev]);
    },
    []
  );

  const handleSendRelayPacket = useCallback(
    (recipient: string, payload: string) => {
      const newPkt: RelayPacket = {
        packetId: `pkt-${Math.random().toString(36).substring(2, 6)}`,
        sender: 'node-alpha-gw',
        destination: recipient,
        hopPath: ['node-alpha-gw', 'node-bravo-relay', recipient],
        payload,
        rssi: Math.floor(Math.random() * 25) - 80,
        snr: 22.0 + Math.random() * 8,
        timestamp: Date.now(),
        isEncrypted: true,
        channel: '802.11s + LoRa 868MHz',
      };
      setRelayPackets((prev) => [newPkt, ...prev]);
    },
    []
  );

  const handleAddPeerLink = useCallback(
    (source: string, target: string, protocol: string, throughput: number) => {
      const newLink: MeshLink = {
        id: `link-${Date.now()}`,
        source,
        target,
        protocol,
        quality: 0.94,
        throughputMbps: throughput,
        lossRatePercent: 0.1,
        isEncrypted: true,
        channelFreq: 'Dynamic Mesh Channel',
      };
      setLinks((prev) => [...prev, newLink]);
    },
    []
  );

  const handleAnnounceRoutes = useCallback(() => {
    // Add realistic peer announcement transaction
    const newTx = {
      id: `tx-${Date.now().toString().slice(-4)}`,
      timestamp: Date.now(),
      peerNode: 'All Active Neighbors',
      megabytes: 0.8,
      amount: 0.04,
      isEarning: true,
      memo: 'Babel route announcement broadcast & ETX update',
    };
    setTransitAccount((prev) => ({
      ...prev,
      transactions: [newTx, ...prev.transactions],
    }));
  }, []);

  const handleApplyRebalance = useCallback(
    (linkId: string, newCost: number, rationale?: string) => {
      setLinks((prev) =>
        prev.map((link) => {
          if (link.id !== linkId) return link;
          // When Babel inflates metric cost, traffic shifts to alternate path, reducing loss!
          const mitigatedLoss = Math.max(0.15, Number((link.lossRatePercent * 0.3).toFixed(2)));
          const improvedQuality = Math.min(0.97, Number((link.quality + 0.12).toFixed(2)));
          return {
            ...link,
            babelCost: newCost,
            isRebalanced: true,
            rebalanceNotes: rationale || `Metric penalized to ${newCost} to divert transit multihop`,
            lossRatePercent: mitigatedLoss,
            quality: improvedQuality,
          };
        })
      );
    },
    []
  );

  const handleResetAllMetrics = useCallback(() => {
    setLinks((prev) =>
      prev.map((link) => ({
        ...link,
        babelCost: link.baseBabelCost || 96,
        isRebalanced: false,
        rebalanceNotes: undefined,
        // Restore standard initial loss if it was mitigated or spiked
        lossRatePercent: link.id === 'link-6' ? 1.5 : link.id === 'link-5' ? 1.2 : link.id === 'link-8' ? 1.1 : link.lossRatePercent,
      }))
    );
  }, []);

  const handleInjectTestLoss = useCallback((linkId: string, lossPercent: number) => {
    setLinks((prev) =>
      prev.map((link) =>
        link.id === linkId
          ? {
              ...link,
              lossRatePercent: lossPercent,
              quality: Math.max(0.4, Number((link.quality - 0.25).toFixed(2))),
              isRebalanced: false,
            }
          : link
      )
    );
  }, []);

  return (
    <div className="flex flex-col w-screen h-screen bg-[#070B12] text-[#F8FAFC] overflow-hidden select-none font-['Plus_Jakarta_Sans',sans-serif]">
      {/* PC Top Navigation Status Header */}
      <Topbar
        localNode={localNode}
        nodeServiceRunning={nodeServiceRunning}
        transitAccount={transitAccount}
        audioEnabled={audioActive}
        isFullscreen={isFullscreen}
        onToggleNodeService={toggleNodeService}
        onToggleAudio={toggleAudio}
        onToggleFullscreen={toggleFullscreen}
        onOpenDiagnostics={() => setShowDiagnostics(true)}
        onOpenWelcome={() => setShowWelcome(true)}
      />

      {/* Main Workstation Body: Sidebar + Dynamic Workspace Canvas */}
      <div className="flex flex-1 overflow-hidden">
        {/* PC Sidebar Navigation */}
        <Sidebar
          currentTab={currentTab}
          onSelectTab={setCurrentTab}
          nodeCount={nodes.length}
          linkCount={links.length}
          onOpenWelcome={() => setShowWelcome(true)}
        />

        {/* Primary Viewport Area */}
        <main className="flex-1 relative overflow-hidden bg-[#070B12]">
          {currentTab === 'TOPOLOGY_3D' && (
            <Topology3DView
              nodes={nodes}
              links={links}
              selectedNodeId={selectedNodeId}
              onSelectNode={setSelectedNodeId}
              onTriggerTrafficBurst={() => {
                // Minor random increment in forwarded volume
                setTransitAccount((prev) => ({
                  ...prev,
                  totalForwardedMb: prev.totalForwardedMb + 4.2,
                }));
              }}
            />
          )}

          {currentTab === 'HEALTH_MAP' && (
            <MeshHealthMapView
              nodes={nodes}
              links={links}
              selectedNodeId={selectedNodeId}
              onSelectNode={setSelectedNodeId}
            />
          )}

          {currentTab === 'ROUTING_PEERS' && (
            <RoutingPeersView
              nodes={nodes}
              links={links}
              selectedNodeId={selectedNodeId}
              onSelectNode={setSelectedNodeId}
              onAnnounceRoutes={handleAnnounceRoutes}
              onAddPeerLink={handleAddPeerLink}
              onApplyRebalance={handleApplyRebalance}
              onResetAllMetrics={handleResetAllMetrics}
              onInjectTestLoss={handleInjectTestLoss}
            />
          )}

          {currentTab === 'SOVEREIGN_DNS' && (
            <SovereignDnsView
              records={dnsRecords}
              onPublishRecord={handlePublishDnsRecord}
            />
          )}

          {currentTab === 'TRANSIT_BILLING' && (
            <TransitBillingView
              account={transitAccount}
              localNode={localNode}
              onUpdateRate={handleUpdateTransitRate}
            />
          )}

          {currentTab === 'IPFS_STORAGE' && (
            <IpfsStorageView
              items={ipfsItems}
              onPinContent={handlePinContent}
            />
          )}

          {currentTab === 'RELAY_PACKETS' && (
            <RelayPacketsView
              packets={relayPackets}
              nodes={nodes}
              onSendPacket={handleSendRelayPacket}
            />
          )}
        </main>
      </div>

      {/* PC Station Diagnostics Modal */}
      {showDiagnostics && (
        <DiagnosticModal
          localNode={localNode}
          onClose={() => setShowDiagnostics(false)}
        />
      )}

      {/* PC Station Welcome & Quick Intro Modal */}
      {showWelcome && (
        <WelcomeModal
          localNode={localNode}
          onClose={() => setShowWelcome(false)}
          onNavigateTab={(tab) => {
            setCurrentTab(tab);
            setShowWelcome(false);
          }}
        />
      )}
    </div>
  );
}
