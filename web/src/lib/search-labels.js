const KEYS = ['clearSearch', 'emptyLive', 'emptyRequest', 'emptyRoadmap', 'emptyRoadmapText', 'emptyText', 'emptyTitle', 'integrate', 'searchRequest'];

/** The interface texts ListSearch.js needs: client components get only the strings they use. */
export const searchLabels = (t, label, placeholder) => ({ ...Object.fromEntries(KEYS.map((key) => [key, t[key]])), searchLabel: label, searchPlaceholder: placeholder });

/** Systems the page doesn't list, for "nothing found": [name, state, slug]. */
export const knownSystems = (integrations, stages) =>
  integrations.filter((i) => stages.includes(i.stage || 'live')).map((i) => [i.system, i.stage || 'live', i.slug]);
