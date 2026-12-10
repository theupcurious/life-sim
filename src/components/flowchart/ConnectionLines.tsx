import { motion } from 'framer-motion';
import type { StoryNode } from '@/types/game';

interface ConnectionLinesProps {
  nodes: StoryNode[];
  connections: { from: string; to: string }[];
  visitedNodes: Set<string>;
}

const ConnectionLines: React.FC<ConnectionLinesProps> = ({
  nodes,
  connections,
  visitedNodes,
}) => {
  const getNodePosition = (nodeId: string) => {
    const node = nodes.find(n => n.id === nodeId);
    return node ? node.position : { x: 0, y: 0 };
  };

  const isConnectionActive = (from: string, to: string) => {
    return visitedNodes.has(from) && visitedNodes.has(to);
  };

  const isConnectionAlternative = (from: string, to: string) => {
    return visitedNodes.has(from) && !visitedNodes.has(to);
  };

  return (
    <svg className="absolute inset-0 w-full h-full pointer-events-none overflow-visible">
      <defs>
        <linearGradient id="constellation-taken" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#22d3ee" />
          <stop offset="55%" stopColor="#38bdf8" />
          <stop offset="100%" stopColor="#fbbf24" />
        </linearGradient>
        <marker id="arrow-taken" markerWidth="7" markerHeight="7" refX="6" refY="3" orient="auto" markerUnits="strokeWidth">
          <path d="M0,0 L0,6 L6,3 z" fill="#fbbf24" />
        </marker>
        <marker id="arrow-alternative" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto" markerUnits="strokeWidth">
          <path d="M0,0 L0,6 L5,3 z" fill="#818cf8" opacity="0.55" />
        </marker>
        <marker id="arrow-unexplored" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto" markerUnits="strokeWidth">
          <path d="M0,0 L0,6 L5,3 z" fill="#3f3f46" opacity="0.4" />
        </marker>
        <filter id="glow-constellation" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="3" result="coloredBlur" />
          <feMerge>
            <feMergeNode in="coloredBlur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {connections.map((conn, index) => {
        const fromPos = getNodePosition(conn.from);
        const toPos = getNodePosition(conn.to);
        const midY = (fromPos.y + toPos.y) / 2;
        const pathD = `M ${fromPos.x} ${fromPos.y} C ${fromPos.x} ${midY}, ${toPos.x} ${midY}, ${toPos.x} ${toPos.y}`;

        const isActive = isConnectionActive(conn.from, conn.to);
        const isAlternative = isConnectionAlternative(conn.from, conn.to);

        return (
          <motion.g
            key={`${conn.from}-${conn.to}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: Math.min(index * 0.03, 0.5), duration: 0.35 }}
          >
            {/* Soft aura underneath active Bezier arc */}
            {isActive && (
              <path
                d={pathD}
                fill="none"
                stroke="#22d3ee"
                strokeWidth={5}
                strokeOpacity={0.14}
                filter="url(#glow-constellation)"
              />
            )}

            {/* Main curved constellation path */}
            <path
              d={pathD}
              fill="none"
              stroke={
                isActive
                  ? 'url(#constellation-taken)'
                  : isAlternative
                    ? '#818cf8'
                    : '#27272a'
              }
              strokeWidth={isActive ? 2.2 : isAlternative ? 1.4 : 1}
              strokeDasharray={isAlternative ? '5,5' : 'none'}
              strokeOpacity={isActive ? 0.92 : isAlternative ? 0.42 : 0.3}
              markerEnd={
                isActive
                  ? 'url(#arrow-taken)'
                  : isAlternative
                    ? 'url(#arrow-alternative)'
                    : 'url(#arrow-unexplored)'
              }
            />

            {/* Animated traveling light bead along active Bezier path */}
            {isActive && (
              <circle r="2.6" fill="#fef08a" opacity="0.9">
                <animateMotion dur="2.8s" repeatCount="indefinite" path={pathD} />
              </circle>
            )}
          </motion.g>
        );
      })}
    </svg>
  );
};

export default ConnectionLines;
