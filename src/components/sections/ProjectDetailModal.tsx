'use client';
import { motion, AnimatePresence } from 'framer-motion';
import { ProjectWithMedia } from '@/types';
import Image from 'next/image';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Button } from '@/components/common/Button';
import { useTranslation } from '@/lib/i18n/useTranslation';
import { useAdvancedAccessibility } from '@/contexts/AccessibilityContext';

const SLIDESHOW_INTERVAL_MS = 4000;

interface ProjectDetailModalProps {
  project: ProjectWithMedia | null;
  onClose: () => void;
}

type ViewportFilter = 'all' | 'desktop' | 'mobile';

export const ProjectDetailModal = ({
  project,
  onClose,
}: ProjectDetailModalProps) => {
  const { t, locale } = useTranslation();
  const { state: a11yState } = useAdvancedAccessibility();
  const shouldAnimate =
    !a11yState.reducedMotion && !a11yState.reducedAnimations;

  const allMedia = useMemo(() => project?.media ?? [], [project]);
  const desktopCount = useMemo(
    () => allMedia.filter(item => item.viewport === 'desktop').length,
    [allMedia]
  );
  const mobileCount = useMemo(
    () => allMedia.filter(item => item.viewport === 'mobile').length,
    [allMedia]
  );

  const [viewportFilter, setViewportFilter] = useState<ViewportFilter>('all');
  const [activeImgIndex, setActiveImgIndex] = useState(0);
  const [prevProjectId, setPrevProjectId] = useState(project?.id);
  const [isImageLoading, setIsImageLoading] = useState(false);
  const [imageLoadError, setImageLoadError] = useState(false);
  const [isZoomed, setIsZoomed] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);

  const modalRef = useRef<HTMLDivElement>(null);
  const zoomCloseRef = useRef<HTMLButtonElement>(null);
  const thumbnailRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const touchStartXRef = useRef<number | null>(null);

  if (project?.id !== prevProjectId) {
    setPrevProjectId(project?.id);
    setViewportFilter('all');
    setActiveImgIndex(0);
    setIsZoomed(false);
    setIsPlaying(false);
    setImageLoadError(false);
    setIsImageLoading(Boolean(project?.media?.length));
  }

  const filteredMedia = useMemo(() => {
    if (viewportFilter === 'all') return allMedia;
    return allMedia.filter(item => item.viewport === viewportFilter);
  }, [allMedia, viewportFilter]);

  const safeIndex =
    filteredMedia.length > 0
      ? Math.min(activeImgIndex, filteredMedia.length - 1)
      : 0;
  const activeMedia = filteredMedia[safeIndex];
  const isSlideshowPlaying =
    Boolean(project) && isPlaying && filteredMedia.length > 1 && !isZoomed;

  const selectIndex = useCallback(
    (nextIndex: number) => {
      if (filteredMedia.length === 0) return;
      const normalized =
        ((nextIndex % filteredMedia.length) + filteredMedia.length) %
        filteredMedia.length;
      setIsPlaying(false);
      setActiveImgIndex(normalized);
      setImageLoadError(false);
      setIsImageLoading(true);
    },
    [filteredMedia.length]
  );

  const goPrev = useCallback(() => {
    selectIndex(safeIndex - 1);
  }, [safeIndex, selectIndex]);

  const goNext = useCallback(() => {
    selectIndex(safeIndex + 1);
  }, [safeIndex, selectIndex]);

  const handleFilterChange = (nextFilter: ViewportFilter) => {
    setIsPlaying(false);
    setViewportFilter(nextFilter);
    setActiveImgIndex(0);
    setImageLoadError(false);
    setIsImageLoading(true);
  };

  useEffect(() => {
    if (!isSlideshowPlaying) return;
    const intervalId = window.setInterval(() => {
      setActiveImgIndex(prev => (prev + 1) % filteredMedia.length);
      setImageLoadError(false);
    }, SLIDESHOW_INTERVAL_MS);

    return () => window.clearInterval(intervalId);
  }, [isSlideshowPlaying, filteredMedia.length]);

  useEffect(() => {
    const activeThumb = thumbnailRefs.current[safeIndex];
    if (activeThumb && typeof activeThumb.scrollIntoView === 'function') {
      activeThumb.scrollIntoView({
        behavior: shouldAnimate ? 'smooth' : 'auto',
        block: 'nearest',
        inline: 'center',
      });
    }
  }, [safeIndex, shouldAnimate, viewportFilter]);

  useEffect(() => {
    if (isZoomed) {
      zoomCloseRef.current?.focus();
    }
  }, [isZoomed]);

  useEffect(() => {
    if (!project) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    document.body.style.overflow = 'hidden';

    const focusTimer = requestAnimationFrame(() => {
      const container = modalRef.current;
      if (!container) return;
      const focusable = container.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      if (focusable.length > 0) {
        focusable[0].focus();
      } else {
        container.focus();
      }
    });

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isZoomed) {
          setIsZoomed(false);
        } else {
          onClose();
        }
        return;
      }

      if (filteredMedia.length > 1) {
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          goNext();
          return;
        }
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          goPrev();
          return;
        }
        if (e.key === 'Home') {
          e.preventDefault();
          selectIndex(0);
          return;
        }
        if (e.key === 'End') {
          e.preventDefault();
          selectIndex(filteredMedia.length - 1);
          return;
        }
      }

      if (e.key === 'Tab') {
        if (isZoomed) {
          e.preventDefault();
          zoomCloseRef.current?.focus();
          return;
        }
        if (modalRef.current) {
          const focusable = Array.from(
            modalRef.current.querySelectorAll<HTMLElement>(
              'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
            )
          );
          if (focusable.length === 0) {
            e.preventDefault();
            return;
          }
          const first = focusable[0];
          const last = focusable[focusable.length - 1];
          if (e.shiftKey) {
            if (
              document.activeElement === first ||
              document.activeElement === modalRef.current
            ) {
              e.preventDefault();
              last.focus();
            }
          } else if (document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      cancelAnimationFrame(focusTimer);
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
      previousFocus?.focus();
    };
  }, [
    project,
    onClose,
    isZoomed,
    filteredMedia.length,
    goNext,
    goPrev,
    selectIndex,
  ]);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartXRef.current === null || filteredMedia.length <= 1) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
    const deltaX = endX - touchStartXRef.current;
    touchStartXRef.current = null;

    if (deltaX <= -40) {
      goNext();
    } else if (deltaX >= 40) {
      goPrev();
    }
  };

  const hasBothViewports = desktopCount > 0 && mobileCount > 0;

  if (typeof document === 'undefined') {
    return null;
  }

  return createPortal(
    <AnimatePresence>
      {project && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6 md:p-8"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-title"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/80 backdrop-blur-md"
          />

          {/* Modal Container */}
          <motion.div
            ref={modalRef}
            tabIndex={-1}
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="relative w-full max-w-4xl max-h-[92vh] overflow-y-auto bg-[#0d1c30] border border-white/15 rounded-2xl shadow-2xl p-5 sm:p-6 md:p-8 z-10 custom-scrollbar text-white"
          >
            {/* Close Button */}
            <button
              type="button"
              onClick={onClose}
              className="absolute top-4 right-4 min-w-[44px] min-h-[44px] flex items-center justify-center text-gray-300 hover:text-white bg-white/5 hover:bg-white/15 rounded-full transition-colors focus-visible:ring-2 focus-visible:ring-amber-400 focus-visible:outline-none z-20 cursor-pointer"
              aria-label={t('projects.modal.close')}
            >
              <svg
                className="w-5 h-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>

            {/* Header */}
            <div className="mb-5 pr-12">
              <span className="inline-block px-3 py-1 text-xs font-semibold uppercase tracking-wider text-amber-300 bg-amber-400/10 border border-amber-400/20 rounded-full mb-2">
                {t('projects.modal.caseStudy')}
              </span>
              <h2
                id="modal-title"
                className="text-2xl md:text-3xl font-bold text-white"
              >
                {project.title[locale]}
              </h2>
            </div>

            {/* Viewport Filters & Counter */}
            {allMedia.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                {hasBothViewports ? (
                  <div
                    role="group"
                    aria-label={t('projects.modal.thumbnailsLabel')}
                    className="flex flex-wrap items-center gap-2"
                  >
                    {(
                      [
                        {
                          id: 'all',
                          label: t('projects.modal.filterAll', {
                            count: String(allMedia.length),
                          }),
                        },
                        {
                          id: 'desktop',
                          label: t('projects.modal.filterDesktop', {
                            count: String(desktopCount),
                          }),
                        },
                        {
                          id: 'mobile',
                          label: t('projects.modal.filterMobile', {
                            count: String(mobileCount),
                          }),
                        },
                      ] as const
                    ).map(tab => (
                      <button
                        key={tab.id}
                        type="button"
                        aria-pressed={viewportFilter === tab.id}
                        onClick={() => handleFilterChange(tab.id)}
                        className={`px-3.5 py-2 min-h-[44px] text-xs sm:text-sm font-medium rounded-full border transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-amber-400 focus:outline-none ${
                          viewportFilter === tab.id
                            ? 'bg-amber-400/20 text-amber-300 border-amber-400/50'
                            : 'bg-white/5 text-gray-200 border-white/10 hover:bg-white/10'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                ) : (
                  <div />
                )}

                <div className="flex items-center gap-2 ml-auto">
                  {filteredMedia.length > 1 && (
                    <button
                      type="button"
                      aria-pressed={isSlideshowPlaying}
                      aria-label={
                        isSlideshowPlaying
                          ? t('projects.modal.pauseSlideshow')
                          : t('projects.modal.playSlideshow')
                      }
                      onClick={() => setIsPlaying(prev => !prev)}
                      className={`inline-flex items-center gap-1.5 min-w-[44px] min-h-[44px] px-3.5 py-2 text-xs sm:text-sm font-medium rounded-full border transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-amber-400 focus:outline-none ${
                        isSlideshowPlaying
                          ? 'bg-amber-400/20 text-amber-300 border-amber-400/50'
                          : 'bg-white/5 text-gray-200 border-white/10 hover:bg-white/10'
                      }`}
                    >
                      {isSlideshowPlaying ? (
                        <svg
                          className="w-3.5 h-3.5 shrink-0"
                          viewBox="0 0 24 24"
                          fill="currentColor"
                          aria-hidden="true"
                        >
                          <path d="M6 5h4v14H6V5zm8 0h4v14h-4V5z" />
                        </svg>
                      ) : (
                        <svg
                          className="w-3.5 h-3.5 shrink-0"
                          viewBox="0 0 24 24"
                          fill="currentColor"
                          aria-hidden="true"
                        >
                          <path d="M8 5v14l11-7-11-7z" />
                        </svg>
                      )}
                      <span>
                        {isSlideshowPlaying
                          ? t('projects.modal.pauseLabel')
                          : t('projects.modal.playLabel')}
                      </span>
                    </button>
                  )}

                  {filteredMedia.length > 0 && (
                    <span
                      aria-live="polite"
                      className="px-3 py-1.5 text-xs font-mono text-amber-300 bg-slate-950/70 border border-white/10 rounded-full"
                    >
                      {t('projects.modal.imageCounter', {
                        current: String(safeIndex + 1),
                        total: String(filteredMedia.length),
                      })}
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* Stage Preview */}
            <div
              className="relative w-full h-[260px] sm:h-[360px] md:h-[420px] rounded-xl overflow-hidden mb-3 border border-white/10 shadow-lg bg-slate-950/90 flex items-center justify-center"
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
            >
              {activeMedia && !imageLoadError ? (
                <>
                  {isImageLoading && (
                    <div
                      data-testid="gallery-skeleton"
                      aria-hidden="true"
                      className="absolute inset-0 bg-slate-800/70 animate-pulse z-10"
                    />
                  )}
                  <div
                    className={`relative h-full w-full flex items-center justify-center ${
                      activeMedia.viewport === 'mobile'
                        ? 'max-w-[280px] sm:max-w-[320px] mx-auto py-2'
                        : 'p-1'
                    }`}
                  >
                    <Image
                      key={activeMedia.url}
                      src={activeMedia.url}
                      alt={activeMedia.alt[locale]}
                      fill
                      className="object-contain"
                      sizes="(max-width: 768px) 100vw, 880px"
                      onLoad={() => setIsImageLoading(false)}
                      onError={() => {
                        setIsImageLoading(false);
                        setImageLoadError(true);
                      }}
                    />
                  </div>
                </>
              ) : (
                <div className="px-6 text-center text-sm text-gray-300">
                  {t('projects.modal.emptyGallery')}
                </div>
              )}

              {/* Navigation & Zoom Buttons (>= 44x44px) */}
              {filteredMedia.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={goPrev}
                    className="absolute left-3 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full bg-black/70 hover:bg-amber-400 hover:text-black text-white transition-colors backdrop-blur-xs z-20 cursor-pointer focus-visible:ring-2 focus-visible:ring-amber-400 focus:outline-none"
                    aria-label={t('projects.modal.prevView')}
                  >
                    <svg
                      className="w-5 h-5"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      aria-hidden="true"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2.5}
                        d="M15 19l-7-7 7-7"
                      />
                    </svg>
                  </button>
                  <button
                    type="button"
                    onClick={goNext}
                    className="absolute right-3 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full bg-black/70 hover:bg-amber-400 hover:text-black text-white transition-colors backdrop-blur-xs z-20 cursor-pointer focus-visible:ring-2 focus-visible:ring-amber-400 focus:outline-none"
                    aria-label={t('projects.modal.nextView')}
                  >
                    <svg
                      className="w-5 h-5"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      aria-hidden="true"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2.5}
                        d="M9 5l7 7-7 7"
                      />
                    </svg>
                  </button>
                </>
              )}

              {activeMedia && !imageLoadError && (
                <button
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setIsZoomed(true);
                  }}
                  className="absolute bottom-3 right-3 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full bg-black/70 hover:bg-amber-400 hover:text-black text-white transition-colors backdrop-blur-xs z-20 cursor-pointer focus-visible:ring-2 focus-visible:ring-amber-400 focus:outline-none"
                  aria-label={t('projects.modal.zoomIn')}
                >
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M21 21l-4.35-4.35M11 18a7 7 0 100-14 7 7 0 000 14zm0-10v6m-3-3h6"
                    />
                  </svg>
                </button>
              )}
            </div>

            {/* Active Caption */}
            {activeMedia && (
              <p className="text-xs sm:text-sm text-gray-300 mb-3 text-center">
                {activeMedia.caption[locale]}
              </p>
            )}

            {/* Horizontal Scrollable Thumbnail Strip */}
            {filteredMedia.length > 1 && (
              <div
                role="region"
                aria-label={t('projects.modal.thumbnailsLabel')}
                className="flex items-center gap-2 overflow-x-auto pb-2 mb-6"
              >
                {filteredMedia.map((item, idx) => {
                  const isActive = idx === safeIndex;
                  return (
                    <button
                      key={item.key}
                      ref={el => {
                        thumbnailRefs.current[idx] = el;
                      }}
                      type="button"
                      onClick={() => selectIndex(idx)}
                      aria-current={isActive ? 'true' : undefined}
                      aria-label={t('projects.modal.viewThumbnailAria', {
                        index: String(idx + 1),
                        label: item.caption[locale],
                      })}
                      className={`shrink-0 relative w-20 h-14 min-h-[44px] rounded-lg overflow-hidden border-2 transition-all cursor-pointer focus-visible:ring-2 focus-visible:ring-amber-400 focus:outline-none ${
                        isActive
                          ? 'border-amber-400 ring-2 ring-amber-400/30'
                          : 'border-white/15 opacity-70 hover:opacity-100'
                      }`}
                    >
                      <Image
                        src={item.url}
                        alt=""
                        fill
                        loading="lazy"
                        sizes="80px"
                        className="object-cover"
                      />
                    </button>
                  );
                })}
              </div>
            )}

            {/* Description */}
            <div className="mb-6">
              <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-2">
                {t('projects.modal.overview')}
              </h3>
              <p className="text-gray-200 text-base leading-relaxed">
                {project.description[locale]}
              </p>
            </div>

            {/* Technical Architecture Details */}
            {project.architectureDetails && (
              <div className="mb-6 p-4 rounded-xl bg-white/[0.03] border border-amber-500/20">
                <h3 className="text-sm font-semibold text-amber-400 uppercase tracking-wider mb-2 flex items-center gap-2">
                  <svg
                    className="w-4 h-4 text-amber-400"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L5.6 15.12a2 2 0 01-1.022-.547l-1.07-1.07a2 2 0 010-2.828l1.07-1.07a2 2 0 011.022-.547l2.387-.477a6 6 0 003.86-.517l.318-.158a6 6 0 013.86-.517l2.387.477a2 2 0 011.022.547l1.07 1.07a2 2 0 010 2.828l-1.07 1.07z"
                    />
                  </svg>
                  {t('projects.modal.architecture')}
                </h3>
                <p className="text-gray-300 text-sm md:text-base leading-relaxed">
                  {project.architectureDetails[locale]}
                </p>
              </div>
            )}

            {/* Stack Technologies */}
            <div className="mb-8">
              <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-3">
                {t('projects.modal.keyTech')}
              </h3>
              <div className="flex flex-wrap gap-2">
                {project.technologies.map(tech => (
                  <span
                    key={tech.name}
                    className="px-3 py-1.5 text-xs md:text-sm rounded-full bg-white/5 border border-white/10 text-gray-200 flex items-center gap-2"
                  >
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: tech.color || '#F7AB0A' }}
                    />
                    {tech.name}
                  </span>
                ))}
              </div>
            </div>

            {/* Links / Action Buttons */}
            <div className="flex flex-wrap items-center justify-end gap-4 pt-4 border-t border-white/10">
              {project.github && (
                <Button
                  variant="ghost"
                  size="md"
                  shape="pill"
                  href={project.github}
                  target="_blank"
                  className="!text-gray-200 !border-white/25 hover:!border-amber-400 hover:!text-amber-300 min-h-[44px]"
                  ariaLabel={t('projects.modal.githubAria', {
                    title: project.title[locale],
                  })}
                >
                  {t('projects.modal.github')}
                </Button>
              )}
              {project.demo && (
                <Button
                  variant="primary"
                  size="md"
                  shape="pill"
                  href={project.demo}
                  target="_blank"
                  className="min-h-[44px]"
                  ariaLabel={t('projects.modal.demoAria', {
                    title: project.title[locale],
                  })}
                >
                  {t('projects.modal.demo')}
                </Button>
              )}
              {project.downloadArtifact && (
                <Button
                  variant="primary"
                  size="md"
                  shape="pill"
                  href={project.downloadArtifact.url}
                  target="_blank"
                  download={project.downloadArtifact.fileName}
                  className="min-h-[44px]"
                  ariaLabel={t('projects.modal.downloadApkAria', {
                    title: project.title[locale],
                  })}
                >
                  {t('projects.modal.downloadApk')}
                </Button>
              )}
            </div>
          </motion.div>

          {/* Zoom Lightbox Overlay */}
          {isZoomed && activeMedia && (
            <div
              role="dialog"
              aria-modal="true"
              aria-label={activeMedia.alt[locale]}
              className="fixed inset-0 z-[110] bg-black/95 flex flex-col items-center justify-center p-4 sm:p-8"
            >
              <div className="w-full max-w-6xl flex items-center justify-between mb-3">
                <span className="text-sm text-gray-200">
                  {activeMedia.caption[locale]} (
                  {t('projects.modal.imageCounter', {
                    current: String(safeIndex + 1),
                    total: String(filteredMedia.length),
                  })}
                  )
                </span>
                <button
                  ref={zoomCloseRef}
                  type="button"
                  onClick={() => setIsZoomed(false)}
                  className="min-w-[44px] min-h-[44px] px-4 rounded-full bg-white/10 hover:bg-amber-400 hover:text-black text-white text-sm font-medium transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-amber-400 focus:outline-none"
                  aria-label={t('projects.modal.zoomOut')}
                >
                  {t('projects.modal.zoomOut')}
                </button>
              </div>
              <div className="relative w-full max-w-6xl h-[75vh]">
                <Image
                  src={activeMedia.url}
                  alt={activeMedia.alt[locale]}
                  fill
                  className="object-contain"
                  sizes="100vw"
                />
              </div>
            </div>
          )}
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
};
