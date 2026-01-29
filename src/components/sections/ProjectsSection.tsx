"use client";
import React, { useEffect, useState } from 'react';
import { Github, ExternalLink } from "lucide-react";
import { motion } from "framer-motion";
import { supabase } from '../../lib/supabaseClient';
import { useNavigate } from 'react-router-dom';

type ProjectRow = {
  id?: string;
  title: string;
  description?: string | null;
  tech: string[];
  image_url?: string | null;
  code_url?: string | null;
  live_url?: string | null;
  display_order?: number | null;
};

type ProjectDisplay = {
  title: string;
  description: string;
  tech: string[];
  image: string;
  codeUrl: string;
  liveUrl: string;
};

const ProjectsSection = () => {
  const [projects, setProjects] = useState<ProjectDisplay[]>([]);
  const [loading, setLoading] = useState(true);

  const [activeFilter, setActiveFilter] = useState<string>("All");
  const navigate = useNavigate();

  const filters = [
    { label: "All", values: [] },
    { label: "ForntEnd", values: ["React.js", "Next.js" , "Tailwind" , "Redux" ,"Vue" ,"Vite"] },
    { label: "BackEnd", values: ["Laravel" , "Php" , "Mysql" , "MongoDB" , "Node.js" , "Express.js"] },
    { label: "Web Systems", values: ["WebSystem"] },
    { label: "Shopify", values: ["Shopify" , "Liquid Code"] },
    { label: "Scripts", values: ["Python" ] },
  ];

  const filteredProjects =
    activeFilter === "All"
      ? projects
      : projects.filter((project) => {
          const currentFilter = filters.find((f) => f.label === activeFilter);
          if (!currentFilter) return true;
          return currentFilter.values.some((v) => project.tech.includes(v));
        });

  const displayedProjects = filteredProjects.slice(0, 4);
  const hasMoreProjects = filteredProjects.length > 4;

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
          const ordered = (data as ProjectRow[])
            .map((row: ProjectRow, index: number) => ({
              ...row,
              display_order: row.display_order ?? index + 1,
            }))
            .sort((a, b) => (a.display_order ?? Number.MAX_SAFE_INTEGER) - (b.display_order ?? Number.MAX_SAFE_INTEGER));
          const mapped: ProjectDisplay[] = ordered.map((row: ProjectRow) => ({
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
        // keep defaultProjects on failure
        setProjects([]);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  return (

    <section id="projects" className="bg-[#0b0b0b] py-20 px-6">

      <div className="max-w-6xl mx-auto">
        <h2 className="text-4xl font-bold text-white text-center mb-6">
          My Projects
        </h2>

        <div className="flex justify-center mb-10 gap-3 flex-wrap">
          {filters.map((filter) => (
            <motion.button
              key={filter.label}
              type="button"
              onClick={() => setActiveFilter(filter.label)}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              transition={{ type: "spring", stiffness: 200, damping: 20 }}
              className={`px-4 py-1.5 rounded text-sm border transition-colors duration-200 ${
                activeFilter === filter.label
                  ? "bg-[#2563eb] border-[#2563eb] text-white"
                  : "bg-transparent border-[#2a2a2a] text-gray-300 hover:bg-[#1f2937]"
              }`}
            >
              {filter.label}
            </motion.button>
          ))}
        </div>

        <div className="grid sm:grid-cols-2 gap-8">
          {loading
            ? Array.from({ length: 4 }).map((_, i) => (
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
            : displayedProjects.length > 0
              ? displayedProjects.map((project, i) => (
                  <motion.div
                    key={project.title + i}
                    initial={{ opacity: 0, y: 30 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: i * 0.2 }}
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
                      <h3 className="text-xl font-semibold text-white mb-2">
                        {project.title}
                      </h3>
                      <p className="text-gray-400 text-sm mb-3">
                        {project.description}
                      </p>
                      <div className="flex flex-wrap gap-2 mb-4">
                        {project.tech.map((t: string, idx: number) => (
                          <span
                            key={idx}
                            className="text-xs bg-[#222] text-gray-300 px-2 py-1 rounded-full"
                          >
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

        {!loading && hasMoreProjects ? (
          <div className="flex justify-center mt-10">
            <motion.button
              type="button"
              onClick={() => navigate('/projects')}
              whileTap={{ scale: 0.97 }}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-sm font-medium text-white border border-[#2a2a2a] bg-[#111111] hover:border-[#2563eb] hover:text-[#2563eb] "
            >
              <span className="tracking-wide uppercase">Show all projects</span>
            </motion.button>
          </div>
        ) : null}
      </div>
    </section>
  );
};

export default ProjectsSection;
