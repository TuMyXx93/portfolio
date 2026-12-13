'use client';
import { motion } from 'framer-motion';
import { ConcentricCircles } from './ConcentricCircles';
import { ProfileImage } from './ProfileImage';
import { HorizontalNavigation } from './HorizontalNavigation';
import { useTranslation } from '@/lib/i18n/useTranslation';
import { useAdvancedAccessibility } from '@/contexts/AccessibilityContext';
import { TypewriterEffect } from '@/components/common/TypewriterEffect';
import { LanguageSelector } from '@/components/common/LanguageSelector';
import Image from 'next/image';

export const CircularHero = () => {
  const { t } = useTranslation();
  const { state } = useAdvancedAccessibility();

  // Respetar preferencias de reducción de movimiento
  const shouldAnimate = !state.reducedMotion && !state.reducedAnimations;

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        duration: 0.8,
        staggerChildren: 0.2,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 30 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.8, ease: 'easeOut' as const },
    },
  };

  return (
    <section
      id="home"
      className="relative min-h-[100dvh] flex items-center justify-center overflow-hidden section-hero"
    >
      {/* Logo en la esquina superior sin retraso inicial de opacidad para proteger LCP */}
      <motion.div
        initial={false}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.4, ease: 'easeOut' as const }}
        className="absolute top-4 sm:top-6 md:top-8 left-4 sm:left-6 md:left-8 z-30 group"
      >
        <div className="absolute -inset-2 bg-amber-400/10 rounded-2xl blur-lg opacity-60 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
        <Image
          src="/images/logo.png"
          alt="Tumidev Logo"
          width={200}
          height={200}
          className="relative z-10 object-contain w-auto h-16 sm:h-20 md:h-24 hover:scale-105 transition-transform duration-200"
          loading="eager"
          fetchPriority="high"
        />
      </motion.div>

      {/* Selector de idioma en esquina superior derecha */}
      <div className="absolute top-4 sm:top-6 md:top-8 right-4 sm:right-6 md:right-8 z-30">
        <LanguageSelector />
      </div>

      {/* Círculos Concéntricos de Fondo */}
      <ConcentricCircles />

      {/* Imagen de Perfil - Centrada en los círculos */}
      <ProfileImage />

      {/* Contenido Central - Texto arriba, navegación abajo */}
      <div className="relative z-20 flex flex-col items-center justify-between min-h-[100dvh] py-[15vh] landscape:py-[10vh]">
        {/* TOP: Texto Principal con Typing Effect */}
        <div className="text-center hero-content max-w-4xl mx-auto px-4 mt-8">
          <div className="space-y-1 sm:space-y-2">
            <p
              suppressHydrationWarning
              className="text-xs sm:text-sm uppercase text-gray-300 tracking-[4px] sm:tracking-[8px] font-light"
            >
              {t('hero.subtitle')}
            </p>
            <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl xl:text-6xl font-light text-white leading-none">
              <TypewriterEffect
                phrases={[
                  t('hero.typewriter1'),
                  t('hero.typewriter2'),
                  t('hero.typewriter3'),
                ]}
              />
            </h1>
          </div>
        </div>

        {/* CENTER GAP for ProfileImage */}
        <div className="flex-grow pointer-events-none" />

        {/* BOTTOM: Navegación Horizontal */}
        <motion.div
          variants={shouldAnimate ? containerVariants : undefined}
          initial={shouldAnimate ? 'hidden' : undefined}
          animate={shouldAnimate ? 'visible' : { opacity: 1 }}
          className="text-center hero-content max-w-4xl mx-auto px-4"
        >
          <motion.div variants={shouldAnimate ? itemVariants : undefined}>
            <HorizontalNavigation />
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
};
