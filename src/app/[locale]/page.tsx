import { CircularHero } from '@/components/hero/CircularHero';
import { About } from '@/components/sections/About';
import { Experience } from '@/components/sections/Experience';
import { Skills } from '@/components/sections/Skills';
import { Projects } from '@/components/sections/Projects';
import { Contact } from '@/components/sections/Contact';
import { PROJECTS } from '@/constants';
import { getProjectsWithMedia } from '@/lib/r2/gallery';

export const revalidate = 3600;

export default async function Home() {
  const projectsWithMedia = await getProjectsWithMedia(PROJECTS);

  return (
    <>
      <CircularHero />
      <About />
      <Experience />
      <Skills />
      <Projects projects={projectsWithMedia} />
      <Contact />
    </>
  );
}
