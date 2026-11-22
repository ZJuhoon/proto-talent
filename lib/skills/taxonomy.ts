import dataAnalyst from "./taxonomy/data_analyst.json";
import backendEngineer from "./taxonomy/backend_engineer.json";
import businessOps from "./taxonomy/business_ops.json";
import resourcesFile from "./resources.json";

export interface TaxonomySkill {
  id: string;
  name: string;
  sfwSkill: string;
  keywords: string[];
  typicalLevel: number;
}

export interface RoleTaxonomy {
  roleKey: string;
  title: string;
  sfwTrack: string;
  skills: TaxonomySkill[];
}

export interface Resource {
  skillId: string;
  title: string;
  url: string;
  type: string;
  curated: boolean;
}

export const ROLES: RoleTaxonomy[] = [dataAnalyst, backendEngineer, businessOps];
export type RoleKey = "data_analyst" | "backend_engineer" | "business_ops";
export const ROLE_KEYS = ROLES.map((r) => r.roleKey) as RoleKey[];

export function getRole(roleKey: string): RoleTaxonomy {
  const role = ROLES.find((r) => r.roleKey === roleKey);
  if (!role) throw new Error(`Unknown role: ${roleKey}`);
  return role;
}

const ALL_SKILLS = new Map<string, TaxonomySkill>();
for (const role of ROLES) for (const s of role.skills) if (!ALL_SKILLS.has(s.id)) ALL_SKILLS.set(s.id, s);

export function getSkill(skillId: string): TaxonomySkill | undefined {
  return ALL_SKILLS.get(skillId);
}

export function skillName(skillId: string): string {
  return ALL_SKILLS.get(skillId)?.name ?? skillId;
}

/** The only source of links shown to students (SKILL.md §5.4). */
export function resourcesFor(skillId: string): Resource[] {
  return resourcesFile.resources.filter((r) => r.skillId === skillId);
}
