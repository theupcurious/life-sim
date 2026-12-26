import { useEffect } from 'react';
import { motion } from 'framer-motion';

export interface ActCardPayload {
  id: string;
  actNumber: string;
  title: string;
  city: string;
  year: number;
  age: number;
  subtitle?: string;
}

interface ActTitleCardProps {
  card: ActCardPayload;
  onComplete: () => void;
}

const ActTitleCard: React.FC<ActTitleCardProps> = ({ card, onComplete }) => {
  useEffect(() => {
    const timer = window.setTimeout(onComplete, 1450);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter' || e.key === 'Escape') {
        onComplete();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
    };
  }, [card.id, onComplete]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.35 }}
      onClick={onComplete}
      className="fixed inset-0 z-50 flex cursor-pointer flex-col items-center justify-center bg-black/80 backdrop-blur-md select-none"
    >
      {/* Top & bottom cinema letterbox bars */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-12 bg-black" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-black" />

      {/* Warm golden anamorphic flare line */}
      <motion.div
        initial={{ scaleX: 0, opacity: 0 }}
        animate={{ scaleX: 1, opacity: 0.85 }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        className="pointer-events-none mb-6 h-px w-64 bg-gradient-to-r from-transparent via-amber-400 to-transparent"
      />

      <motion.p
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1, duration: 0.45 }}
        className="font-mono-meta text-xs font-bold uppercase tracking-[0.38em] text-amber-300/90"
      >
        {card.actNumber} · {card.city} · {card.year}
      </motion.p>

      <motion.h2
        initial={{ opacity: 0, scale: 0.94, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ delay: 0.18, duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="font-display mt-3 text-center text-4xl font-black tracking-wide text-white drop-shadow-[0_0_32px_rgba(251,191,36,0.35)] sm:text-6xl"
      >
        {card.title}
      </motion.h2>

      {card.subtitle && (
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.34, duration: 0.45 }}
          className="font-prose mt-3 text-base italic text-zinc-300/90 sm:text-lg"
        >
          {card.subtitle} · Age {card.age}
        </motion.p>
      )}

      <motion.div
        initial={{ scaleX: 0, opacity: 0 }}
        animate={{ scaleX: 1, opacity: 0.6 }}
        transition={{ delay: 0.25, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        className="pointer-events-none mt-6 h-px w-48 bg-gradient-to-r from-transparent via-white/50 to-transparent"
      />
    </motion.div>
  );
};

export default ActTitleCard;
