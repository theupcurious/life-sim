import { motion } from 'framer-motion';
import type { StoryNode } from '@/types/game';

interface FlowchartNodeProps {
  node: StoryNode;
  isActive: boolean;
  isVisited: boolean;
  isReachable: boolean;
  isReliveMode: boolean;
  untakenChoices?: number;
  onClick: () => void;
}

const FlowchartNode: React.FC<FlowchartNodeProps> = ({
  node,
  isActive,
  isVisited,
  isReachable,
  isReliveMode,
  untakenChoices = 0,
  onClick,
}) => {
  const getNodeShape = () => {
    const baseClasses = 'transition-all duration-300 cursor-pointer';

    switch (node.type) {
      case 'start':
      case 'end':
        return (
          <motion.div
            className={`relative flex h-16 w-16 items-center justify-center rounded-full border-2 backdrop-blur-md ${baseClasses} ${
              isActive
                ? 'border-amber-300 bg-amber-400/20 text-amber-200 shadow-[0_0_24px_rgba(251,191,36,0.5)]'
                : isVisited
                  ? 'border-cyan-400/70 bg-cyan-950/50 text-cyan-100 shadow-[0_0_14px_rgba(34,211,238,0.28)]'
                  : 'border-white/30 bg-zinc-900/60 text-zinc-400'
            }`}
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.95 }}
            onClick={onClick}
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.3 }}
          >
            <span className="font-mono-meta text-[10px] font-bold uppercase tracking-widest">
              {node.type === 'start' ? 'Birth' : 'End'}
            </span>
          </motion.div>
        );

      case 'decision':
        return (
          <motion.div
            className={`relative flex min-w-[118px] max-w-[146px] items-center justify-center rounded-xl border px-3 py-2.5 backdrop-blur-md ${baseClasses} ${
              isActive
                ? 'border-amber-300 bg-amber-400/20 text-white shadow-[0_0_26px_rgba(251,191,36,0.45)]'
                : isVisited
                  ? 'border-cyan-400/65 bg-slate-900/80 text-cyan-100 shadow-[0_0_16px_rgba(34,211,238,0.22)]'
                  : 'border-indigo-400/30 bg-zinc-950/75 text-zinc-400'
            }`}
            whileHover={{ scale: 1.06 }}
            whileTap={{ scale: 0.95 }}
            onClick={onClick}
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.3 }}
          >
            <div className="text-center">
              <div className="font-mono-meta text-[8px] uppercase tracking-[0.2em] text-amber-300/80">
                Crossroad · {node.age}
              </div>
              <div className="mt-0.5 text-[11px] font-semibold leading-tight">
                {node.title || 'Decision'}
              </div>
            </div>
          </motion.div>
        );

      case 'event':
      case 'milestone':
        return (
          <motion.div
            className={`relative min-w-[108px] max-w-[144px] rounded-xl border px-3 py-2 text-center backdrop-blur-md ${baseClasses} ${
              isActive
                ? 'border-amber-300 bg-amber-400/20 text-white shadow-[0_0_20px_rgba(251,191,36,0.45)]'
                : isVisited
                  ? node.type === 'milestone'
                    ? 'border-amber-400/60 bg-amber-950/45 text-amber-100 shadow-[0_0_16px_rgba(251,191,36,0.22)]'
                    : 'border-cyan-400/50 bg-cyan-950/45 text-cyan-100 shadow-[0_0_12px_rgba(34,211,238,0.18)]'
                  : 'border-zinc-700/70 bg-zinc-900/65 text-zinc-500'
            }`}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.97 }}
            onClick={onClick}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
          >
            <span className="text-[10px] font-medium uppercase tracking-wider">
              {node.title || (node.type === 'milestone' ? 'Milestone' : 'Event')}
            </span>
          </motion.div>
        );

      case 'time':
        return (
          <motion.div
            className={`relative flex h-12 w-12 items-center justify-center rounded-full border backdrop-blur-md ${baseClasses} ${
              isActive
                ? 'border-amber-300 bg-amber-400/20 text-white shadow-[0_0_18px_rgba(251,191,36,0.45)]'
                : isVisited
                  ? 'border-cyan-400/55 bg-cyan-950/45 text-cyan-200 shadow-[0_0_12px_rgba(34,211,238,0.2)]'
                  : 'border-zinc-700 bg-zinc-900/65 text-zinc-500'
            }`}
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.95 }}
            onClick={onClick}
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.3 }}
          >
            <span className="font-mono-meta text-[11px] font-bold">{node.year}</span>
          </motion.div>
        );

      default:
        return null;
    }
  };

  // In relive mode, show visited nodes as selectable
  const canClick = isReliveMode ? isVisited : isReachable || isActive;

  return (
    <div
      className={`group absolute transform -translate-x-1/2 -translate-y-1/2 ${
        canClick ? 'cursor-pointer' : 'cursor-default opacity-55'
      }`}
      style={{
        left: node.position.x,
        top: node.position.y,
        pointerEvents: canClick ? 'auto' : 'none',
      }}
    >
      {getNodeShape()}

      {/* Untaken choices badge for visited decision nodes */}
      {untakenChoices > 0 && (
        <span
          title={`${untakenChoices} unexplored ${untakenChoices === 1 ? 'choice' : 'choices'}`}
          className="font-mono-meta absolute -top-2 -right-2 z-30 flex h-5 min-w-5 items-center justify-center rounded-full border border-amber-300 bg-zinc-950 px-1 text-[9px] font-bold text-amber-300 shadow-[0_0_10px_rgba(251,191,36,0.45)]"
        >
          +{untakenChoices}
        </span>
      )}

      {/* Tooltip on hover */}
      {isVisited && (
        <div
          className="font-mono-meta absolute top-full left-1/2 transform -translate-x-1/2 mt-2 rounded-lg px-2.5 py-1
                     bg-zinc-950/95 border border-white/25 text-[10px] text-zinc-200 whitespace-nowrap z-50
                     pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity shadow-lg"
        >
          {node.year} · Age {node.age} · {node.title || node.type}
          {untakenChoices > 0 ? ` (${untakenChoices} untaken)` : ''}
        </div>
      )}
    </div>
  );
};

export default FlowchartNode;
