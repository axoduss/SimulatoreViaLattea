// ============================================================
// ESPLORAZIONE DIDATTICA — bootstrap: registra i corpi ed espone
// l'API su window.__exploreModule. Caricato da index.html come
// script module separato (non tocca app.js).
// ============================================================
import { ExploreModule } from './ExploreModule.js';
import * as lunaData from './data/luna.js';
import * as marteData from './data/marte.js';
import * as terraData from './data/terra.js';
import * as gioveData from './data/giove.js';
import * as saturnoData from './data/saturno.js';

ExploreModule.registerBody('luna', lunaData);
ExploreModule.registerBody('marte', marteData);
ExploreModule.registerBody('terra', terraData);
ExploreModule.registerBody('giove', gioveData);
ExploreModule.registerBody('saturno', saturnoData);

window.__exploreModule = ExploreModule;
