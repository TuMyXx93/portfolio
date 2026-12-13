// Tipos base para la aplicación
export interface SectionProps {
  id: string;
  title: string;
  className?: string;
  children?: React.ReactNode;
}

export interface LocalizedText {
  es: string;
  en: string;
}

export type MediaViewport = 'desktop' | 'mobile';

export interface ProjectMediaAsset {
  key: string;
  url: string;
  fileName: string;
  viewport: MediaViewport;
  alt: LocalizedText;
  caption: LocalizedText;
  etag?: string;
}

export interface ProjectDownloadArtifact {
  key: string;
  url: string;
  fileName: string;
  sizeBytes?: number;
  extension: string;
}

export interface ProjectDefinition {
  id: number;
  slug: string;
  r2Prefix: string;
  title: LocalizedText;
  description: LocalizedText;
  architectureDetails?: LocalizedText;
  technologies: Technology[];
  github?: string;
  demo?: string;
  featured?: boolean;
  category: 'fullstack' | 'frontend' | 'backend' | 'ai' | 'mobile';
}

export interface ProjectWithMedia extends ProjectDefinition {
  media: ProjectMediaAsset[];
  downloadArtifact?: ProjectDownloadArtifact;
}

export type Project = ProjectWithMedia;

export interface Technology {
  name: string;
  icon: string;
  color?: string;
}

export interface Skill {
  name: string;
  icon: string;
  category: 'languages' | 'frameworks' | 'databases' | 'ai_tools';
  badge?: string;
}

export interface ExperienceItem {
  date: LocalizedText;
  title: LocalizedText;
  company: LocalizedText;
  description: LocalizedText;
  technologies: string[];
}
