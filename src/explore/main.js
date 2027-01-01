// ============================================================
// ESPLORAZIONE DIDATTICA — bootstrap: registra i corpi ed espone
// l'API su window.__exploreModule. Caricato da index.html come
// script module separato (non tocca app.js).
// ============================================================
import { ExploreModule } from './ExploreModule.js';
import * as lunaData from './data/luna.js';

ExploreModule.registerBody('luna', lunaData);

// Altri corpi: aggiungere qui la riga dopo aver creato il file dati,
// es.  import * as marteData from './data/marte.js';
//      ExploreModule.registerBody('marte', marteData);

window.__exploreModule = ExploreModule;
