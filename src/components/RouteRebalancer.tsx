import React, { useState, useMemo, useEffect } from 'react';
import { MeshNode, MeshLink, RouteRebalanceSuggestion } from '../types';
import { 
  evaluateRouteRebalancing, 
  RebalanceStrategy 
} from '../utils/rebalanceEngine';
import { 
  Sliders, 
  AlertTriangle, 
  CheckCircle, 
  ArrowRight, 
  Zap, 
  RotateCcw, 
  ShieldAlert, 
  Cpu, 
  TrendingDown, 
  GitBranch,
  Settings,
  Sparkles,
  RefreshCw,
  Info
} from 'lucide-react';
import { playRadioChirp } from '../utils/audio';

interface RouteRebalancerProps {
  nodes: MeshNode[];
  links: MeshLink[];
  onApplyRebalance: (linkId: string, newCost: number, rationale?: string) => void;
  onResetAllMetrics: () => void;
  onInjectTestLoss?: (linkId: string, lossPercent: number) => void;
}

export const RouteRebalancer: React.FC<RouteRebalancerProps> = ({
  nodes,
  links,
  onApplyRebalance,
  onResetAllMetrics,
  onInjectTestLoss,
}) => {
  // Threshold state (default: 1.0% packet loss)
  const [lossThreshold, setLossThreshold] = useState<number>(1.0);
  const [strategy, setStrategy] = useState<RebalanceStrategy>('ETX_PENALTY');
  const [autoDaemonEnabled, setAutoDaemonEnabled] = useState<boolean>(false);
  const [lastActionTime, setLastActionTime] = useState<string | null>(null);
  const [appliedLinkIds, setAppliedLinkIds] = useState<Set<string>>(new Set());
  const [isEvaluating, setIsEvaluating] = useState<boolean>(false);
  const [showLogDrawer, setShowLogDrawer] = useState<boolean>(false);
  const [rebalanceLogs, setRebalanceLogs] = useState<Array<{ id: string; time: string; message: string; type: 'APPLY' | 'RESET' | 'TRIGGER' }>>([
    {
      id: 'init-log-1',
      time: '10:52:10',
      message: 'Babel route rebalancing daemon initialized with 1.00% packet loss threshold.',
      type: 'TRIGGER',
    },
  ]);

  // Evaluate recommendations based on current links, nodes, threshold, and strategy
  const suggestions = useMemo(() => {
    return evaluateRouteRebalancing(links, nodes, lossThreshold, strategy);
  }, [links, nodes, lossThreshold, strategy]);

  // Unapplied suggestions (links that haven't been rebalanced yet)
  const pendingSuggestions = useMemo(() => {
    return suggestions.filter((s) => {
      const link = links.find((l) => l.id === s.linkId);
      return !link?.isRebalanced;
    });
  }, [suggestions, links]);

  // Auto-daemon loop: if enabled and pending suggestions exist, automatically apply
  useEffect(() => {
    if (!autoDaemonEnabled || pendingSuggestions.length === 0) return;

    const timer = setTimeout(() => {
      const firstPending = pendingSuggestions[0];
      if (firstPending) {
        onApplyRebalance(firstPending.linkId, firstPending.suggestedCost, firstPending.rationale);
        playRadioChirp(880, 0.05);
        const logEntry = {
          id: `log-${Date.now()}`,
          time: new Date().toLocaleTimeString(),
          message: `Auto-Daemon adjusted ${firstPending.linkId} cost to ${firstPending.suggestedCost} (Loss: ${firstPending.currentLossPercent.toFixed(2)}% > ${lossThreshold.toFixed(2)}%).`,
          type: 'APPLY' as const,
        };
        setRebalanceLogs((prev) => [logEntry, ...prev.slice(0, 15)]);
      }
    }, 1500);

    return () => clearTimeout(timer);
  }, [autoDaemonEnabled, pendingSuggestions, onApplyRebalance, lossThreshold]);

  const handleApply = (suggestion: RouteRebalanceSuggestion) => {
    onApplyRebalance(suggestion.linkId, suggestion.suggestedCost, suggestion.rationale);
    setAppliedLinkIds((prev) => new Set(prev).add(suggestion.linkId));
    setLastActionTime(new Date().toLocaleTimeString());
    playRadioChirp(920, 0.06);

    const logEntry = {
      id: `log-${Date.now()}`,
      time: new Date().toLocaleTimeString(),
      message: `Manually applied Babel metric cost ${suggestion.suggestedCost} (+${suggestion.costDelta}) to link ${suggestion.linkId}.`,
      type: 'APPLY' as const,
    };
    setRebalanceLogs((prev) => [logEntry, ...prev.slice(0, 15)]);
  };

  const handleApplyAll = () => {
    if (pendingSuggestions.length === 0) return;
    setIsEvaluating(true);
    playRadioChirp(1040, 0.08);

    pendingSuggestions.forEach((s) => {
      onApplyRebalance(s.linkId, s.suggestedCost, s.rationale);
      setAppliedLinkIds((prev) => new Set(prev).add(s.linkId));
    });

    setLastActionTime(new Date().toLocaleTimeString());
    const logEntry = {
      id: `log-${Date.now()}`,
      time: new Date().toLocaleTimeString(),
      message: `Bulk applied Babel metric adjustments across ${pendingSuggestions.length} degraded link(s).`,
      type: 'APPLY' as const,
    };
    setRebalanceLogs((prev) => [logEntry, ...prev.slice(0, 15)]);

    setTimeout(() => {
      setIsEvaluating(false);
    }, 600);
  };

  const handleReset = () => {
    onResetAllMetrics();
    setAppliedLinkIds(new Set());
    setLastActionTime(new Date().toLocaleTimeString());
    playRadioChirp(600, 0.06);

    const logEntry = {
      id: `log-${Date.now()}`,
      time: new Date().toLocaleTimeString(),
      message: 'Reset all mesh links back to factory base Babel metric costs.',
      type: 'RESET' as const,
    };
    setRebalanceLogs((prev) => [logEntry, ...prev.slice(0, 15)]);
  };

  const handleSimulateLoss = () => {
    if (!onInjectTestLoss) return;
    // Pick link-6 or first active link
    const targetLink = links.find((l) => l.id === 'link-6') || links[0];
    if (targetLink) {
      const highLoss = 2.4;
      onInjectTestLoss(targetLink.id, highLoss);
      playRadioChirp(520, 0.08);

      const logEntry = {
        id: `log-${Date.now()}`,
        time: new Date().toLocaleTimeString(),
        message: `Simulated RF interference on ${targetLink.id} (Packet loss set to ${highLoss}%).`,
        type: 'TRIGGER' as const,
      };
      setRebalanceLogs((prev) => [logEntry, ...prev.slice(0, 15)]);
    }
  };

  return (
    <div
      id="route-rebalancer-panel"
      className="p-5 rounded-2xl bg-[#0B1120] border border-cyan-500/30 shadow-2xl flex flex-col gap-5"
    >
      {/* Header & Status Indicator */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center shrink-0 text-cyan-400">
            <GitBranch className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-white font-bold text-sm tracking-wide font-mono uppercase">
                AUTOMATED BABEL ROUTE REBALANCER
              </h3>
              {autoDaemonEnabled ? (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                  AUTO-TUNING DAEMON ACTIVE
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-800 text-slate-400 border border-slate-700">
                  MANUAL AUDIT MODE
                </span>
              )}
            </div>
            <p className="text-slate-400 text-xs mt-1">
              Dynamic Babel metric inflation and multihop traffic diversion triggered when link packet loss exceeds the safety threshold.
            </p>
          </div>
        </div>

        {/* Global Action Buttons */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            id="toggle-auto-daemon-btn"
            onClick={() => {
              setAutoDaemonEnabled(!autoDaemonEnabled);
              playRadioChirp(autoDaemonEnabled ? 640 : 880, 0.04);
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 border ${
              autoDaemonEnabled
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50 shadow-md shadow-emerald-500/10'
                : 'bg-slate-900 text-slate-400 border-slate-700 hover:text-white'
            }`}
          >
            <Cpu className="w-3.5 h-3.5" />
            <span>{autoDaemonEnabled ? 'DAEMON: ON' : 'ENABLE AUTO-DAEMON'}</span>
          </button>

          <button
            id="apply-all-rebalance-btn"
            onClick={handleApplyAll}
            disabled={pendingSuggestions.length === 0 || isEvaluating}
            className="px-3.5 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 active:scale-95 text-[#070B12] text-xs font-bold transition shadow-md shadow-cyan-500/20 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1.5"
          >
            <Zap className={`w-3.5 h-3.5 ${isEvaluating ? 'animate-spin' : ''}`} />
            <span>APPLY ALL ({pendingSuggestions.length})</span>
          </button>

          <button
            id="reset-metrics-btn"
            onClick={handleReset}
            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 active:scale-95 text-slate-300 text-xs font-semibold transition border border-slate-700 flex items-center gap-1.5"
            title="Reset all Babel metrics to factory base defaults"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>RESET BASE COSTS</span>
          </button>

          {onInjectTestLoss && (
            <button
              id="simulate-loss-btn"
              onClick={handleSimulateLoss}
              className="px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-xs font-semibold transition border border-amber-500/40 flex items-center gap-1.5"
              title="Inject 2.4% simulated packet loss to test dynamic suggestion generation"
            >
              <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
              <span>TEST LOSS SPIKE</span>
            </button>
          )}
        </div>
      </div>

      {/* Threshold & Algorithm Controls Bar */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 p-4 rounded-xl bg-[#070B12] border border-slate-800/80">
        {/* Threshold Slider and Presets (6 cols) */}
        <div className="md:col-span-6 flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5 font-mono uppercase">
              <Sliders className="w-3.5 h-3.5 text-cyan-400" />
              Packet Loss Trigger Threshold:
            </span>
            <span className="text-sm font-bold font-mono text-cyan-300 px-2 py-0.5 rounded bg-cyan-950/60 border border-cyan-500/30">
              {lossThreshold.toFixed(2)}%
            </span>
          </div>

          <input
            id="loss-threshold-slider"
            type="range"
            min="0.2"
            max="3.0"
            step="0.1"
            value={lossThreshold}
            onChange={(e) => {
              setLossThreshold(parseFloat(e.target.value));
              playRadioChirp(700, 0.02);
            }}
            className="w-full accent-cyan-400 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
          />

          {/* Quick Presets */}
          <div className="flex items-center gap-1.5 flex-wrap pt-1">
            <span className="text-[10px] text-slate-500 uppercase font-mono">Presets:</span>
            {[
              { label: '0.50% (Strict)', val: 0.5 },
              { label: '0.80% (Sensitive)', val: 0.8 },
              { label: '1.00% (Default)', val: 1.0 },
              { label: '1.50% (Rural/LoRa)', val: 1.5 },
            ].map((preset) => (
              <button
                key={preset.label}
                onClick={() => {
                  setLossThreshold(preset.val);
                  playRadioChirp(760, 0.03);
                }}
                className={`px-2 py-0.5 rounded text-[10px] font-mono transition ${
                  Math.abs(lossThreshold - preset.val) < 0.01
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 font-bold'
                    : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        {/* Strategy Selector (4 cols) */}
        <div className="md:col-span-4 flex flex-col gap-2">
          <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5 font-mono uppercase">
            <Settings className="w-3.5 h-3.5 text-cyan-400" />
            Babel Metric Policy
          </label>
          <select
            id="rebalance-strategy-select"
            value={strategy}
            onChange={(e) => {
              setStrategy(e.target.value as RebalanceStrategy);
              playRadioChirp(740, 0.03);
            }}
            className="w-full px-3 py-1.5 rounded-lg bg-[#0B1120] border border-slate-700 text-slate-200 text-xs font-mono outline-none focus:border-cyan-500"
          >
            <option value="ETX_PENALTY">RFC 8966 Proportional ETX</option>
            <option value="FAST_FAILOVER">Aggressive Fast Failover</option>
            <option value="LATENCY_AWARE">Latency & Jitter Weighted</option>
          </select>
          <span className="text-[10px] text-slate-500 font-mono">
            Calculates additive rxcost penalties for neighbor routing tables.
          </span>
        </div>

        {/* Audit Status Metric (2 cols) */}
        <div className="md:col-span-2 flex flex-col justify-center p-2.5 rounded-lg bg-[#0B1120] border border-slate-800 text-center">
          <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider font-mono">
            Trigger Status
          </div>
          <div
            className={`text-base font-bold font-mono mt-0.5 ${
              pendingSuggestions.length > 0 ? 'text-amber-400' : 'text-emerald-400'
            }`}
          >
            {pendingSuggestions.length > 0 ? `${pendingSuggestions.length} Degraded` : 'Nominal'}
          </div>
          <div className="text-[10px] text-slate-500 font-mono mt-0.5">
            {suggestions.length} Total &gt; {lossThreshold}%
          </div>
        </div>
      </div>

      {/* Rebalancing Suggestions List or Healthy State */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold font-mono uppercase tracking-wider text-slate-300">
              OPTIMAL ROUTE RECOMMENDATIONS ({suggestions.length})
            </span>
            {pendingSuggestions.length > 0 && (
              <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-amber-500/20 text-amber-400 border border-amber-500/40">
                {pendingSuggestions.length} ACTIONABLE
              </span>
            )}
          </div>

          <button
            onClick={() => setShowLogDrawer(!showLogDrawer)}
            className="text-xs text-slate-400 hover:text-cyan-300 font-mono flex items-center gap-1 transition"
          >
            <Info className="w-3.5 h-3.5" />
            <span>{showLogDrawer ? 'Hide Audit Log' : 'View Audit Log'}</span>
          </button>
        </div>

        {/* Audit Log (collapsible) */}
        {showLogDrawer && (
          <div className="p-3 rounded-xl bg-[#070B12] border border-slate-800 max-h-36 overflow-y-auto font-mono text-[11px] flex flex-col gap-1.5">
            <div className="text-[10px] font-bold text-slate-500 uppercase">Recent Convergence Audit Events</div>
            {rebalanceLogs.map((log) => (
              <div key={log.id} className="flex items-start gap-2 text-slate-400">
                <span className="text-slate-600 shrink-0">[{log.time}]</span>
                <span
                  className={
                    log.type === 'APPLY'
                      ? 'text-cyan-400'
                      : log.type === 'TRIGGER'
                      ? 'text-amber-400'
                      : 'text-slate-300'
                  }
                >
                  {log.message}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Suggestions Cards */}
        {suggestions.length === 0 ? (
          /* Zero-degradation nominal state */
          <div className="p-6 rounded-xl bg-[#070B12] border border-emerald-500/20 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
                <CheckCircle className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-white font-bold text-sm">All Mesh Links Operating Within Loss Tolerance</h4>
                <p className="text-slate-400 text-xs mt-0.5">
                  No active link exceeds the configured {lossThreshold.toFixed(2)}% loss threshold. Current Babel distance-vector routing tables are optimized.
                </p>
              </div>
            </div>

            {onInjectTestLoss && (
              <button
                onClick={handleSimulateLoss}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold border border-slate-700 whitespace-nowrap transition"
              >
                Simulate Link Congestion
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3">
            {suggestions.map((suggestion) => {
              const srcNode = nodes.find((n) => n.id === suggestion.sourceNodeId);
              const dstNode = nodes.find((n) => n.id === suggestion.targetNodeId);
              const link = links.find((l) => l.id === suggestion.linkId);
              const isApplied = link?.isRebalanced;

              return (
                <div
                  key={suggestion.linkId}
                  id={`rebalance-card-${suggestion.linkId}`}
                  className={`p-4 rounded-xl border transition-all ${
                    isApplied
                      ? 'bg-[#070B12]/80 border-slate-800 opacity-90'
                      : suggestion.severity === 'CRITICAL'
                      ? 'bg-[#0F172A] border-amber-500/50 shadow-lg shadow-amber-500/5'
                      : 'bg-[#0F172A] border-slate-700/80'
                  }`}
                >
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    {/* Link Identity & Endpoints */}
                    <div className="flex items-start gap-3">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border mt-0.5 ${
                          isApplied
                            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                            : suggestion.severity === 'CRITICAL'
                            ? 'bg-rose-500/10 border-rose-500/30 text-rose-400'
                            : 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                        }`}
                      >
                        {isApplied ? (
                          <CheckCircle className="w-4 h-4" />
                        ) : (
                          <AlertTriangle className="w-4 h-4" />
                        )}
                      </div>

                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-white font-bold text-sm">
                            {srcNode?.name || suggestion.sourceNodeId}
                          </span>
                          <ArrowRight className="w-3.5 h-3.5 text-slate-500" />
                          <span className="text-white font-bold text-sm">
                            {dstNode?.name || suggestion.targetNodeId}
                          </span>
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-slate-800 text-cyan-300 border border-slate-700">
                            {link?.protocol || 'Babel 802.11s'}
                          </span>
                          {isApplied && (
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold font-mono bg-emerald-500/20 text-emerald-400 border border-emerald-500/40">
                              REBALANCED
                            </span>
                          )}
                        </div>

                        {/* Loss & Breach Metrics */}
                        <div className="flex items-center gap-3 mt-1 text-xs font-mono">
                          <span className="text-rose-400 font-bold">
                            Observed Loss: {suggestion.currentLossPercent.toFixed(2)}%
                          </span>
                          <span className="text-slate-500">·</span>
                          <span className="text-slate-400">
                            Threshold: {suggestion.thresholdPercent.toFixed(2)}%
                          </span>
                          <span className="text-slate-500">·</span>
                          <span className="text-amber-400">
                            +{((suggestion.currentLossPercent / suggestion.thresholdPercent - 1) * 100).toFixed(0)}% Over Tolerance
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Metric Adjustment Numbers & Action */}
                    <div className="flex items-center gap-3 flex-wrap lg:justify-end">
                      {/* Metric Comparison Badge */}
                      <div className="flex items-center gap-2 p-2 rounded-lg bg-[#070B12] border border-slate-800 font-mono text-xs">
                        <div className="text-right">
                          <div className="text-[10px] text-slate-500 uppercase">Current Babel Cost</div>
                          <div className="text-slate-300 font-bold">{suggestion.currentCost}</div>
                        </div>

                        <ArrowRight className="w-3.5 h-3.5 text-cyan-400" />

                        <div>
                          <div className="text-[10px] text-cyan-400 uppercase">Suggested Metric</div>
                          <div className="text-cyan-300 font-bold flex items-center gap-1">
                            <span>{suggestion.suggestedCost}</span>
                            <span className="text-[10px] text-amber-400">(+{suggestion.costDelta})</span>
                          </div>
                        </div>
                      </div>

                      {/* Apply / Revert Button */}
                      {!isApplied ? (
                        <button
                          id={`apply-rebalance-btn-${suggestion.linkId}`}
                          onClick={() => handleApply(suggestion)}
                          className="px-3.5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 active:scale-95 text-[#070B12] text-xs font-bold transition shadow-md shadow-cyan-500/20 flex items-center gap-1.5"
                        >
                          <Zap className="w-3.5 h-3.5" />
                          <span>APPLY ADJUSTMENT</span>
                        </button>
                      ) : (
                        <button
                          id={`revert-rebalance-btn-${suggestion.linkId}`}
                          onClick={() => {
                            onApplyRebalance(
                              suggestion.linkId,
                              link?.baseBabelCost || 96,
                              'Reverted to base factory cost'
                            );
                            playRadioChirp(680, 0.04);
                          }}
                          className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition border border-slate-700 flex items-center gap-1.5"
                        >
                          <RotateCcw className="w-3 h-3 text-slate-400" />
                          <span>REVERT TO {link?.baseBabelCost || 96}</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Recommendation Details & Rationale */}
                  <div className="mt-3 pt-3 border-t border-slate-800/80 flex flex-col md:flex-row md:items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 text-slate-400 font-mono">
                      <TrendingDown className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span>
                        <strong className="text-slate-300">Reroute: </strong>
                        {suggestion.alternatePath}
                      </span>
                    </div>

                    <div className="text-[11px] font-mono text-emerald-400">
                      Projected Loss Mitigation: ~{suggestion.projectedLossReduction}
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-400 mt-2 bg-[#070B12] p-2.5 rounded-lg border border-slate-800/60 leading-relaxed">
                    <strong className="text-cyan-400 font-mono">Algorithmic Rationale: </strong>
                    {suggestion.rationale}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
