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
import * as venereData from './data/venere.js';
import * as mercurioData from './data/mercurio.js';
import * as uranoData from './data/urano.js';
import * as nettunoData from './data/nettuno.js';
import * as titanoData from './data/titano.js';
import * as europaData from './data/europa.js';
import * as enceladoData from './data/encelado.js';
import * as soleData from './data/sole.js';
import * as cerereData from './data/cerere.js';
import * as plutoneData from './data/plutone.js';

for (const [id, data] of Object.entries({
  luna: lunaData, marte: marteData, terra: terraData, giove: gioveData,
  saturno: saturnoData, venere: venereData, mercurio: mercurioData,
  urano: uranoData, nettuno: nettunoData, titano: titanoData,
  europa: europaData, encelado: enceladoData, sole: soleData,
  cerere: cerereData, plutone: plutoneData
})) ExploreModule.registerBody(id, data);

window.__exploreModule = ExploreModule;
