// Architettura informativa della mostra: ogni contenuto esistente ha UNA sede.
// Luna=hero · Superficie=panorama+galleria · Sistema=concetti/atmosfera/interno/curiosità
// Dati=fisica+grafico+fonti · Atlante=mappa/luoghi/ricerca · Missioni=timeline · Esperto=LLM/quiz.
import { field } from './i18n.js';
function el(tag,cls,html){const n=document.createElement(tag);if(cls)n.className=cls;if(html!=null)n.innerHTML=html;return n;}
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

export function attachExhibit(viewer,body){
  const lang=viewer.lang==='en'?'en':'it';
  const c=viewer.container; c.classList.add('ex-exhibit');
  const labels=lang==='en'
    ?['Moon','Surface','System','Data','Atlas','Missions','Expert']
    :['Luna','Superficie','Sistema','Dati','Atlante','Missioni','Esperto'];
  const modes=['surface','surface','internal','surface','surface','missions','surface'];

  const hero=el('section','exh-hero',`<div class="exh-kicker">ESPLORA · MOSTRA INTERATTIVA</div>
    <h1>${esc(field(body.name))}.</h1>
    <p>${lang==='en'?'Rotate the globe and move through the exhibit: surface, system, data, atlas, missions and expert.':'Ruota il globo e attraversa la mostra: superficie, sistema, dati, atlante, missioni ed esperto.'}</p>`);
  c.appendChild(hero);
  const panel=el('section','exh-panel'); panel.hidden=true; c.appendChild(panel);

  // Nodi esistenti da ricollocare, non copiare.
  const dataCards=[...c.querySelectorAll('.ex-data > .ex-card')];
  const [physicsCard,atmosphereCard,internalCard,curiositiesCard,missionsCard,sourcesCard]=dataCards;
  const atlasCard=[...viewer.sideScroll.children].find(n=>n.querySelector?.('.ex-atlas-row'));
  const expertCard=c.querySelector('.ex-expert-card');
  const search=c.querySelector('.ex-search');
  const viewToggle=c.querySelector('.ex-view-toggle');
  const conceptMap=c.querySelector('.ex-concept-map');
  const conceptDetail=c.querySelector('.ex-concept-detail');
  const accordion=c.querySelector('.ex-accordion');
  const suggestions=accordion?.lastElementChild?.cloneNode(true);
  accordion?.remove(); // ripeteva atmosfera/interno/missioni già presenti nelle card
  c.querySelector('.ex-concept-overlay')?.remove();
  // Il pulsante mappa concettuale è assorbito dalla sezione Sistema.
  [...c.querySelectorAll('.ex-topbar .ex-tour-btn')].forEach(b=>{if(b.textContent.includes('🕸'))b.remove();});

  const rail=el('nav','exh-rail');
  labels.forEach((label,i)=>{
    const b=el('button','exh-rail-btn'+(i===0?' active':''),`<span>${String(i+1).padStart(2,'0')}</span>${label}`);
    b.addEventListener('click',()=>show(i)); rail.appendChild(b);
  });
  c.appendChild(rail);

  const scrub=el('div','exh-scrub',`<label>${lang==='en'?'Phase / sunlight':'Fase / luce solare'}</label><input type="range" min="0" max="100" value="18"><span>18%</span>`);
  const range=scrub.querySelector('input'),out=scrub.querySelector('span');
  const setSun=()=>{const a=range.value/100*Math.PI*2;viewer.sun?.position.set(Math.cos(a)*5,1.6,Math.sin(a)*5);out.textContent=`${range.value}%`;};
  range.addEventListener('input',setSun);setSun();c.appendChild(scrub);

  function title(text,intro=''){panel.innerHTML=`<h2>${text}</h2>${intro?`<p>${intro}</p>`:''}`;}
  function append(...nodes){nodes.filter(Boolean).forEach(n=>panel.appendChild(n));}

  function show(i){
    rail.querySelectorAll('.exh-rail-btn').forEach((b,j)=>b.classList.toggle('active',i===j));
    viewer.setMode(modes[i]);
    hero.hidden=i!==0; panel.hidden=i===0;
    c.classList.toggle('exh-atlas-tools',i===4);
    if(i===0)return;
    if(i===1){
      title(lang==='en'?'Below the horizon':'Sotto l’orizzonte',
        lang==='en'?'Black sky, sharp shadows and regolith underfoot.':'Cielo nero, ombre nette e regolite sotto i piedi.');
      panel.insertAdjacentHTML('beforeend','<div class="exh-panorama"><div class="exh-earth"></div><div class="exh-horizon"></div></div>');
      append(viewer.galleryCard);
    }else if(i===2){
      title(lang==='en'?'A world of rock and ice':'Un mondo di roccia e ghiaccio');
      append(conceptMap,conceptDetail,atmosphereCard,internalCard,curiositiesCard,suggestions);
    }else if(i===3){
      title(lang==='en'?'Through the exosphere':'Attraverso l’esosfera',
        lang==='en'?'Temperature across one lunar day.':'Temperatura durante un giorno lunare.');
      const pts=Array.from({length:49},(_,j)=>`${j/48*560},${105-Math.sin(j/48*Math.PI*2)*78}`).join(' ');
      panel.insertAdjacentHTML('beforeend',`<svg class="exh-graph" viewBox="0 0 560 220"><line x1="0" y1="105" x2="560" y2="105"/><polyline points="${pts}"/></svg>`);
      append(physicsCard,sourcesCard);
    }else if(i===4){
      title(lang==='en'?'Surface atlas':'Atlante della superficie');
      panel.insertAdjacentHTML('beforeend',`<div class="exh-atlas"><img src="${body.lowTexture}" alt="">${(body.atlas||[]).map(p=>`<button style="left:${(p.lon+180)/360*100}%;top:${(90-p.lat)/180*100}%" title="${esc(field(p.name))}">•<span>${esc(field(p.name))}</span></button>`).join('')}</div><div class="exh-atlas-detail"></div>`);
      const detail=panel.querySelector('.exh-atlas-detail');
      panel.querySelectorAll('.exh-atlas button').forEach((b,j)=>b.addEventListener('click',()=>{
        const p=body.atlas[j];detail.innerHTML=`<h3>${esc(field(p.name))}</h3><p>${esc(field(p.desc))}</p>`;viewer.focusPlace?.(p);
      }));
      append(search,viewToggle,atlasCard);
    }else if(i===5){
      title(lang==='en'?'Missions':'Missioni'); append(missionsCard);
    }else if(i===6){
      title(lang==='en'?'Ask the expert':'Chiedi all’esperto'); append(expertCard);
    }
    panel.scrollTop=0;
  }
  viewer.exhibitShow=show;
}
