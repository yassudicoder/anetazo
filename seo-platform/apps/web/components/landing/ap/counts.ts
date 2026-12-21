import { AUTOSEO_AGENTS } from "../agents-data";

/** What the landing page advertises. Lead-generation agents exist in the engine but are not part of the SEO product, so they are not listed. */
export const ROSTER = AUTOSEO_AGENTS.filter((a) => a.team !== "leads");
export const N_AGENTS = ROSTER.length;
export const N_TEAMS = new Set(ROSTER.map((a) => a.team)).size;
/** Deterministic sub-agents shipped in config/subagents. */
export const N_SUB = 40;
export const teamCount = (t: string) => ROSTER.filter((a) => a.team === t).length;
