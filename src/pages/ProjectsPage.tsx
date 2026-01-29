import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Github, ExternalLink } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import type { Project } from '../types/project';

const filters = [
  { label: 'All', values: [] },
  { label: 'ForntEnd', values: ['React.js', 'Next.js', 'Tailwind', 'Redux', 'Vue', 'Vite'] },
  { label: 'BackEnd', values: ['Laravel', 'Php', 'Mysql', 'MongoDB', 'Node.js', 'Express.js'] },
  { label: 'Web Systems', values: ['WebSystem'] },
  { label: 'Shopify', values: ['Shopify', 'Liquid Code'] },
  { label: 'Scripts', values: ['Python'] },
];

type ProjectDisplay = {
  id?: string;
  title: string;
  description: string;
  tech: string[];
  image: string;
  codeUrl: string;
  liveUrl: string;
};

const ProjectsPage: React.FC = () => {
  const [projects, setProjects] = useState<ProjectDisplay[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState<string>('All');

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const fetchProjects = (useDisplayOrder: boolean) => {
          let query = supabase.from('projects').select('*');
          if (useDisplayOrder) {
            query = query.order('display_order', { ascending: true, nullsFirst: false });
          }
          return query.order('created_at', { ascending: false });
        };

        let usingFallback = false;
        let { data, error } = await fetchProjects(true);
        if (error && error.message?.toLowerCase().includes('display_order')) {
          usingFallback = true;
          ({ data, error } = await fetchProjects(false));
        }

        if (error) throw error;
        if (data && data.length) {
          const ordered = data
            .map((row: Project & { display_order?: number | null }, index: number) => ({
              ...row,
              display_order: row.display_order ?? index + 1,
            }))
            .sort((a, b) => (a.display_order ?? Number.MAX_SAFE_INTEGER) - (b.display_order ?? Number.MAX_SAFE_INTEGER));
          const mapped: ProjectDisplay[] = ordered.map((row) => ({
            id: row.id,
            title: row.title,
            description: row.description ?? '',
            tech: Array.isArray(row.tech) ? row.tech : [],
            image: row.image_url ?? '',
            codeUrl: row.code_url ?? '',
            liveUrl: row.live_url ?? '',
          }));
          setProjects(mapped);
        } else if (usingFallback) {
          setProjects([]);
        }
      } catch (err) {
        console.error('Failed to load projects', err);
        setProjects([]);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  const filteredProjects = useMemo(() => {
    if (activeFilter === 'All') return projects;
    const filterConfig = filters.find((f) => f.label === activeFilter);
    if (!filterConfig) return projects;
    return projects.filter((project) =>
      filterConfig.values.some((value) => project.tech.includes(value)),
    );
  }, [projects, activeFilter]);

  return (
    <main className="min-h-screen bg-[#0b0b0b] text-white">
      <div className="max-w-6xl mx-auto px-6 py-24">
        <div className="flex flex-col items-center text-center gap-6">
          <div className="max-w-2xl">
            <p className="text-sm uppercase tracking-[0.4em] text-[#2563eb] mb-3">Selected Work</p>
            <h1 className="text-4xl md:text-5xl font-bold">All Projects</h1>
            <p className="mt-4 text-gray-400 max-w-2xl">
              Explore the full archive of builds, experiments, and client launches across product,
              marketing, and platform work. Use the filters to jump straight to the stack you care about.
            </p>
          </div>
        </div>

        <div className="mt-12 flex flex-wrap gap-3 justify-center">
          {filters.map((filter) => (
            <motion.button
              key={filter.label}
              type="button"
              onClick={() => setActiveFilter(filter.label)}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              transition={{ type: 'spring', stiffness: 200, damping: 20 }}
              className={`px-4 py-1.5 rounded text-sm border transition-colors duration-200 ${
                activeFilter === filter.label
                  ? 'bg-[#2563eb] border-[#2563eb] text-white'
                  : 'bg-transparent border-[#2a2a2a] text-gray-300 hover:bg-[#1f2937]'
              }`}
            >
              {filter.label}
            </motion.button>
          ))}
        </div>

        <div className="mt-16 grid gap-8 sm:grid-cols-2 xl:grid-cols-3">
          {loading
            ? Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="bg-[#131313b5] p-5 rounded-2xl shadow-lg shadow-black/20 animate-pulse"
                >
                  <div className="w-full aspect-[16/9] bg-[#111111] rounded-xl mb-4" />
                  <div className="h-5 bg-[#1f2937] rounded w-3/4 mb-3" />
                  <div className="h-4 bg-[#1f2937] rounded w-full mb-2" />
                  <div className="h-4 bg-[#1f2937] rounded w-5/6 mb-6" />
                  <div className="flex gap-3">
                    <div className="h-9 bg-[#1f2937] rounded w-24" />
                    <div className="h-9 bg-[#1f2937] rounded w-24" />
                  </div>
                </div>
              ))
            : filteredProjects.length > 0
              ? filteredProjects.map((project, i) => (
                  <motion.div
                    key={project.id ?? project.title + i}
                    initial={{ opacity: 0, y: 30 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: i * 0.05 }}
                    viewport={{ once: true }}
                    className="bg-[#131313b5] p-5 rounded-2xl shadow-lg shadow-black/20 flex flex-col justify-between"
                  >
                    <div>
                      <div className="group relative w-full aspect-[16/9] overflow-hidden rounded-xl bg-[#111111] border border-[#1a1a1a] mb-4">
                        <img
                          src={project.image || 'https://placehold.co/600x400/111111/666?text=Project'}
                          alt={project.title}
                          loading="lazy"
                          className="w-full h-full box-border object-cover p-2 transition-transform duration-300 ease-out group-hover:scale-105 rounded-xl"
                        />
                      </div>
                      <h3 className="text-xl font-semibold text-white mb-2">{project.title}</h3>
                      <p className="text-gray-400 text-sm mb-3">{project.description}</p>
                      <div className="flex flex-wrap gap-2 mb-4">
                        {project.tech.map((t, idx) => (
                          <span key={idx} className="text-xs bg-[#222] text-gray-300 px-2 py-1 rounded-full">
                            {t}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="flex gap-3 mt-auto">
                      {project.codeUrl ? (
                        <a
                          href={project.codeUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center gap-1 text-sm text-white bg-[#1a1a1a] px-3 py-1.5 rounded hover:bg-[#444] transition"
                        >
                          <Github size={16} />
                          Code
                        </a>
                      ) : null}
                      {project.liveUrl ? (
                        <a
                          href={project.liveUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center gap-1 text-sm text-white bg-[#2563eb] px-3 py-1.5 rounded hover:bg-[#1d4ed8] transition"
                        >
                          <ExternalLink size={16} />
                          Live
                        </a>
                      ) : null}
                    </div>
                  </motion.div>
                ))
              : (
                <div className="col-span-full text-center text-gray-400">
                  No projects published yet.
                </div>
              )}
        </div>
      </div>
    </main>
  );
};

export default ProjectsPage;
