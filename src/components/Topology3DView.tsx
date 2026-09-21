import React, { useEffect, useRef, useState, useCallback } from 'react';
import { MeshNode, MeshLink, LayoutMode, ROLE_METAS } from '../types';
import { 
  Maximize2, 
  RotateCcw, 
  Zap, 
  Layers, 
  Copy, 
  Check, 
  Radio, 
  Activity, 
  Cpu, 
  Network,
  X,
  Compass,
  Play,
  Pause
} from 'lucide-react';
import { playPacketBurstSound, playRadioChirp } from '../utils/audio';

interface Topology3DViewProps {
  nodes: MeshNode[];
  links: MeshLink[];
  selectedNodeId: string;
  onSelectNode: (nodeId: string) => void;
  onTriggerTrafficBurst?: () => void;
}

interface ProjectedNode {
  node: MeshNode;
  visible: boolean;
  x: number;
  y: number;
  scale: number;
  depth: number;
}

interface PacketParticle {
  linkIdx: number;
  progress: number;
  speed: number;
  color: string;
  size: number;
}

export const Topology3DView: React.FC<Topology3DViewProps> = ({
  nodes,
  links,
  selectedNodeId,
  onSelectNode,
  onTriggerTrafficBurst,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [layoutMode, setLayoutMode] = useState<LayoutMode>('constellation');
  const [autoRotate, setAutoRotate] = useState<boolean>(true);
  const [isCopied, setIsCopied] = useState<boolean>(false);
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [showInspector, setShowInspector] = useState<boolean>(true);

  // Camera angles & distance
  const cameraRef = useRef({
    theta: 0.5,
    phi: 0.35,
    dist: 380,
    targetTheta: 0.5,
    targetPhi: 0.35,
    targetDist: 380,
  });

  // Dynamic 3D positions of nodes
  const nodePositionsRef = useRef<Record<string, { x: number; y: number; z: number }>>({});
  const packetsRef = useRef<PacketParticle[]>([]);
  const projectedNodesRef = useRef<Record<string, ProjectedNode>>({});

  // Initialize node layout
  const computeLayoutPositions = useCallback((mode: LayoutMode) => {
    const pos: Record<string, { x: number; y: number; z: number }> = {};
    const count = nodes.length;

    if (mode === 'constellation') {
      // Handcrafted organic constellation
      nodes.forEach((node) => {
        pos[node.id] = { ...node.position };
      });
    } else if (mode === 'geodesic') {
      // Golden spiral on sphere
      nodes.forEach((node, i) => {
        const phi = Math.acos(-1 + (2 * i) / count);
        const theta = Math.sqrt(count * Math.PI) * phi;
        const r = 140;
        pos[node.id] = {
          x: r * Math.cos(theta) * Math.sin(phi),
          y: r * Math.sin(theta) * Math.sin(phi),
          z: r * Math.cos(phi),
        };
      });
    } else if (mode === 'ring') {
      // Double orbital ring
      const r = 160;
      nodes.forEach((node, i) => {
        const angle = (i / count) * Math.PI * 2;
        pos[node.id] = {
          x: Math.cos(angle) * r,
          y: i % 2 === 0 ? 35 : -35,
          z: Math.sin(angle) * r,
        };
      });
    } else if (mode === 'matrix') {
      // Structured 3D datacenter rack/grid
      nodes.forEach((node, i) => {
        const col = i % 3;
        const row = Math.floor(i / 3);
        pos[node.id] = {
          x: (col - 1) * 110,
          y: (row === 0 ? 60 : -60),
          z: (i % 2 === 0 ? 60 : -60),
        };
      });
    }
    nodePositionsRef.current = pos;
  }, [nodes]);

  useEffect(() => {
    computeLayoutPositions(layoutMode);
  }, [layoutMode, computeLayoutPositions]);

  // Initialize packet particles
  useEffect(() => {
    const packets: PacketParticle[] = [];
    for (let i = 0; i < 32; i++) {
      packets.push({
        linkIdx: Math.floor(Math.random() * links.length),
        progress: Math.random(),
        speed: 0.005 + Math.random() * 0.009,
        color: Math.random() > 0.5 ? '#00F0FF' : '#10B981',
        size: 2.2 + Math.random() * 2,
      });
    }
    packetsRef.current = packets;
  }, [links]);

  const burstTraffic = useCallback(() => {
    playPacketBurstSound();
    for (let i = 0; i < 40; i++) {
      packetsRef.current.push({
        linkIdx: Math.floor(Math.random() * links.length),
        progress: 0,
        speed: 0.016 + Math.random() * 0.018,
        color: i % 3 === 0 ? '#F59E0B' : '#00F0FF',
        size: 3.5 + Math.random() * 2.5,
      });
    }
    onTriggerTrafficBurst?.();
  }, [links, onTriggerTrafficBurst]);

  const resetCamera = useCallback(() => {
    cameraRef.current.targetTheta = 0.5;
    cameraRef.current.targetPhi = 0.35;
    cameraRef.current.targetDist = 380;
    setAutoRotate(true);
    playRadioChirp(600, 0.05);
  }, []);

  // Main 3D Canvas Render Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let animTime = 0;

    const resize = () => {
      if (!canvas || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
    };

    resize();
    window.addEventListener('resize', resize);

    const project3D = (
      x: number,
      y: number,
      z: number,
      cx: number,
      cy: number,
      cam: typeof cameraRef.current
    ) => {
      const cosT = Math.cos(cam.theta);
      const sinT = Math.sin(cam.theta);
      const cosP = Math.cos(cam.phi);
      const sinP = Math.sin(cam.phi);

      // Rotate Y
      const x1 = x * cosT - z * sinT;
      const z1 = x * sinT + z * cosT;
      const y1 = y;

      // Rotate X
      const y2 = y1 * cosP - z1 * sinP;
      const z2 = y1 * sinP + z1 * cosP;
      const x2 = x1;

      // Perspective divide
      const fov = 440;
      const depth = z2 + cam.dist;
      if (depth <= 10) return { visible: false, x: 0, y: 0, scale: 0, depth: z2 };
      const scale = fov / depth;
      const px = cx + x2 * scale;
      const py = cy - y2 * scale;
      return { visible: true, x: px, y: py, scale, depth: z2 };
    };

    const render = () => {
      animTime += 0.016;
      const cam = cameraRef.current;
      const dpr = window.devicePixelRatio || 1;
      const w = canvas.width;
      const h = canvas.height;
      const cx = w / 2;
      const cy = h / 2;

      if (autoRotate) {
        cam.targetTheta += 0.003;
      }

      // Smooth camera damping
      cam.theta += (cam.targetTheta - cam.theta) * 0.1;
      cam.phi += (cam.targetPhi - cam.phi) * 0.1;
      cam.dist += (cam.targetDist - cam.dist) * 0.1;

      ctx.clearRect(0, 0, w, h);

      // Radial background cyber glow
      const bgGrad = ctx.createRadialGradient(cx, cy, 50 * dpr, cx, cy, Math.max(w, h) * 0.65);
      bgGrad.addColorStop(0, '#0E1729');
      bgGrad.addColorStop(1, '#070B12');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      // 3D Orbital Coordinate Rings
      ctx.save();
      ctx.strokeStyle = 'rgba(0, 240, 255, 0.08)';
      ctx.lineWidth = 1 * dpr;
      const originProj = project3D(0, 0, 0, cx, cy, cam);
      if (originProj.visible) {
        const rad1 = 150 * originProj.scale;
        ctx.beginPath();
        ctx.ellipse(originProj.x, originProj.y, rad1, rad1 * 0.38, cam.theta, 0, Math.PI * 2);
        ctx.stroke();

        const rad2 = 250 * originProj.scale;
        ctx.beginPath();
        ctx.ellipse(originProj.x, originProj.y, rad2, rad2 * 0.38, cam.theta, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();

      // Compute projections
      const projected: Record<string, ProjectedNode> = {};
      const positions = nodePositionsRef.current;

      nodes.forEach((node) => {
        const pos = positions[node.id] || { x: 0, y: 0, z: 0 };
        const proj = project3D(pos.x, pos.y, pos.z, cx, cy, cam);
        projected[node.id] = {
          node,
          visible: proj.visible,
          x: proj.x,
          y: proj.y,
          scale: proj.scale,
          depth: proj.depth,
        };
      });
      projectedNodesRef.current = projected;

      // Draw Links
      links.forEach((link) => {
        const p1 = projected[link.source];
        const p2 = projected[link.target];
        if (!p1 || !p2 || !p1.visible || !p2.visible) return;

        const isHighlighted = link.source === selectedNodeId || link.target === selectedNodeId;
        const isHovered = link.source === hoveredNodeId || link.target === hoveredNodeId;

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);

        if (isHighlighted) {
          ctx.strokeStyle = 'rgba(0, 240, 255, 0.9)';
          ctx.lineWidth = 2.4 * dpr;
          ctx.shadowColor = '#00F0FF';
          ctx.shadowBlur = 12 * dpr;
        } else if (isHovered) {
          ctx.strokeStyle = 'rgba(16, 185, 129, 0.8)';
          ctx.lineWidth = 2.0 * dpr;
          ctx.shadowColor = '#10B981';
          ctx.shadowBlur = 8 * dpr;
        } else {
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
          ctx.lineWidth = 1.2 * dpr;
        }
        ctx.stroke();
        ctx.restore();
      });

      // Draw Packet Particles
      const packets = packetsRef.current;
      for (let i = packets.length - 1; i >= 0; i--) {
        const p = packets[i];
        p.progress += p.speed;
        if (p.progress >= 1) {
          p.progress = 0;
          p.linkIdx = Math.floor(Math.random() * links.length);
        }

        const link = links[p.linkIdx];
        if (!link) continue;
        const p1 = projected[link.source];
        const p2 = projected[link.target];
        if (!p1 || !p2 || !p1.visible || !p2.visible) continue;

        const curX = p1.x + (p2.x - p1.x) * p.progress;
        const curY = p1.y + (p2.y - p1.y) * p.progress;

        ctx.save();
        ctx.beginPath();
        ctx.arc(curX, curY, p.size * dpr, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 10 * dpr;
        ctx.fill();
        ctx.restore();
      }

      // Sort nodes by depth for correct 3D perspective occlusion
      const sortedNodes = [...nodes].sort((a, b) => {
        const da = projected[a.id]?.depth ?? 0;
        const db = projected[b.id]?.depth ?? 0;
        return da - db;
      });

      sortedNodes.forEach((node) => {
        const proj = projected[node.id];
        if (!proj || !proj.visible) return;

        const isSelected = node.id === selectedNodeId;
        const isHovered = node.id === hoveredNodeId;
        const meta = ROLE_METAS[node.role];
        const baseRadius = (isSelected ? 16 : isHovered ? 14 : 10) * proj.scale * dpr;

        ctx.save();

        // Outer Halo Glow
        ctx.beginPath();
        ctx.arc(proj.x, proj.y, baseRadius * 2.4, 0, Math.PI * 2);
        const haloGrad = ctx.createRadialGradient(
          proj.x,
          proj.y,
          baseRadius * 0.4,
          proj.x,
          proj.y,
          baseRadius * 2.4
        );
        haloGrad.addColorStop(0, meta.colorHex + (isSelected ? '99' : '33'));
        haloGrad.addColorStop(1, 'transparent');
        ctx.fillStyle = haloGrad;
        ctx.fill();

        // Selected Target Reticle
        if (isSelected) {
          ctx.save();
          ctx.translate(proj.x, proj.y);
          ctx.rotate(animTime * 1.8);
          ctx.strokeStyle = '#00F0FF';
          ctx.lineWidth = 1.8 * dpr;
          ctx.beginPath();
          ctx.arc(0, 0, baseRadius * 2.1, 0, Math.PI * 0.7);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(0, 0, baseRadius * 2.1, Math.PI, Math.PI * 1.7);
          ctx.stroke();
          ctx.restore();
        }

        // Core Node Sphere
        ctx.beginPath();
        ctx.arc(proj.x, proj.y, baseRadius, 0, Math.PI * 2);
        ctx.fillStyle = meta.colorHex;
        ctx.shadowColor = meta.colorHex;
        ctx.shadowBlur = (isSelected ? 20 : 10) * dpr;
        ctx.fill();

        // Specular Highlight
        ctx.beginPath();
        ctx.arc(
          proj.x - baseRadius * 0.3,
          proj.y - baseRadius * 0.3,
          baseRadius * 0.32,
          0,
          Math.PI * 2
        );
        ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.fill();

        // Billboard Labels
        const fontSizeTitle = Math.max(10, Math.min(14, 11 * proj.scale)) * dpr;
        const fontSizeSub = Math.max(8.5, Math.min(11, 9 * proj.scale)) * dpr;

        ctx.font = `700 ${fontSizeTitle}px 'Plus Jakarta Sans', sans-serif`;
        ctx.fillStyle = isSelected ? '#FFFFFF' : '#E2E8F0';
        ctx.textAlign = 'center';
        ctx.shadowColor = '#000000';
        ctx.shadowBlur = 8 * dpr;
        ctx.fillText(node.name, proj.x, proj.y + baseRadius + 14 * dpr);

        ctx.font = `600 ${fontSizeSub}px 'Fira Code', monospace`;
        ctx.fillStyle = '#00F0FF';
        ctx.fillText(node.meshIpv6, proj.x, proj.y + baseRadius + 26 * dpr);

        ctx.restore();
      });

      animationFrameId = requestAnimationFrame(render);
    };

    animationFrameId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', resize);
    };
  }, [nodes, links, selectedNodeId, hoveredNodeId, autoRotate]);

  // Pointer interactions (mouse drag, wheel zoom, click hit-testing)
  const isDraggingRef = useRef(false);
  const lastPosRef = useRef({ x: 0, y: 0 });
  const hasMovedRef = useRef(false);

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    isDraggingRef.current = true;
    lastPosRef.current = { x: e.clientX, y: e.clientY };
    hasMovedRef.current = false;
    setAutoRotate(false);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (isDraggingRef.current) {
      const dx = e.clientX - lastPosRef.current.x;
      const dy = e.clientY - lastPosRef.current.y;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
        hasMovedRef.current = true;
      }
      cameraRef.current.targetTheta += dx * 0.007;
      cameraRef.current.targetPhi = Math.max(
        -1.3,
        Math.min(1.3, cameraRef.current.targetPhi + dy * 0.007)
      );
      lastPosRef.current = { x: e.clientX, y: e.clientY };
    } else {
      // Hover hit-testing
      const rect = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      const mouseX = (e.clientX - rect.left) * dpr;
      const mouseY = (e.clientY - rect.top) * dpr;

      let foundId: string | null = null;
      for (const node of nodes) {
        const proj = projectedNodesRef.current[node.id];
        if (proj && proj.visible) {
          const dist = Math.hypot(proj.x - mouseX, proj.y - mouseY);
          if (dist < 32 * dpr) {
            foundId = node.id;
            break;
          }
        }
      }
      setHoveredNodeId(foundId);
    }
  };

  const handleMouseUp = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!hasMovedRef.current) {
      // Click selection
      const canvas = canvasRef.current;
      if (canvas) {
        const rect = canvas.getBoundingClientRect();
        const dpr = window.devicePixelRatio || 1;
        const mouseX = (e.clientX - rect.left) * dpr;
        const mouseY = (e.clientY - rect.top) * dpr;

        let closestNodeId: string | null = null;
        let minDist = 45 * dpr;

        for (const node of nodes) {
          const proj = projectedNodesRef.current[node.id];
          if (proj && proj.visible) {
            const dist = Math.hypot(proj.x - mouseX, proj.y - mouseY);
            if (dist < minDist) {
              minDist = dist;
              closestNodeId = node.id;
            }
          }
        }

        if (closestNodeId) {
          playRadioChirp(750, 0.04);
          onSelectNode(closestNodeId);
          setShowInspector(true);
        }
      }
    }
    isDraggingRef.current = false;
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const cam = cameraRef.current;
    cam.targetDist = Math.max(160, Math.min(680, cam.targetDist + e.deltaY * 0.45));
  };

  const selectedNode = nodes.find((n) => n.id === selectedNodeId) || nodes[0];
  const roleMeta = selectedNode ? ROLE_METAS[selectedNode.role] : ROLE_METAS.CORE_ROUTER;

  const copyAddress = () => {
    if (!selectedNode) return;
    navigator.clipboard.writeText(selectedNode.meshIpv6);
    setIsCopied(true);
    playRadioChirp(920, 0.05);
    setTimeout(() => setIsCopied(false), 2000);
  };

  return (
    <div
      ref={containerRef}
      id="topology-3d-container"
      className="relative w-full h-full overflow-hidden bg-[#070B12] select-none"
    >
      {/* Interactive 3D Canvas */}
      <canvas
        ref={canvasRef}
        id="topology-canvas"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onWheel={handleWheel}
        className="block w-full h-full cursor-grab active:cursor-grabbing"
      />

      {/* Floating HUD Top Left: Engine & Quick telemetry */}
      <div className="absolute top-4 left-4 z-10 flex flex-col gap-2 pointer-events-none">
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#0F172A]/85 backdrop-blur-md border border-cyan-500/30 text-cyan-400 text-xs font-semibold tracking-wide shadow-lg">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_8px_#10B981]" />
          <span>3D MESH TOPOLOGY ENGINE</span>
          <span className="text-slate-400 font-normal">|</span>
          <span className="text-slate-300 font-mono text-[11px]">{nodes.length} NODES · {links.length} LINKS</span>
        </div>

        <div className="flex items-center gap-2 px-2.5 py-1 rounded-md bg-[#0F172A]/70 backdrop-blur-sm border border-slate-700/60 text-slate-400 text-[11px] font-mono">
          <Activity className="w-3.5 h-3.5 text-cyan-400" />
          <span>ORBIT CAMERA: DRAG TO ROTATE · SCROLL TO ZOOM</span>
        </div>
      </div>

      {/* Floating HUD Controls Top Right: Layout & Actions */}
      <div className="absolute top-4 right-4 z-20 flex items-center gap-2">
        {/* Layout Modes */}
        <div className="flex items-center p-1 rounded-xl bg-[#0F172A]/90 backdrop-blur-md border border-slate-700/80 shadow-xl">
          {(['constellation', 'geodesic', 'ring', 'matrix'] as LayoutMode[]).map((mode) => (
            <button
              key={mode}
              id={`layout-${mode}-btn`}
              onClick={() => {
                setLayoutMode(mode);
                playRadioChirp(580, 0.04);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-all ${
                layoutMode === mode
                  ? 'bg-cyan-500 text-[#070B12] font-bold shadow-md'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
            >
              {mode}
            </button>
          ))}
        </div>

        {/* Traffic Burst Button */}
        <button
          id="burst-traffic-btn"
          onClick={burstTraffic}
          title="Inject network traffic burst (HotKey: Space)"
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#0F172A]/90 hover:bg-cyan-950/80 active:scale-95 border border-cyan-500/50 text-cyan-400 hover:text-cyan-300 text-xs font-bold shadow-lg transition-all"
        >
          <Zap className="w-3.5 h-3.5 text-cyan-400 animate-bounce" />
          <span>BURST TRAFFIC</span>
        </button>

        {/* Auto-Rotate Toggle */}
        <button
          id="autorotate-toggle-btn"
          onClick={() => setAutoRotate(!autoRotate)}
          title={autoRotate ? 'Pause Orbit' : 'Resume Orbit'}
          className="p-2 rounded-xl bg-[#0F172A]/90 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white transition-all"
        >
          {autoRotate ? <Pause className="w-4 h-4 text-cyan-400" /> : <Play className="w-4 h-4 text-slate-400" />}
        </button>

        {/* Reset Camera */}
        <button
          id="reset-cam-btn"
          onClick={resetCamera}
          title="Reset Camera View"
          className="p-2 rounded-xl bg-[#0F172A]/90 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white transition-all"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
      </div>

      {/* Node Inspector Card (Bottom / Right Drawer) */}
      {selectedNode && showInspector && (
        <div
          id="node-inspector-panel"
          className="absolute bottom-5 right-5 left-5 md:left-auto md:w-[480px] z-30 p-4 rounded-2xl bg-[#0F172A]/95 backdrop-blur-xl border border-cyan-500/40 shadow-2xl transition-all duration-300"
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div className="flex items-center gap-2.5">
              <span
                className="w-3.5 h-3.5 rounded-full shadow-[0_0_10px]"
                style={{ backgroundColor: roleMeta.colorHex, boxShadow: `0 0 12px ${roleMeta.colorHex}` }}
              />
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-white font-bold text-sm tracking-wide">{selectedNode.name}</h3>
                  {selectedNode.isLocalHostNode && (
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-cyan-500/20 text-cyan-400 border border-cyan-500/40">
                      HOST STATION
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="font-mono text-xs text-slate-400">{selectedNode.asn}</span>
                  <span className="text-slate-600">·</span>
                  <span
                    className="text-xs font-semibold"
                    style={{ color: roleMeta.colorHex }}
                  >
                    {roleMeta.label}
                  </span>
                </div>
              </div>
            </div>

            <button
              onClick={() => setShowInspector(false)}
              className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
              title="Close Panel"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* IPv6 Address Banner */}
          <div className="flex items-center justify-between my-3 px-3 py-2 rounded-lg bg-[#070B12] border border-slate-800">
            <div className="flex items-center gap-2 min-w-0">
              <Network className="w-4 h-4 text-cyan-400 shrink-0" />
              <span className="font-mono text-xs text-cyan-300 truncate selection:bg-cyan-900">
                {selectedNode.meshIpv6}
              </span>
            </div>
            <button
              onClick={copyAddress}
              title="Copy IPv6"
              className="flex items-center gap-1 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition shrink-0 ml-2"
            >
              {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{isCopied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>

          {/* Metric Quad-Badges */}
          <div className="grid grid-cols-4 gap-2 mb-3">
            <div className="p-2.5 rounded-lg bg-[#070B12] border border-slate-800/80">
              <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">ETX Metric</div>
              <div className="text-sm font-bold text-emerald-400 font-mono mt-0.5">{selectedNode.etx}</div>
              <div className="text-[9px] text-slate-500">Exp. Tx Count</div>
            </div>
            <div className="p-2.5 rounded-lg bg-[#070B12] border border-slate-800/80">
              <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Hop Latency</div>
              <div className="text-sm font-bold text-white font-mono mt-0.5">{selectedNode.latencyMs} ms</div>
              <div className="text-[9px] text-slate-500">RTT Roundtrip</div>
            </div>
            <div className="p-2.5 rounded-lg bg-[#070B12] border border-slate-800/80">
              <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Link SNR</div>
              <div className="text-sm font-bold text-cyan-400 font-mono mt-0.5">+{selectedNode.snrDb} dB</div>
              <div className="text-[9px] text-slate-500">Signal Ratio</div>
            </div>
            <div className="p-2.5 rounded-lg bg-[#070B12] border border-slate-800/80">
              <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">IPFS Pins</div>
              <div className="text-sm font-bold text-amber-400 font-mono mt-0.5">{selectedNode.pinnedCount}</div>
              <div className="text-[9px] text-slate-500">Cached CIDs</div>
            </div>
          </div>

          {/* Hardware & Physical Interface Profile */}
          <div className="p-2.5 rounded-lg bg-[#070B12]/80 border border-slate-800/60 text-xs flex flex-col gap-1.5 mb-3">
            <div className="flex items-center gap-1.5 text-slate-400">
              <Cpu className="w-3.5 h-3.5 text-purple-400" />
              <span className="text-slate-300 font-medium truncate">{selectedNode.hardware}</span>
            </div>
            <div className="flex items-center gap-1.5 text-slate-400 font-mono text-[11px]">
              <Radio className="w-3.5 h-3.5 text-emerald-400" />
              <span className="text-slate-400 truncate">{selectedNode.interface}</span>
            </div>
          </div>

          {/* Connected Neighbor Peers */}
          <div>
            <div className="text-[10px] font-bold text-slate-400 tracking-wider uppercase mb-1.5">
              Active Mesh Peering Links ({selectedNode.peers.length})
            </div>
            <div className="flex flex-wrap gap-1.5">
              {selectedNode.peers.map((peerId) => {
                const peerObj = nodes.find((n) => n.id === peerId);
                return (
                  <button
                    key={peerId}
                    onClick={() => {
                      onSelectNode(peerId);
                      playRadioChirp(720, 0.04);
                    }}
                    className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-800/80 hover:bg-cyan-950/70 border border-slate-700 hover:border-cyan-500/60 text-slate-300 hover:text-cyan-300 text-xs transition font-mono"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
                    <span>{peerObj ? peerObj.name : peerId}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
