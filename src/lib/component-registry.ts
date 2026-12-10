import type { UniverseId } from './universe-registry';
/** Declarative catalog consumed by AIME Editor and universe composition. Never grants access: it describes eligible use only. */
export type EngineSource = 'settings.profile' | 'data.moments' | 'data.people' | 'data.links' | 'settings.places' | 'settings.forever' | 'settings.wedding' | 'portfolio.draft';
export interface ComponentSpec {
  id: string;
  source: EngineSource[];
  editable: string[];
  representations: string[];
  permissions: ('owner'|'collaborator'|'guest-publication')[ ];
  universes: UniverseId[];
  intents: Record<string,string[]>;
}
const both: UniverseId[] = ['portfolio','wedding'];
export const COMPONENTS: Record<string,ComponentSpec> = {
  identity:{id:'identity',source:['settings.profile','portfolio.draft','settings.wedding'],editable:['name','title','description','portrait'],representations:['hero','profile-card','cv-header'],permissions:['owner'],universes:both,intents:{portfolio:['recruit','project','discover'],wedding:['venir','decouvrir']}},
  cover:{id:'cover',source:['settings.wedding','portfolio.draft'],editable:['title','text','image','video','link','layout','visibility'],representations:['cover','invitation','project-intro'],permissions:['owner'],universes:both,intents:{portfolio:['discover','recruit'],wedding:['decouvrir']}},
  dial:{id:'dial',source:['data.moments','settings.wedding'],editable:['scale','moment-selection','visibility'],representations:['interactive-dial','countdown','timeline'],permissions:['owner','collaborator','guest-publication'],universes:both,intents:{portfolio:['recruit','project','discover'],wedding:['venir','decouvrir']}},
  timeline:{id:'timeline',source:['data.moments','data.links'],editable:['order','filters','visibility'],representations:['chronology','schedule','experience-list'],permissions:['owner','collaborator','guest-publication'],universes:both,intents:{portfolio:['recruit','project'],wedding:['venir']}},
  people:{id:'people',source:['data.people'],editable:['display-fields','visibility'],representations:['contacts','guest-list','collaborators'],permissions:['owner','collaborator'],universes:both,intents:{portfolio:['project'],wedding:['venir','participer']}},
  projects:{id:'projects',source:['data.moments','data.links','portfolio.draft'],editable:['title','summary','media','links','status','visibility','layout'],representations:['bento-card','case-study','project-timeline'],permissions:['owner','collaborator','guest-publication'],universes:both,intents:{portfolio:['recruit','project','discover']}},
  places:{id:'places',source:['settings.places','settings.wedding'],editable:['name','address','image','links','visibility'],representations:['place-card','map','route'],permissions:['owner','collaborator','guest-publication'],universes:both,intents:{portfolio:['project'],wedding:['venir']}},
  gallery:{id:'gallery',source:['settings.forever','settings.wedding','portfolio.draft'],editable:['media','captions','order','visibility'],representations:['grid','filmstrip','case-study'],permissions:['owner','collaborator','guest-publication'],universes:both,intents:{portfolio:['discover'],wedding:['participer','decouvrir']}},
  documents:{id:'documents',source:['data.moments','portfolio.draft'],editable:['title','file','link','visibility'],representations:['document-list','cv-download'],permissions:['owner','collaborator'],universes:both,intents:{portfolio:['recruit','project'],wedding:['venir']}},
  video:{id:'video',source:['settings.wedding','portfolio.draft'],editable:['url','caption','poster','visibility'],representations:['player','cover'],permissions:['owner','collaborator','guest-publication'],universes:both,intents:{portfolio:['discover'],wedding:['decouvrir']}},
  music:{id:'music',source:['settings.wedding'],editable:['tracks','order','visibility'],representations:['playlist','player'],permissions:['owner','collaborator','guest-publication'],universes:['wedding'],intents:{wedding:['participer','decouvrir']}},
  resources:{id:'resources',source:['data.moments','settings.wedding'],editable:['quantity','assignment','visibility'],representations:['resource-list','availability'],permissions:['owner','collaborator'],universes:both,intents:{portfolio:['project'],wedding:['venir']}},
  contact:{id:'contact',source:['portfolio.draft','data.people'],editable:['methods','links','visibility'],representations:['contact-card','cta'],permissions:['owner','guest-publication'],universes:both,intents:{portfolio:['recruit','project']}},
  memory:{id:'memory',source:['settings.forever','settings.wedding'],editable:['items','captions','visibility'],representations:['memory-book','gallery','timeline'],permissions:['owner','collaborator','guest-publication'],universes:both,intents:{portfolio:['discover'],wedding:['participer','decouvrir']}},
};
export const componentsForUniverse = (id:UniverseId) => Object.values(COMPONENTS).filter(c=>c.universes.includes(id));
