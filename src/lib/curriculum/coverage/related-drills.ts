import { drills as curriculumDrills } from '../drills';
import { archiveLeetcodeDrills } from './archive-drills';
import { codeforcesDrills, findCodeforcesDrill } from './platform-drills';

const leetcodeDrills = [...curriculumDrills, ...archiveLeetcodeDrills];
const leetcodeById = new Map(leetcodeDrills.map((drill) => [`lc:${drill.id}`, drill]));

export const drills = [...leetcodeDrills, ...codeforcesDrills];

export function findExternalDrill(id: string) {
	return leetcodeById.get(id) ?? findCodeforcesDrill(id);
}
