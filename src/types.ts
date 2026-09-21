export type NodeRole = 
  | 'GATEWAY_UPLINK'
  | 'CORE_ROUTER'
  | 'COMMUNITY_RELAY'
  | 'SOVEREIGN_DNS'
  | 'IPFS_STORAGE'
  | 'EDGE_CLIENT';

export interface NodeRoleMeta {
  label: string;
  colorHex: string;
  badgeClass: string;
}

export const ROLE_METAS: Record<NodeRole, NodeRoleMeta> = {
  GATEWAY_UPLINK: {
    label: 'Gateway Uplink',
    colorHex: '#A855F7',
    badgeClass: 'text-purple-400 bg-purple-950/60 border-purple-500/40',
  },
  CORE_ROUTER: {
    label: 'Core ASN Router',
    colorHex: '#00F0FF',
    badgeClass: 'text-cyan-400 bg-cyan-950/60 border-cyan-500/40',
  },
  COMMUNITY_RELAY: {
    label: 'Community Relay',
    colorHex: '#10B981',
    badgeClass: 'text-emerald-400 bg-emerald-950/60 border-emerald-500/40',
  },
  SOVEREIGN_DNS: {
    label: 'Sovereign DNS / HNS',
    colorHex: '#38BDF8',
    badgeClass: 'text-sky-400 bg-sky-950/60 border-sky-500/40',
  },
  IPFS_STORAGE: {
    label: 'IPFS Content Node',
    colorHex: '#F59E0B',
    badgeClass: 'text-amber-400 bg-amber-950/60 border-amber-500/40',
  },
  EDGE_CLIENT: {
    label: 'Edge Mesh Client',
    colorHex: '#EC4899',
    badgeClass: 'text-pink-400 bg-pink-950/60 border-pink-500/40',
  },
};

export interface Vector3D {
  x: number;
  y: number;
  z: number;
}

export interface MeshNode {
  id: string;
  name: string;
  asn: string;
  meshIpv6: string;
  role: NodeRole;
  position: Vector3D;
  status: 'ONLINE' | 'OFFLINE' | 'DEGRADED';
  txRateKbps: number;
  rxRateKbps: number;
  batteryPercent: number;
  etx: number;
  latencyMs: number;
  snrDb: number;
  peers: string[];
  pinnedCount: number;
  isLocalHostNode?: boolean;
  hardware: string;
  interface: string;
}

export interface MeshLink {
  id: string;
  source: string;
  target: string;
  protocol: string;
  quality: number; // 0.0 to 1.0
  throughputMbps: number;
  lossRatePercent: number;
  isEncrypted: boolean;
  channelFreq?: string;
  latencyMs?: number;
  babelCost?: number;
  baseBabelCost?: number;
  isRebalanced?: boolean;
  rebalanceNotes?: string;
}

export interface RouteRebalanceSuggestion {
  linkId: string;
  sourceNodeId: string;
  targetNodeId: string;
  currentLossPercent: number;
  thresholdPercent: number;
  currentCost: number;
  suggestedCost: number;
  costDelta: number;
  alternatePath?: string;
  rationale: string;
  projectedLossReduction: string;
  severity: 'WARNING' | 'CRITICAL';
}

export interface DnsRecord {
  id: string;
  domain: string;
  recordType: 'AAAA' | 'A' | 'IPFS_CID' | 'TXT' | 'CNAME';
  target: string;
  ttl: number;
  isAuthoritative: boolean;
  dnssecVerified: boolean;
  updatedAt: string;
}

export interface IpfsContent {
  cid: string;
  name: string;
  sizeFormatted: string;
  sizeBytes: number;
  mimeType: string;
  pinnedLocally: boolean;
  replicasAcrossMesh: number;
  description: string;
  dateAdded: string;
}

export interface TransitTransaction {
  id: string;
  timestamp: number;
  peerNode: string;
  megabytes: number;
  amount: number;
  isEarning: boolean;
  memo: string;
}

export interface TransitAccount {
  walletAddress: string;
  balanceCredits: number;
  forwardingRatePerMb: number;
  totalForwardedMb: number;
  revenueEarned: number;
  transitSpent: number;
  transactions: TransitTransaction[];
}

export interface RelayPacket {
  packetId: string;
  sender: string;
  destination: string;
  hopPath: string[];
  payload: string;
  rssi: number;
  snr: number;
  timestamp: number;
  isEncrypted: boolean;
  channel: string;
}

export type AppTab = 
  | 'TOPOLOGY_3D'
  | 'HEALTH_MAP'
  | 'ROUTING_PEERS'
  | 'SOVEREIGN_DNS'
  | 'TRANSIT_BILLING'
  | 'IPFS_STORAGE'
  | 'RELAY_PACKETS';

export type LayoutMode = 'constellation' | 'geodesic' | 'ring' | 'matrix';
