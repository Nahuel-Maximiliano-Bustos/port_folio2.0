import { motion, AnimatePresence } from 'framer-motion';
import { useState, useEffect } from 'react';
import { usePortfolio } from '../../../context/PortfolioContext';
import { Target, Layers, Code2, Zap } from 'lucide-react';

const DEFAULT_ABOUT = {
  title: "SOBRE",
  title_highlight: "MÍ",
  paragraphs: [
    "Más que escribir código, construyo soluciones. Entiendo el desarrollo de software como el puente directo entre los objetivos de negocio y un producto digital escalable.",
    "Combino pensamiento analítico, excelencia técnica y mentalidad de producto para diseñar ecosistemas digitales resilientes, interfaces de alto impacto y arquitecturas preparadas para el futuro."
  ],
  stats: [
    { value: "PRODUCTO", label: "VISIÓN ESTRATÉGICA", color: "neon-blue" },
    { value: "IMPACTO", label: "RESULTADOS MEDIBLES", color: "neon-purple" },
    { value: "ESCALAR", label: "ARQUITECTURAS ROBUSTAS", color: "neon-green" },
    { value: "CALIDAD", label: "CLEAN CODE", color: "neon-blue" }
  ]
};

const COLOR_ORDER = ['neon-blue', 'neon-purple', 'neon-green', 'neon-blue'];

const COLOR_STYLES = {
  'neon-blue': {
    glowBg: 'bg-neon-blue/5',
    text: 'text-neon-blue',
    pillBg: 'bg-neon-blue',
    iconClass: 'text-neon-blue drop-shadow-[0_0_15px_rgba(0,243,255,0.5)]',
  },
  'neon-purple': {
    glowBg: 'bg-neon-purple/5',
    text: 'text-neon-purple',
    pillBg: 'bg-neon-purple',
    iconClass: 'text-neon-purple drop-shadow-[0_0_15px_rgba(188,19,254,0.5)]',
  },
  'neon-green': {
    glowBg: 'bg-neon-green/5',
    text: 'text-neon-green',
    pillBg: 'bg-neon-green',
    iconClass: 'text-neon-green drop-shadow-[0_0_15px_rgba(57,255,20,0.5)]',
  },
};

const STAT_ICONS = [Target, Zap, Layers, Code2];

