import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { MeshNode, MeshLink, NodeRole, ROLE_METAS } from '../types';
import {
  Activity,
  Flame,
  Zap,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  Sliders,
  Maximize2,
  Minimize2,
  Layers,
  Radio,
  Eye,
  EyeOff,
  Crosshair,
  TrendingDown,
  Info,
  ShieldCheck,
  RotateCcw,
  Sparkles
} from 'lucide-react';
import { playRadioChirp, playPacketBurstSound } from '../utils/audio';

interface MeshHealthMapViewProps {
  nodes: MeshNode[];
  links: MeshLink[];
  selectedNodeId?: string;
  onSelectNode?: (nodeId: string) => void;
}

type HeatMetric = 'composite' | 'latency' | 'packetLoss' | 'etx';

interface Node2D {
  id: string;
  name: string;
  role: NodeRole;
  asn: string;
  meshIpv6: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  latencyMs: number;
  lossRatePercent: number;
  etx: number;
  snrDb: number;
  status: 'ONLINE' | 'OFFLINE' | 'DEGRADED';
}

interface LinkHealthData {
  id: string;
  source: string;
  target: string;
  protocol: string;
  throughputMbps: number;
  latencyMs: number;
  lossRatePercent: number;
  quality: number;
  channelFreq?: string;
  isDegraded?: boolean;
}

