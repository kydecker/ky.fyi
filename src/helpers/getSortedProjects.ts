import { getCollection } from "astro:content";

/** All projects, newest first. */
export const getSortedProjects = async () => {
  const projects = await getCollection("projects");
  return projects.toSorted((a, b) => b.data.year - a.data.year);
};