export default function About() {
  const { content } = usePortfolio();
  const [currentIndex, setCurrentIndex] = useState(0);

  const cmsData = content.about?.data && typeof content.about.data === 'object' ? content.about.data : {};
  const aboutData = {
    title: cmsData.title || DEFAULT_ABOUT.title,
    title_highlight: cmsData.title_highlight || DEFAULT_ABOUT.title_highlight,
    paragraphs: Array.isArray(cmsData.paragraphs) && cmsData.paragraphs.length > 0
      ? cmsData.paragraphs
      : DEFAULT_ABOUT.paragraphs,
    stats: Array.isArray(cmsData.stats) && cmsData.stats.length > 0
      ? cmsData.stats
      : DEFAULT_ABOUT.stats,
  };

  const statsLength = aboutData.stats.length;

  useEffect(() => {
    if (statsLength <= 1) return undefined;
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % statsLength);
    }, 2000);
    return () => clearInterval(timer);
  }, [statsLength]);

  const safeIndex = statsLength > 0 ? currentIndex % statsLength : 0;
  const activeStat = aboutData.stats[safeIndex];
  const colorKey = COLOR_STYLES[activeStat?.color] ? activeStat.color : COLOR_ORDER[safeIndex % COLOR_ORDER.length];
  const palette = COLOR_STYLES[colorKey];
  const ActiveIcon = STAT_ICONS[safeIndex % STAT_ICONS.length];

  return (
    <section id="sobre-mi" className="py-24 relative overflow-hidden">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <motion.div 
          animate={{ y: [0, -20, 0], opacity: [0.3, 0.6, 0.3] }} 
          transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
          className="absolute top-20 left-10 w-32 h-32 bg-neon-blue/10 rounded-full blur-[50px]"
        />
        <motion.div 
          animate={{ y: [0, 20, 0], opacity: [0.2, 0.5, 0.2] }} 
          transition={{ duration: 5, repeat: Infinity, ease: "easeInOut", delay: 1 }}
          className="absolute bottom-20 right-10 w-40 h-40 bg-neon-purple/10 rounded-full blur-[60px]"
        />
      </div>

      <div className="container mx-auto px-6 max-w-[90rem] relative z-10">
        <div className="text-center mb-16">
          <motion.h2 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-3xl md:text-5xl font-bold mb-4"
          >
            {aboutData.title} <span className="text-transparent bg-clip-text bg-gradient-to-r from-neon-blue to-neon-purple text-glow">{aboutData.title_highlight}</span>
          </motion.h2>
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
            className="text-gray-400 max-w-2xl mx-auto mb-10 space-y-4"
          >
            {aboutData.paragraphs.map((p, idx) => (
              <p key={idx}>{p}</p>
            ))}
          </motion.div>
        </div>
        
        {/* RULETA FUTURISTA (VALORES CLAVE) */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          className="mt-8 relative max-w-3xl mx-auto"
        >
          {/* Cybernetic Container */}
          <div className="relative w-full h-64 md:h-72 rounded-[40px] glass border border-white/10 overflow-hidden flex flex-col items-center justify-center p-8 shadow-[0_0_50px_rgba(0,0,0,0.5)]">
            
            {/* Dynamic Background Glow based on current active item */}
            <div className={`absolute inset-0 ${palette.glowBg} transition-colors duration-1000`}></div>
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-white/5 rounded-full blur-[60px] mix-blend-overlay pointer-events-none"></div>

            {/* Target Reticle Accents */}
            <div className="absolute top-4 left-4 w-8 h-8 border-t-2 border-l-2 border-white/20 rounded-tl-xl"></div>
            <div className="absolute top-4 right-4 w-8 h-8 border-t-2 border-r-2 border-white/20 rounded-tr-xl"></div>
            <div className="absolute bottom-4 left-4 w-8 h-8 border-b-2 border-l-2 border-white/20 rounded-bl-xl"></div>
            <div className="absolute bottom-4 right-4 w-8 h-8 border-b-2 border-r-2 border-white/20 rounded-br-xl"></div>
            
            {/* Roulette Animation */}
            <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
              <AnimatePresence mode="popLayout">
                <motion.div
                  key={safeIndex}
                  initial={{ y: 80, opacity: 0, scale: 0.8, rotateX: -45 }}
                  animate={{ y: 0, opacity: 1, scale: 1, rotateX: 0 }}
                  exit={{ y: -80, opacity: 0, scale: 0.8, rotateX: 45 }}
                  transition={{ duration: 0.4, type: "spring", bounce: 0.4 }}
                  className="absolute inset-0 flex flex-col items-center justify-center text-center origin-center"
                  style={{ perspective: "1000px" }}
                >
                  <div className="mb-6 p-4 rounded-full bg-white/5 border border-white/10 shadow-inner backdrop-blur-md">
                    <ActiveIcon size={40} className={palette.iconClass} />
                  </div>
                  <h4 className="text-4xl md:text-6xl font-black text-transparent bg-clip-text bg-gradient-to-b from-white to-gray-500 tracking-tighter mb-4 drop-shadow-xl">
                    {activeStat.value}
                  </h4>
                  <p className={`text-xs md:text-sm font-bold tracking-[0.4em] uppercase ${palette.text} drop-shadow-[0_0_8px_currentColor]`}>
                    {activeStat.label}
                  </p>
                </motion.div>
              </AnimatePresence>
            </div>
            
            {/* Progress / Status Indicators */}
            <div className="absolute bottom-6 flex gap-3 z-10">
              {aboutData.stats.map((_, i) => (
                <div 
                  key={i} 
                  onClick={() => setCurrentIndex(i)}
                  className={`cursor-pointer rounded-full transition-all duration-500 ${i === safeIndex ? `h-2 w-12 ${palette.pillBg} shadow-[0_0_15px_currentColor]` : 'h-2 w-2 bg-white/20 hover:bg-white/40'}`} 
                />
              ))}
            </div>

          </div>
        </motion.div>
        
      </div>
    </section>
  );
}