export const MeshHealthMapView: React.FC<MeshHealthMapViewProps> = ({
  nodes,
  links,
  selectedNodeId,
  onSelectNode,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Active Metric & Heatmap Display Settings
  const [heatMetric, setHeatMetric] = useState<HeatMetric>('composite');
  const [heatIntensity, setHeatIntensity] = useState<number>(0.85); // 0.2 to 1.0
  const [heatRadius, setHeatRadius] = useState<number>(85); // 40 to 140px
  const [showHeatmap, setShowHeatmap] = useState<boolean>(true);
  const [showLinkLabels, setShowLinkLabels] = useState<boolean>(true);
  const [showParticles, setShowParticles] = useState<boolean>(true);

  // Selection state
  const [selectedElement, setSelectedElement] = useState<{
    type: 'node' | 'link';
    id: string;
  } | null>(selectedNodeId ? { type: 'node', id: selectedNodeId } : null);

  // Simulation state for link degradation / congestion injection
  const [simulatedLinks, setSimulatedLinks] = useState<Record<string, { latencyMs: number; lossRatePercent: number }>>({});
  const [simulatedNodes, setSimulatedNodes] = useState<Record<string, { latencyMs: number; lossRatePercent: number }>>({});

  // Canvas Pan & Zoom
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [zoom, setZoom] = useState<number>(1.0);
  const isDraggingCanvas = useRef(false);
  const dragStart = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const draggedNodeId = useRef<string | null>(null);

  // Node Positions (2D layout for health map)
  const nodePositions = useRef<Map<string, { x: number; y: number }>>(new Map());

  // Initialize node layout once
  useEffect(() => {
    // Map existing 3D coordinates or layout nicely in 2D circular/mesh plane
    const posMap = nodePositions.current;
    const count = nodes.length;
    const centerX = 460;
    const centerY = 340;
    const radius = 220;

    nodes.forEach((node, index) => {
      if (!posMap.has(node.id)) {
        // Project nicely around center with slight layout jitter for natural mesh feel
        const angle = (index / count) * Math.PI * 2 - Math.PI / 2;
        // Nodes with role GATEWAY_UPLINK near top-left, CORE in center, EDGE on outer rim
        let x = centerX + Math.cos(angle) * radius;
        let y = centerY + Math.sin(angle) * (radius * 0.85);

        if (node.role === 'GATEWAY_UPLINK') {
          x = centerX - 180;
          y = centerY - 140;
        } else if (node.role === 'CORE_ROUTER') {
          x = centerX + 40;
          y = centerY - 20;
        } else if (node.role === 'COMMUNITY_RELAY') {
          x = centerX - 80;
          y = centerY + 130;
        } else if (node.role === 'SOVEREIGN_DNS') {
          x = centerX + 180;
          y = centerY - 120;
        } else if (node.role === 'IPFS_STORAGE') {
          x = centerX + 140;
          y = centerY + 150;
        } else if (node.role === 'EDGE_CLIENT') {
          x = centerX + 260;
          y = centerY + 30;
        }

        posMap.set(node.id, { x, y });
      }
    });
  }, [nodes]);

  // Merge live & simulated link data
  const currentLinkHealthList = useMemo<LinkHealthData[]>(() => {
    return links.map((link) => {
      const override = simulatedLinks[link.id];
      const latencyMs = override?.latencyMs ?? link.latencyMs ?? 15.0;
      const lossRatePercent = override?.lossRatePercent ?? link.lossRatePercent ?? 0.2;
      return {
        ...link,
        latencyMs,
        lossRatePercent,
        isDegraded: latencyMs > 35 || lossRatePercent > 1.5,
      };
    });
  }, [links, simulatedLinks]);

  // Overall mesh health stats
  const healthStats = useMemo(() => {
    let totalLatency = 0;
    let totalLoss = 0;
    let degradedCount = 0;

    currentLinkHealthList.forEach((link) => {
      totalLatency += link.latencyMs;
      totalLoss += link.lossRatePercent;
      if (link.isDegraded) degradedCount++;
    });

    const avgLatency = currentLinkHealthList.length > 0 ? (totalLatency / currentLinkHealthList.length).toFixed(1) : '0';
    const avgLoss = currentLinkHealthList.length > 0 ? (totalLoss / currentLinkHealthList.length).toFixed(2) : '0';

    // Calculate score: 100 - (avgLoss * 20) - (avgLatency * 0.4)
    const rawScore = 100 - parseFloat(avgLoss) * 18 - Math.max(0, parseFloat(avgLatency) - 10) * 0.5;
    const meshScore = Math.max(10, Math.min(99.9, rawScore)).toFixed(1);

    return {
      avgLatency,
      avgLoss,
      degradedCount,
      meshScore,
      totalLinks: currentLinkHealthList.length,
    };
  }, [currentLinkHealthList]);

  // Color helper functions
  const getLatencyColor = (latencyMs: number) => {
    if (latencyMs < 15) return { hex: '#10B981', r: 16, g: 185, b: 129, label: 'Optimal' };
    if (latencyMs < 30) return { hex: '#06B6D4', r: 6, g: 182, b: 212, label: 'Nominal' };
    if (latencyMs < 50) return { hex: '#F59E0B', r: 245, g: 158, b: 11, label: 'Elevated' };
    return { hex: '#F43F5E', r: 244, g: 63, b: 94, label: 'Critical' };
  };

  const getLossColor = (lossPercent: number) => {
    if (lossPercent < 0.3) return { hex: '#10B981', r: 16, g: 185, b: 129, label: 'Negligible' };
    if (lossPercent < 1.0) return { hex: '#06B6D4', r: 6, g: 182, b: 212, label: 'Moderate' };
    if (lossPercent < 2.5) return { hex: '#F59E0B', r: 245, g: 158, b: 11, label: 'High' };
    return { hex: '#F43F5E', r: 244, g: 63, b: 94, label: 'Severe' };
  };

  const getCompositeColor = (latencyMs: number, lossPercent: number) => {
    // Severity from 0.0 (perfect) to 1.0 (disaster)
    const severity = Math.min(1.0, (latencyMs / 70) * 0.5 + (lossPercent / 3.0) * 0.5);
    if (severity < 0.25) return { hex: '#10B981', r: 16, g: 185, b: 129, label: 'Good' };
    if (severity < 0.5) return { hex: '#06B6D4', r: 6, g: 182, b: 212, label: 'Fair' };
    if (severity < 0.75) return { hex: '#F59E0B', r: 245, g: 158, b: 11, label: 'Warning' };
    return { hex: '#F43F5E', r: 244, g: 63, b: 94, label: 'Degraded' };
  };

  const getMetricColor = useCallback((latencyMs: number, lossPercent: number) => {
    if (heatMetric === 'latency') return getLatencyColor(latencyMs);
    if (heatMetric === 'packetLoss') return getLossColor(lossPercent);
    return getCompositeColor(latencyMs, lossPercent);
  }, [heatMetric]);

  // Main Canvas Render Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let animationFrameId: number;
    let tick = 0;

    const render = () => {
      tick++;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const dpr = window.devicePixelRatio || 1;
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;

      if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
        canvas.width = width * dpr;
        canvas.height = height * dpr;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      // Deep dark background
      ctx.fillStyle = '#070B12';
      ctx.fillRect(0, 0, width, height);

      // Apply Pan & Zoom Transform
      ctx.save();
      ctx.translate(pan.x + width / 2, pan.y + height / 2);
      ctx.scale(zoom, zoom);
      ctx.translate(-width / 2, -height / 2);

      // 1. Draw subtle background radar coordinate grid
      ctx.strokeStyle = 'rgba(30, 41, 59, 0.45)';
      ctx.lineWidth = 1;
      const gridSize = 60;
      const startX = -width;
      const endX = width * 2;
      const startY = -height;
      const endY = height * 2;

      ctx.beginPath();
      for (let x = startX; x <= endX; x += gridSize) {
        ctx.moveTo(x, startY);
        ctx.lineTo(x, endY);
      }
      for (let y = startY; y <= endY; y += gridSize) {
        ctx.moveTo(startX, y);
        ctx.lineTo(endX, y);
      }
      ctx.stroke();

      // Concentric Radar Rings around center
      ctx.strokeStyle = 'rgba(14, 165, 233, 0.08)';
      const centerGridX = width / 2;
      const centerGridY = height / 2;
      [120, 240, 360, 480].forEach((r) => {
        ctx.beginPath();
        ctx.arc(centerGridX, centerGridY, r, 0, Math.PI * 2);
        ctx.stroke();
      });

      // 2. RENDER THE COLOR-CODED HEATMAP FIELD (Additive Gaussian Radiance)
      if (showHeatmap) {
        ctx.save();
        ctx.globalCompositeOperation = 'screen';

        // Gather all heat sources: Link midpoints + Node coordinates
        const heatPoints: { x: number; y: number; r: number; g: number; b: number; intensity: number; radius: number }[] = [];

        // Add heat from links
        currentLinkHealthList.forEach((link) => {
          const sPos = nodePositions.current.get(link.source);
          const tPos = nodePositions.current.get(link.target);
          if (!sPos || !tPos) return;

          const colorInfo = getMetricColor(link.latencyMs, link.lossRatePercent);
          
          // Intensity scaled by metric value
          let normalizedSeverity = 0.25;
          if (heatMetric === 'latency') {
            normalizedSeverity = Math.min(1.0, Math.max(0.15, link.latencyMs / 60));
          } else if (heatMetric === 'packetLoss') {
            normalizedSeverity = Math.min(1.0, Math.max(0.15, link.lossRatePercent / 3.0));
          } else {
            normalizedSeverity = Math.min(1.0, (link.latencyMs / 60) * 0.5 + (link.lossRatePercent / 3.0) * 0.5);
          }

          // Sample points along link: 25%, 50%, 75%
          [0.3, 0.5, 0.7].forEach((ratio) => {
            const hx = sPos.x + (tPos.x - sPos.x) * ratio;
            const hy = sPos.y + (tPos.y - sPos.y) * ratio;
            heatPoints.push({
              x: hx,
              y: hy,
              r: colorInfo.r,
              g: colorInfo.g,
              b: colorInfo.b,
              intensity: normalizedSeverity * heatIntensity * 0.8,
              radius: heatRadius * (0.8 + normalizedSeverity * 0.5),
            });
          });
        });

        // Add heat from nodes
        nodes.forEach((node) => {
          const pos = nodePositions.current.get(node.id);
          if (!pos) return;

          const nodeOverride = simulatedNodes[node.id];
          const nodeLat = nodeOverride?.latencyMs ?? node.latencyMs;
          const nodeLoss = nodeOverride?.lossRatePercent ?? (node.etx > 1.2 ? 1.4 : 0.2);
          const colorInfo = getMetricColor(nodeLat, nodeLoss);

          let nodeSev = Math.min(1.0, Math.max(0.2, (nodeLat / 50) * 0.6 + (nodeLoss / 2.5) * 0.4));
          heatPoints.push({
            x: pos.x,
            y: pos.y,
            r: colorInfo.r,
            g: colorInfo.g,
            b: colorInfo.b,
            intensity: nodeSev * heatIntensity,
            radius: heatRadius * 1.1,
          });
        });

        // Draw radial heat blobs
        heatPoints.forEach((pt) => {
          const rad = Math.max(10, pt.radius);
          const grad = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, rad);
          const alphaCenter = Math.min(0.85, pt.intensity);
          grad.addColorStop(0, `rgba(${pt.r}, ${pt.g}, ${pt.b}, ${alphaCenter})`);
          grad.addColorStop(0.35, `rgba(${pt.r}, ${pt.g}, ${pt.b}, ${alphaCenter * 0.55})`);
          grad.addColorStop(0.7, `rgba(${pt.r}, ${pt.g}, ${pt.b}, ${alphaCenter * 0.2})`);
          grad.addColorStop(1, `rgba(${pt.r}, ${pt.g}, ${pt.b}, 0)`);

          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, rad, 0, Math.PI * 2);
          ctx.fill();
        });

        ctx.restore();
      }

      // 3. DRAW LINK CONDUITS & GLOW LINES
      currentLinkHealthList.forEach((link) => {
        const sPos = nodePositions.current.get(link.source);
        const tPos = nodePositions.current.get(link.target);
        if (!sPos || !tPos) return;

        const isSelected = selectedElement?.type === 'link' && selectedElement.id === link.id;
        const colorInfo = getMetricColor(link.latencyMs, link.lossRatePercent);

        // Background conduit line
        ctx.beginPath();
        ctx.moveTo(sPos.x, sPos.y);
        ctx.lineTo(tPos.x, tPos.y);
        ctx.strokeStyle = `rgba(${colorInfo.r}, ${colorInfo.g}, ${colorInfo.b}, 0.25)`;
        ctx.lineWidth = isSelected ? 6 : 4;
        ctx.stroke();

        // Core bright line
        ctx.beginPath();
        ctx.moveTo(sPos.x, sPos.y);
        ctx.lineTo(tPos.x, tPos.y);
        ctx.strokeStyle = isSelected ? '#FFFFFF' : colorInfo.hex;
        ctx.lineWidth = isSelected ? 3 : 2;
        ctx.stroke();

        // High loss or high latency dashed alert pulses
        if (link.isDegraded) {
          ctx.save();
          ctx.beginPath();
          ctx.setLineDash([8, 8]);
          ctx.lineDashOffset = -tick * 1.5;
          ctx.moveTo(sPos.x, sPos.y);
          ctx.lineTo(tPos.x, tPos.y);
          ctx.strokeStyle = '#F43F5E';
          ctx.lineWidth = 3;
          ctx.stroke();
          ctx.restore();
        }

        // Animated Traffic Packet particles flowing along the link
        if (showParticles) {
          const particleCount = 2;
          for (let p = 0; p < particleCount; p++) {
            // Speed inversely proportional to latency (high latency = slower sluggish flow)
            const speedFactor = Math.max(0.0015, 0.008 - (link.latencyMs / 80) * 0.005);
            const progress = (tick * speedFactor + p / particleCount) % 1.0;
            const px = sPos.x + (tPos.x - sPos.x) * progress;
            const py = sPos.y + (tPos.y - sPos.y) * progress;

            ctx.beginPath();
            ctx.arc(px, py, isSelected ? 4.5 : 3.2, 0, Math.PI * 2);
            ctx.fillStyle = link.isDegraded ? '#F43F5E' : '#FFFFFF';
            ctx.shadowColor = colorInfo.hex;
            ctx.shadowBlur = 8;
            ctx.fill();
            ctx.shadowBlur = 0;
          }
        }

        // Link Data Tag (Latency & Loss badge on edge midpoint)
        if (showLinkLabels || isSelected) {
          const midX = (sPos.x + tPos.x) / 2;
          const midY = (sPos.y + tPos.y) / 2;

          ctx.font = 'bold 10px monospace';
          const label = `${link.latencyMs.toFixed(0)}ms · ${link.lossRatePercent.toFixed(1)}%`;
          const textMetrics = ctx.measureText(label);
          const boxWidth = textMetrics.width + 12;
          const boxHeight = 18;

          // Badge pill
          ctx.fillStyle = 'rgba(7, 11, 18, 0.88)';
          ctx.strokeStyle = isSelected ? '#FFFFFF' : `rgba(${colorInfo.r}, ${colorInfo.g}, ${colorInfo.b}, 0.8)`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.roundRect(midX - boxWidth / 2, midY - boxHeight / 2, boxWidth, boxHeight, 4);
          ctx.fill();
          ctx.stroke();

          // Badge text
          ctx.fillStyle = colorInfo.hex;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(label, midX, midY + 0.5);
        }
      });

      // 4. DRAW MESH NODES
      nodes.forEach((node) => {
        const pos = nodePositions.current.get(node.id);
        if (!pos) return;

        const isSelected = selectedElement?.type === 'node' && selectedElement.id === node.id;
        const meta = ROLE_METAS[node.role];
        const nodeOverride = simulatedNodes[node.id];
        const nodeLat = nodeOverride?.latencyMs ?? node.latencyMs;
        const nodeLoss = nodeOverride?.lossRatePercent ?? 0.2;
        const healthColor = getMetricColor(nodeLat, nodeLoss);

        // Pulse wave around node
        const pulse = Math.sin(tick * 0.05 + node.name.length) * 4;
        const outerRadius = 26 + pulse;

        // Outer glow halo
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, outerRadius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${healthColor.r}, ${healthColor.g}, ${healthColor.b}, ${isSelected ? 0.6 : 0.25})`;
        ctx.lineWidth = isSelected ? 2 : 1.5;
        ctx.stroke();

        // Node base circle
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, 18, 0, Math.PI * 2);
        ctx.fillStyle = isSelected ? '#0F172A' : '#070B12';
        ctx.fill();
        ctx.lineWidth = isSelected ? 2.5 : 2;
        ctx.strokeStyle = isSelected ? '#38BDF8' : healthColor.hex;
        ctx.stroke();

        // Role accent center dot
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, 7, 0, Math.PI * 2);
        ctx.fillStyle = meta.colorHex;
        ctx.fill();

        // Node Identification & Health Label
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';

        // Name
        ctx.font = 'bold 11px sans-serif';
        ctx.fillStyle = isSelected ? '#38BDF8' : '#F8FAFC';
        ctx.fillText(node.name, pos.x, pos.y + 24);

        // IPv6 & Health metrics
        ctx.font = '10px monospace';
        ctx.fillStyle = healthColor.hex;
        ctx.fillText(`${nodeLat}ms · ETX ${node.etx.toFixed(2)}`, pos.x, pos.y + 39);
      });

      ctx.restore(); // Restore pan/zoom

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [
    nodes,
    currentLinkHealthList,
    selectedElement,
    heatMetric,
    heatIntensity,
    heatRadius,
    showHeatmap,
    showLinkLabels,
    showParticles,
    pan,
    zoom,
    getMetricColor,
    simulatedNodes
  ]);

  // Mouse / Pan / Drag interactions
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const clientX = e.clientX - rect.left;
    const clientY = e.clientY - rect.top;

    // Convert screen coordinates to world coordinates
    const worldX = (clientX - (pan.x + rect.width / 2)) / zoom + rect.width / 2;
    const worldY = (clientY - (pan.y + rect.height / 2)) / zoom + rect.height / 2;

    // Check if clicked a node
    for (const node of nodes) {
      const pos = nodePositions.current.get(node.id);
      if (pos) {
        const dist = Math.hypot(pos.x - worldX, pos.y - worldY);
        if (dist <= 26) {
          draggedNodeId.current = node.id;
          setSelectedElement({ type: 'node', id: node.id });
          onSelectNode?.(node.id);
          playRadioChirp(840, 0.04);
          return;
        }
      }
    }

    // Check if clicked near a link
    for (const link of currentLinkHealthList) {
      const sPos = nodePositions.current.get(link.source);
      const tPos = nodePositions.current.get(link.target);
      if (sPos && tPos) {
        const distToSegment = distanceToLineSegment(worldX, worldY, sPos.x, sPos.y, tPos.x, tPos.y);
        if (distToSegment <= 10) {
          setSelectedElement({ type: 'link', id: link.id });
          playRadioChirp(720, 0.04);
          return;
        }
      }
    }

    // Otherwise pan the canvas
    isDraggingCanvas.current = true;
    dragStart.current = { x: e.clientX - pan.x, y: e.clientY - pan.y };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (draggedNodeId.current) {
      const rect = canvas.getBoundingClientRect();
      const clientX = e.clientX - rect.left;
      const clientY = e.clientY - rect.top;
      const worldX = (clientX - (pan.x + rect.width / 2)) / zoom + rect.width / 2;
      const worldY = (clientY - (pan.y + rect.height / 2)) / zoom + rect.height / 2;

      nodePositions.current.set(draggedNodeId.current, { x: worldX, y: worldY });
      return;
    }

    if (isDraggingCanvas.current) {
      setPan({
        x: e.clientX - dragStart.current.x,
        y: e.clientY - dragStart.current.y,
      });
    }
  };

  const handleMouseUp = () => {
    draggedNodeId.current = null;
    isDraggingCanvas.current = false;
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const zoomFactor = e.deltaY < 0 ? 1.1 : 0.9;
    setZoom((prev) => Math.min(2.5, Math.max(0.4, prev * zoomFactor)));
  };

  // Helper: Point to line segment distance
  const distanceToLineSegment = (
    px: number,
    py: number,
    x1: number,
    y1: number,
    x2: number,
    y2: number
  ) => {
    const l2 = (x2 - x1) ** 2 + (y2 - y1) ** 2;
    if (l2 === 0) return Math.hypot(px - x1, py - y1);
    let t = ((px - x1) * (x2 - x1) + (py - y1) * (y2 - y1)) / l2;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - (x1 + t * (x2 - x1)), py - (y1 + t * (y2 - y1)));
  };

  // Selected object details
  const selectedNode = useMemo(() => {
    if (selectedElement?.type === 'node') {
      return nodes.find((n) => n.id === selectedElement.id) || null;
    }
    return null;
  }, [selectedElement, nodes]);

  const selectedLink = useMemo(() => {
    if (selectedElement?.type === 'link') {
      return currentLinkHealthList.find((l) => l.id === selectedElement.id) || null;
    }
    return null;
  }, [selectedElement, currentLinkHealthList]);

  // Simulation handlers
  const handleInjectCongestion = () => {
    const targetLinkId = selectedLink?.id || currentLinkHealthList[0].id;
    setSimulatedLinks((prev) => ({
      ...prev,
      [targetLinkId]: {
        latencyMs: 78.5,
        lossRatePercent: 4.8,
      },
    }));
    playRadioChirp(420, 0.12, 'sawtooth');
  };

  const handleInduceRfInterference = () => {
    // Inject interference on wireless / LoRa links
    const wirelessLinks = currentLinkHealthList.filter(
      (l) => l.protocol.includes('802.11s') || l.protocol.includes('LoRa')
    );
    const updates: Record<string, { latencyMs: number; lossRatePercent: number }> = {};
    wirelessLinks.forEach((l) => {
      updates[l.id] = {
        latencyMs: l.latencyMs * 2.8,
        lossRatePercent: l.lossRatePercent + 3.2,
      };
    });
    setSimulatedLinks((prev) => ({ ...prev, ...updates }));
    playRadioChirp(380, 0.15, 'sawtooth');
  };

  const handleBabelReroute = () => {
    // Dynamic rerouting: cool down heat zones by routing around degraded links
    setSimulatedLinks({});
    setSimulatedNodes({});
    playPacketBurstSound();
  };

  const handleResetBaselines = () => {
    setSimulatedLinks({});
    setSimulatedNodes({});
    playRadioChirp(660, 0.06);
  };

  const handleCenterView = () => {
    setPan({ x: 0, y: 0 });
    setZoom(1.0);
    playRadioChirp(800, 0.03);
  };

  return (
    <div className="flex h-full w-full bg-[#070B12] overflow-hidden select-none font-['Plus_Jakarta_Sans',sans-serif]">
      {/* Primary Map Viewport Area */}
      <div className="flex-1 flex flex-col relative overflow-hidden">
        {/* Top Control & Metric Selector Bar */}
        <div className="px-5 py-3 bg-[#090E17]/90 backdrop-blur border-b border-slate-800 flex items-center justify-between gap-4 z-10">
          {/* Health Score & Quick Indicators */}
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400">
                <Flame className="w-4 h-4 animate-pulse" />
              </div>
              <div>
                <div className="text-[10px] font-mono uppercase font-bold text-slate-400 tracking-wider">
                  MESH HEALTH SCORE
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-white font-mono font-bold text-base">
                    {healthStats.meshScore}%
                  </span>
                  <span
                    className={`text-[10px] font-mono px-1.5 py-0.5 rounded font-bold ${
                      parseFloat(healthStats.meshScore) > 90
                        ? 'bg-emerald-950 text-emerald-400 border border-emerald-500/30'
                        : 'bg-rose-950 text-rose-400 border border-rose-500/30'
                    }`}
                  >
                    {parseFloat(healthStats.meshScore) > 90 ? 'OPTIMAL' : 'DEGRADED'}
                  </span>
                </div>
              </div>
            </div>

            {/* Micro Stats */}
            <div className="hidden lg:flex items-center gap-5 pl-4 border-l border-slate-800 text-xs font-mono">
              <div>
                <div className="text-[10px] text-slate-500 font-bold uppercase">Avg Latency (RTT)</div>
                <div className="text-cyan-400 font-bold mt-0.5">{healthStats.avgLatency} ms</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-500 font-bold uppercase">Packet Loss</div>
                <div className="text-emerald-400 font-bold mt-0.5">{healthStats.avgLoss}%</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-500 font-bold uppercase">Degraded Links</div>
                <div
                  className={`font-bold mt-0.5 ${
                    healthStats.degradedCount > 0 ? 'text-rose-400' : 'text-slate-400'
                  }`}
                >
                  {healthStats.degradedCount} of {healthStats.totalLinks}
                </div>
              </div>
            </div>
          </div>

          {/* Metric Selector Tabs */}
          <div className="flex items-center gap-2 bg-[#0F172A] p-1 rounded-xl border border-slate-800">
            <span className="text-[10px] font-mono text-slate-400 font-bold px-2 uppercase">
              HEAT LAYER:
            </span>
            <button
              onClick={() => {
                setHeatMetric('composite');
                playRadioChirp(680, 0.03);
              }}
              className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold transition flex items-center gap-1.5 ${
                heatMetric === 'composite'
                  ? 'bg-gradient-to-r from-cyan-500 to-rose-500 text-white shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Activity className="w-3.5 h-3.5" />
              <span>Composite</span>
            </button>
            <button
              onClick={() => {
                setHeatMetric('latency');
                playRadioChirp(720, 0.03);
              }}
              className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold transition flex items-center gap-1.5 ${
                heatMetric === 'latency'
                  ? 'bg-amber-500 text-[#070B12] shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Zap className="w-3.5 h-3.5" />
              <span>Latency (RTT)</span>
            </button>
            <button
              onClick={() => {
                setHeatMetric('packetLoss');
                playRadioChirp(760, 0.03);
              }}
              className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold transition flex items-center gap-1.5 ${
                heatMetric === 'packetLoss'
                  ? 'bg-rose-500 text-white shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <TrendingDown className="w-3.5 h-3.5" />
              <span>Packet Loss %</span>
            </button>
          </div>

          {/* View Toggles & Actions */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowHeatmap(!showHeatmap)}
              className={`p-2 rounded-lg border text-xs font-mono transition flex items-center gap-1.5 ${
                showHeatmap
                  ? 'bg-cyan-950/60 border-cyan-500/40 text-cyan-400'
                  : 'bg-slate-800/40 border-slate-700 text-slate-400'
              }`}
              title="Toggle Heatmap Glow Layer"
            >
              {showHeatmap ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
              <span className="hidden sm:inline">Heatmap</span>
            </button>

            <button
              onClick={() => setShowParticles(!showParticles)}
              className={`p-2 rounded-lg border text-xs font-mono transition flex items-center gap-1.5 ${
                showParticles
                  ? 'bg-cyan-950/60 border-cyan-500/40 text-cyan-400'
                  : 'bg-slate-800/40 border-slate-700 text-slate-400'
              }`}
              title="Toggle Flow Particles"
            >
              <Sparkles className="w-4 h-4" />
              <span className="hidden sm:inline">Pulses</span>
            </button>

            <button
              onClick={handleCenterView}
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition"
              title="Center View"
            >
              <Crosshair className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Heat Intensity & Radius Floating Adjuster */}
        <div className="absolute top-16 left-5 z-10 flex flex-col gap-2 p-3 rounded-xl bg-[#090E17]/85 backdrop-blur border border-slate-800 text-xs font-mono">
          <div className="flex items-center justify-between gap-4 text-slate-400 text-[10px] uppercase font-bold">
            <span>Heat Radiance</span>
            <span className="text-cyan-400">{Math.round(heatIntensity * 100)}%</span>
          </div>
          <input
            type="range"
            min="0.2"
            max="1.0"
            step="0.05"
            value={heatIntensity}
            onChange={(e) => setHeatIntensity(parseFloat(e.target.value))}
            className="w-36 accent-cyan-400 cursor-pointer"
          />

          <div className="flex items-center justify-between gap-4 text-slate-400 text-[10px] uppercase font-bold mt-1">
            <span>Diffusion Radius</span>
            <span className="text-cyan-400">{heatRadius}px</span>
          </div>
          <input
            type="range"
            min="45"
            max="140"
            step="5"
            value={heatRadius}
            onChange={(e) => setHeatRadius(parseInt(e.target.value))}
            className="w-36 accent-cyan-400 cursor-pointer"
          />
        </div>

        {/* Color Spectrum Legend Floating Panel */}
        <div className="absolute bottom-5 left-5 z-10 p-3 rounded-xl bg-[#090E17]/90 backdrop-blur border border-slate-800 text-xs font-mono flex flex-col gap-2">
          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
            <span>THERMAL SPECTRUM</span>
            <span className="text-slate-500">
              {heatMetric === 'latency' ? 'RTT (ms)' : heatMetric === 'packetLoss' ? 'Loss (%)' : 'Severity'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <div className="w-48 h-3 rounded-full bg-gradient-to-r from-emerald-500 via-cyan-400 via-amber-400 to-rose-500 shadow-inner" />
          </div>

          <div className="flex justify-between text-[10px] text-slate-400">
            {heatMetric === 'latency' ? (
              <>
                <span className="text-emerald-400">&lt; 15 ms</span>
                <span className="text-cyan-400">25 ms</span>
                <span className="text-amber-400">45 ms</span>
                <span className="text-rose-400">&gt; 65 ms</span>
              </>
            ) : heatMetric === 'packetLoss' ? (
              <>
                <span className="text-emerald-400">0.0%</span>
                <span className="text-cyan-400">0.5%</span>
                <span className="text-amber-400">1.8%</span>
                <span className="text-rose-400">&gt; 3.0%</span>
              </>
            ) : (
              <>
                <span className="text-emerald-400">Nominal</span>
                <span className="text-cyan-400">Moderate</span>
                <span className="text-amber-400">Warning</span>
                <span className="text-rose-400">Critical</span>
              </>
            )}
          </div>
        </div>

        {/* Interactive Canvas */}
        <canvas
          ref={canvasRef}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onWheel={handleWheel}
          className="w-full h-full cursor-grab active:cursor-grabbing block"
        />

        {/* Floating Quick Hint */}
        <div className="absolute bottom-5 right-[390px] hidden xl:block text-[11px] font-mono text-slate-500 bg-[#090E17]/80 px-3 py-1.5 rounded-lg border border-slate-800/80 pointer-events-none">
          Click node or link to inspect · Drag to reposition · Mouse wheel to zoom
        </div>
      </div>

      {/* Right Drawer: Health Telemetry & Diagnostic Inspector */}
      <div className="w-96 bg-[#090E17] border-l border-slate-800 flex flex-col justify-between shrink-0 select-none overflow-y-auto">
        <div className="p-5 flex flex-col gap-5">
          {/* Header */}
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div className="flex items-center gap-2.5">
              <Activity className="w-5 h-5 text-rose-400" />
              <div>
                <h3 className="text-white font-bold text-sm">Health Inspector</h3>
                <p className="text-slate-400 text-[11px] font-mono">Real-time telemetry analysis</p>
              </div>
            </div>
            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-cyan-950 text-cyan-400 border border-cyan-500/30">
              BABEL ETX
            </span>
          </div>

          {/* Selected Item Details */}
          {selectedLink ? (
            <div className="flex flex-col gap-4">
              <div className="p-4 rounded-xl bg-[#0F172A] border border-cyan-500/30 flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white uppercase font-mono">
                    Mesh Link Telemetry
                  </span>
                  <span
                    className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded ${
                      selectedLink.isDegraded
                        ? 'bg-rose-950 text-rose-400 border border-rose-500/40'
                        : 'bg-emerald-950 text-emerald-400 border border-emerald-500/40'
                    }`}
                  >
                    {selectedLink.isDegraded ? 'DEGRADED CONGESTION' : 'HEALTHY NOMINAL'}
                  </span>
                </div>

                <div className="text-xs font-mono text-slate-300">
                  <div className="flex justify-between py-1 border-b border-slate-800">
                    <span className="text-slate-400">Endpoint A:</span>
                    <span className="text-cyan-400 font-bold">{selectedLink.source}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-800">
                    <span className="text-slate-400">Endpoint B:</span>
                    <span className="text-cyan-400 font-bold">{selectedLink.target}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-800">
                    <span className="text-slate-400">Protocol:</span>
                    <span className="text-white">{selectedLink.protocol}</span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span className="text-slate-400">Channel / Carrier:</span>
                    <span className="text-slate-300">{selectedLink.channelFreq || 'Direct SFP+'}</span>
                  </div>
                </div>
              </div>

              {/* Real-time Health Metrics Card */}
              <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                <div className="p-3 rounded-xl bg-[#0F172A] border border-slate-800">
                  <div className="text-[10px] text-slate-400 uppercase font-bold">Link Latency RTT</div>
                  <div
                    className={`text-lg font-bold mt-1 ${
                      selectedLink.latencyMs > 35 ? 'text-rose-400' : 'text-emerald-400'
                    }`}
                  >
                    {selectedLink.latencyMs.toFixed(1)} ms
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5">ICMPv6 Echo</div>
                </div>

                <div className="p-3 rounded-xl bg-[#0F172A] border border-slate-800">
                  <div className="text-[10px] text-slate-400 uppercase font-bold">Packet Loss Rate</div>
                  <div
                    className={`text-lg font-bold mt-1 ${
                      selectedLink.lossRatePercent > 1.0 ? 'text-rose-400' : 'text-emerald-400'
                    }`}
                  >
                    {selectedLink.lossRatePercent.toFixed(2)}%
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5">Last 1000 frames</div>
                </div>

                <div className="p-3 rounded-xl bg-[#0F172A] border border-slate-800">
                  <div className="text-[10px] text-slate-400 uppercase font-bold">Throughput</div>
                  <div className="text-lg font-bold text-cyan-400 mt-1">
                    {selectedLink.throughputMbps} Mbps
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5">Wire Capacity</div>
                </div>

                <div className="p-3 rounded-xl bg-[#0F172A] border border-slate-800">
                  <div className="text-[10px] text-slate-400 uppercase font-bold">Link Quality</div>
                  <div className="text-lg font-bold text-white mt-1">
                    {Math.round(selectedLink.quality * 100)}%
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5">Babel 2-way metric</div>
                </div>
              </div>

              {/* Diagnosis Advice */}
              <div className="p-3 rounded-xl bg-cyan-950/20 border border-cyan-500/30 text-xs font-mono text-slate-300 flex flex-col gap-1.5">
                <div className="flex items-center gap-1.5 text-cyan-400 font-bold text-[11px] uppercase">
                  <Info className="w-3.5 h-3.5" />
                  <span>Automated Routing Diagnosis</span>
                </div>
                <p className="text-[11px] leading-relaxed text-slate-400">
                  {selectedLink.latencyMs < 20
                    ? 'Path jitter is low. Route is selected as the primary Babel metric route.'
                    : 'Elevated latency detected. Autonomous Babel sub-routing is actively balancing packets across alternate hops.'}
                </p>
              </div>
            </div>
          ) : selectedNode ? (
            <div className="flex flex-col gap-4">
              <div className="p-4 rounded-xl bg-[#0F172A] border border-slate-800 flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white uppercase font-mono">
                    {selectedNode.name}
                  </span>
                  <span
                    className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${
                      ROLE_METAS[selectedNode.role].badgeClass
                    }`}
                  >
                    {ROLE_METAS[selectedNode.role].label}
                  </span>
                </div>

                <div className="text-xs font-mono text-slate-300">
                  <div className="flex justify-between py-1 border-b border-slate-800">
                    <span className="text-slate-400">Mesh IPv6:</span>
                    <span className="text-cyan-400">{selectedNode.meshIpv6}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-800">
                    <span className="text-slate-400">ASN:</span>
                    <span className="text-white">{selectedNode.asn}</span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span className="text-slate-400">Interface:</span>
                    <span className="text-slate-300">{selectedNode.interface}</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                <div className="p-3 rounded-xl bg-[#0F172A] border border-slate-800">
                  <div className="text-[10px] text-slate-400 uppercase font-bold">Node Latency</div>
                  <div className="text-lg font-bold text-cyan-400 mt-1">
                    {selectedNode.latencyMs} ms
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5">Gateway roundtrip</div>
                </div>

                <div className="p-3 rounded-xl bg-[#0F172A] border border-slate-800">
                  <div className="text-[10px] text-slate-400 uppercase font-bold">Babel ETX</div>
                  <div className="text-lg font-bold text-emerald-400 mt-1">
                    {selectedNode.etx.toFixed(2)}
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5">Expected Tx Count</div>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-6 rounded-xl bg-[#0F172A]/50 border border-slate-800 text-center flex flex-col items-center gap-2">
              <Crosshair className="w-8 h-8 text-slate-600" />
              <p className="text-xs font-mono text-slate-400">
                Select any node or link conduit to inspect granular health statistics.
              </p>
            </div>
          )}

          {/* Fault Simulation & Stress Testing */}
          <div className="pt-4 border-t border-slate-800 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold font-mono text-white uppercase tracking-wider flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-rose-400" />
                <span>Chaos / Fault Simulation</span>
              </span>
              <span className="text-[10px] font-mono text-slate-500">Live Test</span>
            </div>

            <div className="flex flex-col gap-2">
              <button
                onClick={handleInjectCongestion}
                className="w-full py-2 px-3 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-400 font-mono text-xs font-bold transition flex items-center justify-between"
              >
                <span>Inject High Latency & Loss</span>
                <AlertTriangle className="w-3.5 h-3.5" />
              </button>

              <button
                onClick={handleInduceRfInterference}
                className="w-full py-2 px-3 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-400 font-mono text-xs font-bold transition flex items-center justify-between"
              >
                <span>Induce Wireless RF Noise</span>
                <Radio className="w-3.5 h-3.5" />
              </button>

              <button
                onClick={handleBabelReroute}
                className="w-full py-2 px-3 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-400 font-mono text-xs font-bold transition flex items-center justify-between"
              >
                <span>Trigger Babel Dynamic Reroute</span>
                <RefreshCw className="w-3.5 h-3.5" />
              </button>

              <button
                onClick={handleResetBaselines}
                className="w-full py-2 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-mono text-xs font-bold transition flex items-center justify-center gap-2"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Telemetry to Baseline</span>
              </button>
            </div>
          </div>
        </div>

        {/* Footer info */}
        <div className="p-4 border-t border-slate-800 bg-[#070B12] text-[11px] font-mono text-slate-500 flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-emerald-400">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Active Probing Daemon</span>
          </div>
          <span>ICMPv6 / RFC 6126</span>
        </div>
      </div>
    </div>
  );
};
