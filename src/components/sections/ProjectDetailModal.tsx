'use client';
import { motion, AnimatePresence } from 'framer-motion';
import { ProjectWithMedia } from '@/types';
import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/common/Button';
import { useTranslation } from '@/lib/i18n/useTranslation';

interface ProjectDetailModalProps {
  project: ProjectWithMedia | null;
  onClose: () => void;
}

export const ProjectDetailModal = ({
  project,
  onClose,
}: ProjectDetailModalProps) => {
  const { t, locale } = useTranslation();
  const imagesList = project?.media ?? [];
  const [activeImgIndex, setActiveImgIndex] = useState(0);
  const [prevProjectId, setPrevProjectId] = useState(project?.id);
  const modalRef = useRef<HTMLDivElement>(null);

  if (project?.id !== prevProjectId) {
    setPrevProjectId(project?.id);
    setActiveImgIndex(0);
  }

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
        onClose();
        return;
      }
      if (e.key === 'Tab' && modalRef.current) {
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
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      cancelAnimationFrame(focusTimer);
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
      previousFocus?.focus();
    };
  }, [project, onClose]);

  return (
    <AnimatePresence>
      {project && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 md:p-8"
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
            className="relative w-full max-w-3xl max-h-[90vh] overflow-y-auto bg-[#0d1c30] border border-white/15 rounded-2xl shadow-2xl p-6 md:p-8 z-10 custom-scrollbar text-white"
          >
            {/* Close Button */}
            <button
              onClick={onClose}
              className="absolute top-4 right-4 p-2 text-gray-400 hover:text-white bg-white/5 hover:bg-white/10 rounded-full transition-colors focus-visible:ring-2 focus-visible:ring-amber-400 focus-visible:outline-none z-20"
              aria-label={t('projects.modal.close')}
            >
              <svg
                className="w-5 h-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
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
            <div className="mb-6">
              <span className="inline-block px-3 py-1 text-xs font-semibold uppercase tracking-wider text-amber-400 bg-amber-400/10 border border-amber-400/20 rounded-full mb-2">
                {t('projects.modal.caseStudy')}
              </span>
              <h2
                id="modal-title"
                className="text-2xl md:text-3xl font-bold text-white"
              >
                {project.title[locale]}
              </h2>
            </div>

            {/* Image Preview / Slider */}
            <div className="relative w-full aspect-video rounded-xl overflow-hidden mb-6 border border-white/10 shadow-lg bg-slate-950/90 group">
              {imagesList.length > 0 && imagesList[activeImgIndex] ? (
                <AnimatePresence mode="popLayout">
                  <motion.div
                    key={imagesList[activeImgIndex].url}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.4 }}
                    className="absolute inset-0"
                  >
                    <Image
                      src={imagesList[activeImgIndex].url}
                      alt={imagesList[activeImgIndex].alt[locale]}
                      fill
                      className="object-contain"
                      sizes="(max-width: 768px) 100vw, 800px"
                    />
                  </motion.div>
                </AnimatePresence>
              ) : (
                <div className="absolute inset-0 flex items-center justify-center px-6 text-center text-sm text-gray-300">
                  {t('projects.modal.emptyGallery')}
                </div>
              )}

              {imagesList.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveImgIndex(
                        prev =>
                          (prev - 1 + imagesList.length) % imagesList.length
                      )
                    }
                    className="absolute left-3 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full bg-black/60 hover:bg-amber-400 hover:text-black text-white transition-colors backdrop-blur-xs z-20"
                    aria-label={t('projects.modal.prevView')}
                  >
                    <svg
                      className="w-4 h-4"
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
                    onClick={() =>
                      setActiveImgIndex(prev => (prev + 1) % imagesList.length)
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full bg-black/60 hover:bg-amber-400 hover:text-black text-white transition-colors backdrop-blur-xs z-20"
                    aria-label={t('projects.modal.nextView')}
                  >
                    <svg
                      className="w-4 h-4"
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
            </div>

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
                  className="!text-gray-200 !border-white/25 hover:!border-amber-400 hover:!text-amber-300"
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
                  ariaLabel={t('projects.modal.downloadApkAria', {
                    title: project.title[locale],
                  })}
                >
                  {t('projects.modal.downloadApk')}
                </Button>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
