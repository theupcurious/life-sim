import { useRef, useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import FlowchartNode from './FlowchartNode';
import ConnectionLines from './ConnectionLines';
import type { StoryNode } from '@/types/game';

interface FlowchartProps {
  nodes: StoryNode[];
  connections: { from: string; to: string }[];
  currentNodeId: string;
  visitedNodes: Set<string>;
  exploredChoices?: Record<string, string[]>;
  isReliveMode: boolean;
  onNodeClick: (nodeId: string) => void;
}

// Deterministic constellation stars (no Math.random inside render)
const CONSTELLATION_STARS = Array.from({ length: 46 }, (_, i) => ({
  id: i,
  left: ((i * 73 + 19) % 96) + 2,
  top: ((i * 41 + 11) % 94) + 3,
  size: (i % 3) + 1,
  opacity: 0.15 + ((i * 17) % 40) / 100,
}));

const ERA_BUCKETS = [
  { key: 'childhood', label: 'Dawn & Childhood', minAge: 0, maxAge: 12 },
  { key: 'youth', label: 'Youth & Crossroads', minAge: 13, maxAge: 23 },
  { key: 'prime', label: 'Early Adulthood', minAge: 24, maxAge: 39 },
  { key: 'midlife', label: 'Midlife & Legacy', minAge: 40, maxAge: 59 },
  { key: 'twilight', label: 'Twilight Horizon', minAge: 60, maxAge: 120 },
];

const Flowchart: React.FC<FlowchartProps> = ({
  nodes,
  connections,
  currentNodeId,
  visitedNodes,
  exploredChoices = {},
  isReliveMode,
  onNodeClick,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const lastTouchDistance = useRef<number | null>(null);

  // Auto-center on current node when it changes
  useEffect(() => {
    if (!containerRef.current) return;

    const currentNode = nodes.find(n => n.id === currentNodeId);
    if (!currentNode) return;

    const container = containerRef.current;
    const containerRect = container.getBoundingClientRect();

    const centerX = containerRect.width / 2;
    const centerY = containerRect.height / 2;

    setPosition({
      x: centerX - currentNode.position.x * scale,
      y: centerY - currentNode.position.y * scale,
    });
  }, [currentNodeId, nodes, scale]);

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? 0.9 : 1.1;
    setScale(prev => Math.max(0.5, Math.min(2, prev * delta)));
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.target === containerRef.current || (e.target as HTMLElement).tagName === 'svg') {
      setIsDragging(true);
      setDragStart({ x: e.clientX - position.x, y: e.clientY - position.y });
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    setPosition({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y,
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      const touch = e.touches[0];
      setIsDragging(true);
      setDragStart({ x: touch.clientX - position.x, y: touch.clientY - position.y });
      lastTouchDistance.current = null;
    } else if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      lastTouchDistance.current = Math.hypot(dx, dy);
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    e.preventDefault();
    if (e.touches.length === 1 && isDragging) {
      const touch = e.touches[0];
      setPosition({
        x: touch.clientX - dragStart.x,
        y: touch.clientY - dragStart.y,
      });
    } else if (e.touches.length === 2 && lastTouchDistance.current !== null) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      const ratio = dist / lastTouchDistance.current;
      setScale(prev => Math.max(0.5, Math.min(2, prev * ratio)));
      lastTouchDistance.current = dist;
    }
  };

  const handleTouchEnd = () => {
    setIsDragging(false);
    lastTouchDistance.current = null;
  };

  const handleZoomIn = () => {
    setScale(prev => Math.min(2, prev * 1.2));
  };

  const handleZoomOut = () => {
    setScale(prev => Math.max(0.5, prev / 1.2));
  };

  const handleResetView = () => {
    setScale(1);
    const currentNode = nodes.find(n => n.id === currentNodeId);
    if (currentNode && containerRef.current) {
      const containerRect = containerRef.current.getBoundingClientRect();
      setPosition({
        x: containerRect.width / 2 - currentNode.position.x,
        y: containerRect.height / 2 - currentNode.position.y,
      });
    }
  };

  const currentNode = nodes.find(n => n.id === currentNodeId);
  const currentNodeRequiresChoice = currentNode?.type === 'decision';

  const isNodeReachable = (nodeId: string) => {
    if (!isReliveMode && currentNodeRequiresChoice) {
      return false;
    }
    return connections.some(
      conn => conn.from === currentNodeId && conn.to === nodeId
    );
  };

  const maxY = Math.max(...nodes.map(n => n.position.y), 0) + 220;

  const eraBands = useMemo(() => {
    return ERA_BUCKETS.map((bucket) => {
      const matched = nodes.filter(
        (n) => n.age >= bucket.minAge && n.age <= bucket.maxAge
      );
      if (matched.length === 0) return null;
      const ys = matched.map((n) => n.position.y);
      const top = Math.min(...ys) - 48;
      const bottom = Math.max(...ys) + 56;
      return {
        ...bucket,
        top,
        height: Math.max(96, bottom - top),
      };
    }).filter((b): b is NonNullable<typeof b> => Boolean(b));
  }, [nodes]);

  const getUntakenChoicesCount = (node: StoryNode): number => {
    if (node.type !== 'decision' || !node.choices?.length || !visitedNodes.has(node.id)) {
      return 0;
    }
    const tried = new Set(exploredChoices[node.id] ?? []);
    return node.choices.filter((c) => !tried.has(c.id)).length;
  };

  const totalUntakenBranches = nodes.reduce((sum, n) => sum + getUntakenChoicesCount(n), 0);

  return (
    <div className="relative w-full h-full overflow-hidden bg-gradient-to-b from-slate-950/90 via-zinc-950/90 to-black">
      {/* Subtle constellation starfield */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {CONSTELLATION_STARS.map((star) => (
          <div
            key={star.id}
            className="absolute rounded-full bg-amber-100"
            style={{
              left: `${star.left}%`,
              top: `${star.top}%`,
              width: `${star.size}px`,
              height: `${star.size}px`,
              opacity: star.opacity,
            }}
          />
        ))}
      </div>

      {/* Exploration HUD */}
      <div className="font-mono-meta absolute top-4 right-4 z-20 flex flex-col items-end gap-1 rounded-xl border border-white/15 bg-black/75 backdrop-blur-md px-3.5 py-2 text-[10px] uppercase tracking-[0.18em]">
        <div className="text-zinc-300">
          Stars Lit <span className="text-amber-400 font-bold">{visitedNodes.size}</span> / {nodes.length}
        </div>
        {totalUntakenBranches > 0 && (
          <div className="text-amber-300/90">
            {totalUntakenBranches} parallel {totalUntakenBranches === 1 ? 'thread' : 'threads'}
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="absolute top-4 left-4 z-20 flex flex-col gap-1.5">
        <button
          onClick={handleZoomIn}
          className="w-9 h-9 rounded-lg border border-white/25 bg-black/75 backdrop-blur-md text-white
                     hover:bg-amber-400/20 hover:border-amber-400 transition-all"
        >
          +
        </button>
        <button
          onClick={handleZoomOut}
          className="w-9 h-9 rounded-lg border border-white/25 bg-black/75 backdrop-blur-md text-white
                     hover:bg-amber-400/20 hover:border-amber-400 transition-all"
        >
          -
        </button>
        <button
          onClick={handleResetView}
          className="w-9 h-9 rounded-lg border border-white/25 bg-black/75 backdrop-blur-md text-white
                     hover:bg-amber-400/20 hover:border-amber-400 transition-all text-xs"
        >
          ⌖
        </button>
      </div>

      {/* Scale indicator */}
      <div className="font-mono-meta absolute bottom-4 left-4 z-20 rounded-md bg-black/60 px-2 py-1 text-[10px] text-white/50">
        {Math.round(scale * 100)}%
      </div>

      {/* Flowchart container */}
      <div
        ref={containerRef}
        className={`relative z-10 w-full h-full ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <motion.div
          className="relative"
          style={{
            width: 800,
            height: maxY,
            transform: `translate(${position.x}px, ${position.y}px) scale(${scale})`,
            transformOrigin: '0 0',
          }}
          transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        >
          {/* Faint Decade / Era Constellation Bands */}
          {eraBands.map((band) => (
            <div
              key={band.key}
              className="pointer-events-none absolute left-4 right-4 rounded-2xl border-t border-white/[0.06] bg-gradient-to-b from-white/[0.02] to-transparent"
              style={{ top: band.top, height: band.height }}
            >
              <span className="font-mono-meta inline-block px-3 py-1.5 text-[9px] uppercase tracking-[0.24em] text-zinc-600">
                {band.label}
              </span>
            </div>
          ))}

          {/* Connection lines */}
          <ConnectionLines
            nodes={nodes}
            connections={connections}
            visitedNodes={visitedNodes}
          />

          {/* Nodes */}
          {nodes.map((node) => (
            <FlowchartNode
              key={node.id}
              node={node}
              isActive={node.id === currentNodeId}
              isVisited={visitedNodes.has(node.id)}
              isReachable={isNodeReachable(node.id)}
              isReliveMode={isReliveMode}
              untakenChoices={getUntakenChoicesCount(node)}
              onClick={() => {
                if (isReliveMode && visitedNodes.has(node.id)) {
                  onNodeClick(node.id);
                } else if (isNodeReachable(node.id)) {
                  onNodeClick(node.id);
                }
              }}
            />
          ))}
        </motion.div>
      </div>

      {/* Relive mode indicator */}
      {isReliveMode && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="absolute top-4 left-1/2 transform -translate-x-1/2 z-20 rounded-xl
                     px-5 py-2.5 border border-cyan-400/70 bg-black/90 backdrop-blur-md text-center shadow-[0_0_24px_rgba(34,211,238,0.25)]"
        >
          <div className="text-cyan-300 uppercase tracking-widest text-xs font-bold">
            Where to Relive?
          </div>
          <div className="text-[10px] text-zinc-400 tracking-wide mt-0.5">
            Tap any lit star to rewind stats, bonds &amp; choices
          </div>
        </motion.div>
      )}
    </div>
  );
};

export default Flowchart;
