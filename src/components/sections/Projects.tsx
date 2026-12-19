'use client';
import { motion, AnimatePresence } from 'framer-motion';
import { ProjectWithMedia } from '@/types';
import { PROJECTS } from '@/constants';
import Image from 'next/image';
import { useState } from 'react';
import { Section } from '@/components/common/Section';
import { Button } from '@/components/common/Button';
import { useTranslation } from '@/lib/i18n/useTranslation';
import { ProjectDetailModal } from './ProjectDetailModal';

interface ProjectCardProps {
  project: ProjectWithMedia;
  index: number;
  onOpenDetails: (project: ProjectWithMedia) => void;
}

const ProjectCard = ({ project, index, onOpenDetails }: ProjectCardProps) => {
  const { locale, t } = useTranslation();
  const title = project.title[locale];
  const description = project.description[locale];
  const coverMedia = project.media[0];
  const mediaCount = project.media.length;
  const viewsBadge =
    mediaCount === 1
      ? t('projects.viewCountSingle')
      : t('projects.viewsCount', { count: String(mediaCount) });

  return (
    <motion.article
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.3, delay: index * 0.05 }}
      className="group relative w-full mx-auto bg-slate-800/80 border border-white/10 hover:border-amber-400/40 focus-within:border-amber-400/60 focus-within:ring-2 focus-within:ring-amber-400/30 rounded-2xl p-5 transition-colors duration-200 hover:ring-1 hover:ring-amber-400/30 flex flex-col justify-between"
    >
      <div>
        <div className="relative w-full aspect-video rounded-xl overflow-hidden mb-4 border border-white/5 bg-slate-950/90">
          {coverMedia ? (
            <Image
              src={coverMedia.url}
              alt={coverMedia.alt[locale]}
              fill
              className="object-cover transition-transform duration-500 group-hover:scale-105"
              sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw"
            />
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-4 text-center bg-gradient-to-br from-slate-900 to-slate-950">
              <svg
                className="w-8 h-8 text-amber-400/60"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                />
              </svg>
              <span className="text-xs sm:text-sm text-gray-300">
                {t('projects.noPreview')}
              </span>
            </div>
          )}

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"
          />

          {mediaCount > 0 && (
            <span className="pointer-events-none absolute top-2.5 right-2.5 z-[2] px-2.5 py-1 text-xs font-medium rounded-full bg-slate-950/85 text-amber-300 border border-amber-400/30 backdrop-blur-sm">
              {viewsBadge}
            </span>
          )}
        </div>

        <h3 className="text-lg md:text-xl font-bold mb-2 text-[#F7AB0A] group-hover:text-amber-300 transition-colors">
          {title}
        </h3>
        <p className="text-gray-300 mb-4 line-clamp-3 text-sm md:text-base leading-relaxed">
          {description}
        </p>
      </div>

      <div className="space-y-3 pt-2 border-t border-white/5">
        <div className="flex flex-wrap gap-2">
          {project.technologies.map(tech => (
            <span
              key={tech.name}
              className="px-2.5 py-1 text-xs md:text-sm rounded-full bg-white/5 border border-white/10 text-gray-200 flex items-center gap-1.5"
            >
              <span
                className="w-1.5 h-1.5 rounded-full"
                style={{ backgroundColor: tech.color || '#F7AB0A' }}
              />
              {tech.name}
            </span>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-white/10">
          <button
            type="button"
            onClick={() => onOpenDetails(project)}
            aria-label={t('projects.openDetailsAria', { title })}
            className="static inline-flex items-center justify-center min-h-[44px] px-4 py-2 text-sm font-medium rounded-full bg-[#F7AB0A] text-black hover:bg-[#F7AB0A]/85 transition-colors duration-200 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900 after:content-[''] after:absolute after:inset-0 after:z-[1] after:rounded-2xl"
          >
            {t('projects.caseStudy')}
          </button>
          {project.demo && (
            <Button
              variant="overlayWhite"
              size="sm"
              shape="pill"
              href={project.demo}
              target="_blank"
              ariaLabel={t('projects.demoAria', { title })}
              className="relative z-10 min-h-[44px]"
            >
              {t('projects.demo')}
            </Button>
          )}
          {project.downloadArtifact && (
            <Button
              variant="overlayWhite"
              size="sm"
              shape="pill"
              href={project.downloadArtifact.url}
              target="_blank"
              download={project.downloadArtifact.fileName}
              ariaLabel={t('projects.downloadApkAria', { title })}
              className="relative z-10 min-h-[44px]"
            >
              {t('projects.downloadApk')}
            </Button>
          )}
          {project.github && (
            <Button
              variant="ghost"
              size="sm"
              shape="pill"
              href={project.github}
              target="_blank"
              ariaLabel={t('projects.githubAria', { title })}
              className="relative z-10 min-h-[44px] !text-gray-200 !border-white/20 hover:!border-amber-400 hover:!text-amber-300"
            >
              {t('projects.github')}
            </Button>
          )}
        </div>
      </div>
    </motion.article>
  );
};

interface ProjectsProps {
  projects?: ProjectWithMedia[];
}

export const Projects = ({ projects }: ProjectsProps) => {
  const { t, locale } = useTranslation();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeProject, setActiveProject] = useState<ProjectWithMedia | null>(
    null
  );

  const projectItems: ProjectWithMedia[] =
    projects ?? PROJECTS.map(p => ({ ...p, media: [] }));

  const allCategories = [
    { id: 'all', label: t('projects.categories.all') },
    { id: 'fullstack', label: t('projects.categories.fullstack') },
    { id: 'ai', label: t('projects.categories.ai') },
    { id: 'frontend', label: t('projects.categories.frontend') },
    { id: 'mobile', label: t('projects.categories.mobile') },
  ];

  const categories = allCategories.filter(
    cat => cat.id === 'all' || projectItems.some(p => p.category === cat.id)
  );

  const filteredProjects = projectItems.filter(project => {
    const matchesCategory =
      selectedCategory === 'all' || project.category === selectedCategory;
    const normalizedQuery = searchQuery.toLowerCase();
    const matchesSearch =
      project.title[locale].toLowerCase().includes(normalizedQuery) ||
      project.description[locale].toLowerCase().includes(normalizedQuery) ||
      project.technologies.some(tech =>
        tech.name.toLowerCase().includes(normalizedQuery)
      );
    return matchesCategory && matchesSearch;
  });

  return (
    <Section
      id="projects"
      title={t('projects.title')}
      className="py-16 md:py-20 lg:py-24 px-4"
    >
      {/* Controles de Filtro y Búsqueda */}
      <div className="max-w-7xl mx-auto mt-8 mb-10 flex flex-col md:flex-row items-center justify-between gap-4">
        <div
          role="group"
          aria-label={t('projects.title')}
          className="flex flex-wrap items-center justify-center gap-2"
        >
          {categories.map(cat => (
            <button
              key={cat.id}
              type="button"
              aria-pressed={selectedCategory === cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-4 py-2 min-h-[44px] text-sm font-medium rounded-full transition-all duration-200 border cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                selectedCategory === cat.id
                  ? 'bg-amber-400/20 text-amber-300 border-amber-400/50 shadow-[0_0_15px_rgba(247,171,10,0.2)]'
                  : 'bg-white/5 text-gray-300 border-white/10 hover:bg-white/10 hover:border-white/20'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <label htmlFor="projects-search" className="sr-only">
            {t('projects.searchLabel')}
          </label>
          <input
            id="projects-search"
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder={t('projects.searchPlaceholder')}
            aria-label={t('projects.searchLabel')}
            className="w-full min-h-[44px] px-4 py-2 pl-10 text-sm bg-white/5 border border-white/10 rounded-full text-white placeholder-gray-400 focus:outline-none focus:border-amber-400/50 focus:ring-2 focus:ring-amber-400/30 transition-colors"
          />
          <svg
            className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5 pointer-events-none"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            />
          </svg>
        </div>
      </div>

      {/* Grid de Proyectos Filtrados */}
      <motion.div
        layout
        className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 md:gap-8 max-w-7xl mx-auto"
      >
        <AnimatePresence mode="popLayout">
          {filteredProjects.map((project, index) => (
            <ProjectCard
              key={project.id}
              project={project}
              index={index}
              onOpenDetails={setActiveProject}
            />
          ))}
        </AnimatePresence>
      </motion.div>

      {filteredProjects.length === 0 && (
        <div
          role="status"
          aria-live="polite"
          className="text-center py-12 text-gray-300 text-base"
        >
          {t('projects.noResults')}
        </div>
      )}

      <ProjectDetailModal
        project={activeProject}
        onClose={() => setActiveProject(null)}
      />
    </Section>
  );
};
