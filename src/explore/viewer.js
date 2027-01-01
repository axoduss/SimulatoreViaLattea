// Nuova Esplora: shell a sezioni + globo, progettata come un'unica esperienza.
// Ogni contenuto ha una sola sede; i corpi dichiarano le proprie capacità.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { field } from './i18n.js';
import { physicsRows } from './panels.js';
import { AI } from './ai-shared.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const el=(tag,cls,html)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(html!=null)n.innerHTML=html;return n;};
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const latLon=(lat,lon,r=1.012)=>{const la=THREE.MathUtils.degToRad(lat),lo=THREE.MathUtils.degToRad(lon);
  return new THREE.Vector3(r*Math.cos(la)*Math.sin(lo),r*Math.sin(la),r*Math.cos(la)*Math.cos(lo));};
const renderMarkdown=text=>{
  const lines=esc(text).split(/\n/);let html='',list=null;
  const inline=t=>t
    .replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*]+)\*/g,'$1<em>$2</em>')
    .replace(/`([^`]+)`/g,'<code>$1</code>')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g,'<a href="$2" target="_blank" rel="noopener">$1</a>');
  const close=()=>{if(list){html+=`</${list}>`;list=null;}};
  for(const raw of lines){
    const line=raw.trim();
    const ol=line.match(/^\d+[.)]\s+(.*)$/),ul=line.match(/^[-*•]\s+(.*)$/),h=line.match(/^(#{1,3})\s+(.*)$/);
    if(ol){if(list!=='ol'){close();html+='<ol>';list='ol';}html+=`<li>${inline(ol[1])}</li>`;}
    else if(ul){if(list!=='ul'){close();html+='<ul>';list='ul';}html+=`<li>${inline(ul[1])}</li>`;}
    else{close();if(h)html+=`<h${h[1].length+2}>${inline(h[2])}</h${h[1].length+2}>`;else if(line)html+=`<p>${inline(line)}</p>`;}
  }
  close();return html;
};
const sourceLink=(url,label='Fonte')=>url?`<a class="exh-source" href="${esc(url)}" target="_blank" rel="noopener">${label} ↗</a>`:'';

export class MoonViewer{
  constructor(container,body,lang='it'){
    this.container=container;this.body=body;this.lang=lang==='en'?'en':'it';
    this.capabilities=body.capabilities||{surface:true,system:true,data:true,atlas:!!body.atlas?.length,missions:!!body.missions?.length,expert:true};
    this.sections=[
      ['hero',this.lang==='en'?'Overview':field(body.name)],
      ...(this.capabilities.surface?[['surface',this.lang==='en'?'Surface':'Superficie']]:[]),
      ...(this.capabilities.system?[['system',this.lang==='en'?'System':'Sistema']]:[]),
      ...(this.capabilities.data?[['data',this.lang==='en'?'Data':'Dati']]:[]),
      ...(this.capabilities.atlas?[['atlas',this.lang==='en'?'Atlas':'Atlante']]:[]),
      ...(this.capabilities.missions?[['missions',this.lang==='en'?'Missions':'Missioni']]:[]),
      ...(this.capabilities.expert?[['expert',this.lang==='en'?'Expert':'Esperto']]:[])
    ];
    this.active='hero';this.mode='surface';this.selected=null;this.tour=null;
    this.galleryHost=el('div','exh-gallery-host');
    this.galleryCard=el('div','ex-card exh-gallery-placeholder',this.lang==='en'?'Loading NASA gallery…':'Caricamento galleria NASA…');
    this.galleryHost.appendChild(this.galleryCard);
    this.sideScroll=this.galleryHost; // compatibilità con ExploreModule
    this._buildDOM();this._buildScene();this._bind();
    this.showSection('hero');
  }
  _buildDOM(){
    const c=this.container;c.innerHTML='';c.classList.add('ex-exhibit');
    this.canvasHost=el('div','exh-canvas');c.appendChild(this.canvasHost);
    this.rail=el('nav','exh-rail');
    this.sections.forEach(([id,label],i)=>{
      const b=el('button','exh-rail-btn',`<span>${String(i+1).padStart(2,'0')}</span>${esc(label)}`);
      b.dataset.section=id;b.addEventListener('click',()=>this.showSection(id));this.rail.appendChild(b);
    });c.appendChild(this.rail);
    const top=el('div','exh-topbar');
    this.tourBtn=el('button','exh-tool',this.lang==='en'?'▶ Guided tour':'▶ Tour guidato');
    this.chapterBtn=el('button','exh-tool',this.lang==='en'?'🧭 Chapter tour':'🧭 Tour a capitoli');
    this.searchWrap=el('div','exh-search');
    this.searchInput=el('input');this.searchInput.placeholder=this.lang==='en'?'Search places or missions…':'Cerca luoghi o missioni…';
    this.searchResults=el('div','exh-search-results');this.searchResults.hidden=true;
    this.searchWrap.append(this.searchInput,this.searchResults);
    top.append(this.tourBtn,this.chapterBtn,this.searchWrap);c.appendChild(top);
    this.hero=el('section','exh-hero');c.appendChild(this.hero);
    this.panel=el('section','exh-panel');this.panel.hidden=true;c.appendChild(this.panel);
    this.detail=el('aside','exh-detail');this.detail.hidden=true;c.appendChild(this.detail);
    this.tourBox=el('div','exh-tour-box');this.tourBox.hidden=true;c.appendChild(this.tourBox);
    this.modelModal=el('div','exh-model-modal');this.modelModal.hidden=true;c.appendChild(this.modelModal);
    this.scrub=el('div','exh-scrub',`<label>${this.lang==='en'?'Phase / sunlight':'Fase / luce solare'}</label><input type="range" min="0" max="100" value="18"><span>18%</span>`);
    c.appendChild(this.scrub);
  }
  _buildScene(){
    const host=this.canvasHost;
    this.renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});this.renderer.localClippingEnabled=true;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio,2));host.appendChild(this.renderer.domElement);
    this.scene=new THREE.Scene();
    this.camera=new THREE.PerspectiveCamera(42,1,.01,100);this.camera.position.set(0,.35,3.4);
    this.controls=new OrbitControls(this.camera,this.renderer.domElement);
    this.controls.enableDamping=true;this.controls.minDistance=1.35;this.controls.maxDistance=6;
    this.sun=new THREE.DirectionalLight(0xffffff,2.6);this.scene.add(this.sun,new THREE.AmbientLight(0x8899bb,.55));
    this.setSunPhase(18);
    this.globe=new THREE.Group();this.scene.add(this.globe);
    const tex=new THREE.TextureLoader().load(this.body.texture,t=>{t.colorSpace=THREE.SRGBColorSpace;});
    this.surfaceMat=new THREE.MeshStandardMaterial({map:tex,roughness:1});
    this.surface=new THREE.Mesh(new THREE.SphereGeometry(1,96,64),this.surfaceMat);
    this.surface.rotation.y=-Math.PI/2;this.globe.add(this.surface);
    if(this.body.rings){
      const rt=new THREE.TextureLoader().load(this.body.rings.texture,t=>{t.colorSpace=THREE.SRGBColorSpace;});
      const inner=this.body.rings.inner||1.24,outer=this.body.rings.outer||2.27;
      const geo=new THREE.RingGeometry(inner,outer,128,1);
      const pos=geo.attributes.position,uv=geo.attributes.uv;
      for(let i=0;i<pos.count;i++){
        const r=Math.hypot(pos.getX(i),pos.getY(i));
        uv.setXY(i,(r-inner)/(outer-inner),1);
      }
      const ring=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({map:rt,transparent:true,side:THREE.DoubleSide,depthWrite:true,alphaTest:0.03}));
      ring.renderOrder=1;ring.rotation.x=Math.PI/2+0.18;this.globe.add(ring);
    }
    // Vista mappa: materiale alternativo generato dai dati altimetrici disponibili
    this.mapMat=new THREE.MeshStandardMaterial({color:0x8a7a5c,roughness:1,wireframe:true});
    this.internalGroup=new THREE.Group();this.internalGroup.visible=false;this.globe.add(this.internalGroup);
    // Cutaway 3D statico: quarto frontale destro rimosso, facce di sezione piene.
    // Coordinate Three.js: x=-cos(phi), z=sin(phi); il quadrante x>0,z>0 è phi=pi/2..pi.
    (this.body.internal?.layers||[]).forEach((layer,i,layers)=>{
      const r=layer.radiusFrac,inner=layers[i+1]?.radiusFrac||0;
      const mat=new THREE.MeshStandardMaterial({color:layer.color,roughness:.9,side:THREE.DoubleSide});
      const shell=new THREE.Mesh(new THREE.SphereGeometry(r,96,64,Math.PI,Math.PI*1.5),mat);
      this.internalGroup.add(shell);
      const faceMat=new THREE.MeshStandardMaterial({color:new THREE.Color(layer.color).offsetHSL(0,0,.1),roughness:1,side:THREE.DoubleSide});
      [0,-Math.PI/2].forEach(angle=>{
        const face=new THREE.Mesh(new THREE.RingGeometry(inner,r,64,1,-Math.PI/2,Math.PI),faceMat);
        face.rotation.y=angle;this.internalGroup.add(face);
      });
    });
    this.internalGroup.rotation.y=-.3;
    this.markerGroup=new THREE.Group();this.globe.add(this.markerGroup);
    this.pulse=new THREE.Mesh(new THREE.RingGeometry(.025,.034,48),new THREE.MeshBasicMaterial({color:0xffd37a,transparent:true,opacity:.9,side:THREE.DoubleSide,depthTest:false}));
    this.pulse.visible=false;this.globe.add(this.pulse);
    this._resize();this._animate();
  }
  _bind(){
    this._onResize=()=>this._resize();addEventListener('resize',this._onResize);
    const range=this.scrub.querySelector('input'),out=this.scrub.querySelector('span');
    range.addEventListener('input',()=>{this.setSunPhase(+range.value);out.textContent=`${range.value}%`;});
    this.tourBtn.addEventListener('click',()=>this.startTour(false));
    this.chapterBtn.addEventListener('click',()=>this.startTour(true));
    this.searchInput.addEventListener('input',()=>this._search());
    this.renderer.domElement.addEventListener('pointerdown',e=>{this._down=[e.clientX,e.clientY];});
    this.renderer.domElement.addEventListener('pointerup',e=>{
      if(!this._down||Math.hypot(e.clientX-this._down[0],e.clientY-this._down[1])>5)return;
      this._pick(e);
    });
  }
  _resize(){const w=this.canvasHost.clientWidth||innerWidth,h=this.canvasHost.clientHeight||innerHeight;
    this.renderer.setSize(w,h);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();}
  _animate(){this.raf=requestAnimationFrame(()=>this._animate());
    if(this.cameraTarget){this.camera.position.lerp(this.cameraTarget,.045);if(this.camera.position.distanceTo(this.cameraTarget)<.01)this.cameraTarget=null;}
    if(this.pulse.visible){const t=(performance.now()%1400)/1400;this.pulse.scale.setScalar(1+t*2.6);this.pulse.material.opacity=.95*(1-t);this.pulse.lookAt(this.camera.position);}
    this.controls.update();this.renderer.render(this.scene,this.camera);}
  start(){this._resize();}
  dispose(){cancelAnimationFrame(this.raf);removeEventListener('resize',this._onResize);
    this.controls.dispose();this.renderer.dispose();this.container.innerHTML='';}
  setSunPhase(v){const a=v/100*Math.PI*2;this.sun.position.set(Math.cos(a)*5,1.7,Math.sin(a)*5);}
  setMode(mode){this.mode=mode;this.surface.visible=mode!=='internal';this.internalGroup.visible=mode==='internal';this._buildMarkers();}
  _buildMarkers(){
    this.markerGroup.clear();this.markers=[];
    const items=this.active==='atlas'?(this.body.atlas||[]):this.active==='missions'?(this.body.missions||[]):[];
    items.forEach(item=>{
      const m=new THREE.Mesh(new THREE.SphereGeometry(.014,16,12),
        new THREE.MeshBasicMaterial({color:this.active==='missions'?0xffb84d:0x7dd3fc}));
      m.position.copy(latLon(item.lat,item.lon));m.userData.item=item;this.markerGroup.add(m);this.markers.push(m);
    });
  }
  _pick(e){
    const r=this.renderer.domElement.getBoundingClientRect();
    const mouse=new THREE.Vector2(((e.clientX-r.left)/r.width)*2-1,-((e.clientY-r.top)/r.height)*2+1);
    const ray=new THREE.Raycaster();ray.setFromCamera(mouse,this.camera);
    const hit=ray.intersectObjects(this.markers||[])[0];
    if(hit)this.selectItem(hit.object.userData.item,this.active);
  }
  focusLatLon(lat,lon){
    const p=latLon(lat,lon,2.35);this.cameraTarget=p;
  }
  selectItem(item,kind){
    this.selected=item;this.focusLatLon(item.lat,item.lon);this.pulse.position.copy(latLon(item.lat,item.lon,1.018));this.pulse.visible=true;
    const title=kind==='missions'?item.name:field(item.name);
    const text=kind==='missions'?field(item.note):field(item.desc);
    this.detail.hidden=false;
    this.detail.innerHTML=`<button class="exh-detail-close">×</button><h3>${esc(title)}</h3>
      ${kind==='missions'?`<div class="exh-meta">${item.year} · ${item.status==='future'?(this.lang==='en'?'Planned':'Programmata'):(this.lang==='en'?'Completed':'Completata')}</div>`:''}
      <p>${esc(text)}</p>${sourceLink(item.source,this.lang==='en'?'Source':'Fonte')}
      ${kind==='missions'&&this._modelFor(item)?`<button class="exh-model-open">🧩 ${this.lang==='en'?'3D model':'Modello 3D'}</button>`:''}
      ${item.model3d?`<p class="exh-model-note">${this.lang==='en'?'3D model available in a future phase.':'Modello 3D previsto in una fase successiva.'}</p>`:''}`;
    this.detail.querySelector('.exh-detail-close').addEventListener('click',()=>this.detail.hidden=true);
    this.detail.querySelector('.exh-model-open')?.addEventListener('click',()=>this.openModel(item));
  }
  _modelFor(item){
    const map={
      apollo11:'apollo-lunar-module.glb',apollo12:'apollo-lunar-module.glb',apollo14:'apollo-lunar-module.glb',
      apollo15:'apollo-lunar-module.glb',apollo16:'apollo-lunar-module.glb',apollo17:'apollo-lunar-module.glb'
    };
    const file=item.model3d?.url||map[item.id];
    return file?{url:file.startsWith('models/')||file.includes('/')?file:`models/${file}`,
      credit:item.model3d?.credit||'NASA 3D Resources',license:item.model3d?.license||'Free and without copyright (NASA)'}:null;
  }
  async openModel(item){
    const model=this._modelFor(item);if(!model)return;
    this.modelModal.hidden=false;
    this.modelModal.innerHTML=`<div class="exh-model-window" style="width:min(1080px,92vw);height:min(680px,86vh);display:grid;grid-template-columns:minmax(0,1fr) 320px;background:#050d12;border:1px solid rgba(255,255,255,.18);box-shadow:0 30px 90px rgba(0,0,0,.65);">
      <button class="exh-model-close">×</button>
      <div class="exh-model-view" style="position:relative;height:100%;min-height:0;background:radial-gradient(circle at 50% 42%,#14232e,#03080c 72%);"><div class="exh-model-loading">Caricamento modello…</div></div>
      <aside class="exh-model-info" style="padding:28px;overflow:auto;text-align:left;border-left:1px solid rgba(255,255,255,.12);"><div class="exh-meta">${item.year} · ${item.status==='future'?'Programmata':'Completata'}</div>
      <h3>${esc(item.name)}</h3><p>${esc(field(item.note))}</p>
      <h4>Dettagli tecnici</h4><ul>
      <li>Coordinate sito: ${item.lat}°, ${item.lon}°</li>
      <li>Modello: ${esc(model.url.split('/').pop())}</li>
      <li>Credito: ${esc(model.credit)}</li>
      <li>Licenza: ${esc(model.license)}</li></ul>
      ${sourceLink(item.source,'Fonte missione')}</aside></div>`;
    const close=()=>{this.modelModal.hidden=true;this._modelDispose?.();};
    this.modelModal.querySelector('.exh-model-close').addEventListener('click',close);
    this.modelModal.addEventListener('pointerdown',e=>{if(e.target===this.modelModal)close();});
    const host=this.modelModal.querySelector('.exh-model-view');
    try{
      const loader=new GLTFLoader();loader.setMeshoptDecoder(MeshoptDecoder);
      const gltf=await loader.loadAsync(model.url);
      if(this.modelModal.hidden)return;
      host.innerHTML='';
      const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});
      renderer.setPixelRatio(Math.min(devicePixelRatio,2));host.appendChild(renderer.domElement);
      const scene=new THREE.Scene();
      const camera=new THREE.PerspectiveCamera(40,1,.01,100);camera.position.set(2.6,1.6,3.2);
      const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;
      scene.add(new THREE.AmbientLight(0xffffff,.8));
      const key=new THREE.DirectionalLight(0xffffff,2.4);key.position.set(3,4,2);scene.add(key);
      const obj=gltf.scene;
      const box=new THREE.Box3().setFromObject(obj),center=box.getCenter(new THREE.Vector3()),size=box.getSize(new THREE.Vector3());
      const scale=2.2/Math.max(size.x,size.y,size.z);obj.scale.setScalar(scale);
      obj.position.copy(center.multiplyScalar(-scale));scene.add(obj);
      const grid=new THREE.GridHelper(3,12,0x33505f,0x1b2b35);grid.position.y=-size.y*scale/2;scene.add(grid);
      const resize=()=>{const w=host.clientWidth,h=host.clientHeight;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();};
      requestAnimationFrame(resize);let raf;const animate=()=>{raf=requestAnimationFrame(animate);controls.update();renderer.render(scene,camera);};animate();
      this._modelDispose=()=>{cancelAnimationFrame(raf);controls.dispose();renderer.dispose();};
    }catch(e){
      host.innerHTML='<div class="exh-model-loading">Modello non disponibile. Controlla che il file GLB sia nella cartella models/.</div>';
    }
  }
  _search(){
    const q=this.searchInput.value.trim().toLowerCase();this.searchResults.innerHTML='';
    if(q.length<2){this.searchResults.hidden=true;return;}
    const hits=[
      ...(this.body.atlas||[]).map(x=>({kind:'atlas',label:field(x.name),item:x})),
      ...(this.body.missions||[]).map(x=>({kind:'missions',label:x.name,item:x}))
    ].filter(x=>x.label.toLowerCase().includes(q)).slice(0,8);
    this.searchResults.hidden=false;
    if(!hits.length)this.searchResults.innerHTML=`<div class="exh-search-row">${this.lang==='en'?'No results':'Nessun risultato'}</div>`;
    hits.forEach(h=>{const b=el('button','exh-search-row',esc(h.label));
      b.addEventListener('click',()=>{this.searchResults.hidden=true;this.searchInput.value='';
        this.showSection(h.kind);this.selectItem(h.item,h.kind);});this.searchResults.appendChild(b);});
  }
  startTour(chapters){
    const stops=chapters
      ?this.sections.slice(1).map(([id,label])=>({section:id,title:label,text:''}))
      :(this.body.atlas||[]).map(p=>({section:'atlas',title:field(p.name),text:field(p.desc),item:p}));
    this.tour={stops,idx:0,chapters};this._tourStep();
  }
  _tourStep(){
    const s=this.tour.stops[this.tour.idx];if(!s)return this.endTour();
    this.showSection(s.section);if(s.item)this.selectItem(s.item,'atlas');
    this.tourBox.hidden=false;
    this.tourBox.innerHTML=`<div class="exh-meta">${this.tour.idx+1} / ${this.tour.stops.length}</div>
      <h3>${esc(s.title)}</h3>${s.text?`<p>${esc(s.text)}</p>`:''}
      <div class="exh-actions"><button data-a="prev">←</button><button data-a="next">→</button><button data-a="close">×</button></div>`;
    this.tourBox.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{
      if(b.dataset.a==='close')this.endTour();
      else{this.tour.idx+=b.dataset.a==='next'?1:-1;
        if(this.tour.idx<0)this.tour.idx=0;if(this.tour.idx>=this.tour.stops.length)return this.endTour();this._tourStep();}
    }));
  }
  endTour(){this.tour=null;this.tourBox.hidden=true;}
  showSection(id){
    this.active=id;this.detail.hidden=true;if(this.pulse)this.pulse.visible=false;
    this.rail.querySelectorAll('.exh-rail-btn').forEach(b=>b.classList.toggle('active',b.dataset.section===id));
    this.hero.hidden=id!=='hero';this.panel.hidden=id==='hero';
    this.container.dataset.section=id;
    this.setMode(id==='system'?'internal':id==='missions'?'missions':'surface');
    if(id==='hero')return this._hero();
    if(id==='surface')return this._surface();
    if(id==='system')return this._system();
    if(id==='data')return this._data();
    if(id==='atlas')return this._atlas();
    if(id==='missions')return this._missions();
    if(id==='expert')return this._expert();
  }
  _title(title,intro=''){this.panel.innerHTML=`<h2>${esc(title)}</h2>${intro?`<p class="exh-intro">${esc(intro)}</p>`:''}`;this.panel.scrollTop=0;}
  _hero(){
    this.hero.innerHTML=`<div class="exh-kicker">ESPLORA · ${this.lang==='en'?'INTERACTIVE EXHIBIT':'MOSTRA INTERATTIVA'}</div>
      <h1>${esc(field(this.body.name))}.</h1>
      <p>${esc(field(this.body.intro)||(this.lang==='en'?'Rotate the globe and move through the exhibit.':'Ruota il globo e attraversa la mostra: superficie, sistema, dati, atlante, missioni ed esperto.'))}</p>`;
  }
  _surface(){
    this._title(field(this.body.surfaceTitle)||(this.lang==='en'?'Below the horizon':'Sotto l’orizzonte'),
      field(this.body.surfaceSubtitle)||(this.lang==='en'?'Black sky, sharp shadows and regolith underfoot.':'Cielo nero, ombre nette e regolite sotto i piedi.'));
    const pano=el('div','exh-panorama');
    pano.innerHTML=`<div class="exh-flyover"></div><span class="exh-panorama-label">${esc(field(this.body.name))}</span>`;
    pano.querySelector('.exh-flyover').style.backgroundImage=`url("${this.body.texture}")`;
    this.panel.appendChild(pano);
    this.panel.appendChild(this.galleryHost);
  }
  _system(){
    this._title(field(this.body.systemTitle)||(this.lang==='en'?'Inside the body':'Dentro il corpo'),
      this.lang==='en'?'Static 3D cutaway of the internal layers.':'Sezione 3D statica degli strati interni.');
    const concepts=el('div','exh-concepts');
    const nodes=[
      ...(this.body.atmosphere?[{label:field(this.body.atmosphere.name),text:field(this.body.atmosphere.desc)}]:[]),
      ...(this.body.internal?.layers||[]).map(l=>({label:field(l.name),text:field(l.desc)})),
      ...(this.body.curiosities||[]).map((q,i)=>({label:`${this.lang==='en'?'Curiosity':'Curiosità'} ${i+1}`,text:field(q),source:q.source}))
    ];
    const detail=el('div','exh-concept-detail');
    nodes.forEach((n,i)=>{const b=el('button','exh-concept',esc(n.label));
      b.addEventListener('click',()=>{concepts.querySelectorAll('button').forEach(x=>x.classList.remove('active'));b.classList.add('active');
        detail.innerHTML=`<h3>${esc(n.label)}</h3><p>${esc(n.text)}</p>${sourceLink(n.source,this.lang==='en'?'Source':'Fonte')}`;});
      concepts.appendChild(b);if(i===0)b.click();});
    this.panel.append(concepts,detail);
  }
  _data(){
    this._title(this.lang==='en'?'Data':'Dati',
      this.lang==='en'?'Measured properties and sources.':'Proprietà misurate e fonti.');
    const pts=Array.from({length:49},(_,j)=>`${j/48*560},${105-Math.sin(j/48*Math.PI*2)*78}`).join(' ');
    this.panel.insertAdjacentHTML('beforeend',
      `<h3>${this.lang==='en'?'Temperature across one lunar day (schematic)':'Temperatura durante un giorno lunare (schema)'}</h3>
       <svg class="exh-graph" viewBox="0 0 560 220"><line x1="0" y1="105" x2="560" y2="105"/><polyline points="${pts}"/></svg>
       <table class="exh-table">${physicsRows(this.body.physics,this.lang).map(([k,v])=>`<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</table>
       <h3>${this.lang==='en'?'Sources':'Fonti'}</h3>
       <ul class="exh-sources">${(this.body.sources||[]).map(s=>`<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)} ↗</a></li>`).join('')}</ul>`);
  }
  _atlas(){
    this._title(this.lang==='en'?'Surface atlas':'Atlante della superficie');
    const wrap=el('div','exh-atlas-wrap');
    wrap.innerHTML=`<div class="exh-atlas"><img src="${esc(this.body.lowTexture)}" alt="">
      ${(this.body.atlas||[]).map((p,i)=>`<button data-i="${i}" style="left:${(p.lon+180)/360*100}%;top:${(90-p.lat)/180*100}%" title="${esc(field(p.name))}">•</button>`).join('')}</div>
      <div class="exh-view-toggle"><button data-v="true" class="active">${this.lang==='en'?'True color':'Colore reale'}</button><button data-v="map">${this.lang==='en'?'Map view':'Vista mappa'}</button></div>
      <div class="exh-list">${(this.body.atlas||[]).map((p,i)=>`<button data-i="${i}">${esc(field(p.name))}</button>`).join('')}</div>`;
    wrap.querySelectorAll('[data-i]').forEach(b=>b.addEventListener('click',()=>{wrap.querySelectorAll('[data-i]').forEach(x=>x.classList.toggle('selected',x.dataset.i===b.dataset.i));this.selectItem(this.body.atlas[+b.dataset.i],'atlas');}));
    wrap.querySelectorAll('[data-v]').forEach(b=>b.addEventListener('click',()=>{
      wrap.querySelectorAll('[data-v]').forEach(x=>x.classList.toggle('active',x===b));
      this.surface.material=b.dataset.v==='map'?this.mapMat:this.surfaceMat;
    }));
    this.panel.appendChild(wrap);
  }
  _missions(){
    this._title(this.lang==='en'?'Missions':'Missioni');
    const catalogue=[
      ...(this.body.models||[]),
      ...(this.body.missions||[]).filter(m=>m.model3d).map(m=>({
        name:m.name.replace(/ \(.*\)$/,''), short:m.model3d.short, file:m.model3d.url.replace('models/',''),
        desc:field(m.note), source:m.source, credit:m.model3d.credit, license:m.model3d.license}))
    ].filter((v,i,a)=>a.findIndex(x=>x.file===v.file)===i);
    const catTitle=el('h3',null,this.lang==='en'?'3D model catalogue':'Catalogo modelli 3D');
    const cat=el('div','exh-model-catalogue');
    catalogue.forEach(({name,file,desc,short:shortName,source,credit,license})=>{
      const short=shortName||name.slice(0,3).toUpperCase();const b=el('button','exh-model-tile',`<b>${esc(short)}</b><small>${esc(name)}</small>`);b.title=`${name} — ${desc}`;b.style.cssText='width:96px;height:96px;flex:0 0 96px;display:inline-flex;flex-direction:column;align-items:center;justify-content:center;vertical-align:top;margin:0 10px 10px 0;box-sizing:border-box;';
      b.addEventListener('click',()=>this.openModel({name,year:'—',status:'past',lat:0,lon:0,
        note:{it:desc,en:desc},source:source||'https://github.com/nasa/NASA-3D-Resources',
        model3d:{url:`models/${file}`,credit:credit||'NASA 3D Resources',license:license||'Free and without copyright (NASA)'}}));
      cat.appendChild(b);
    });
    this.panel.append(catTitle,cat);
    const list=el('div','exh-missions');
    [...(this.body.missions||[])].sort((a,b)=>a.year-b.year).forEach(m=>{
      const b=el('button','exh-mission',`<b>${m.year}</b><span>${esc(m.name)}</span><small>${m.status==='future'?(this.lang==='en'?'Planned':'Programmata'):''}</small>`);
      b.addEventListener('click',()=>{list.querySelectorAll('.exh-mission').forEach(x=>x.classList.remove('selected'));b.classList.add('selected');this.selectItem(m,'missions');});list.appendChild(b);
    });this.panel.insertAdjacentHTML('beforeend',`<h3>${this.lang==='en'?'Mission timeline':'Timeline missioni'}</h3>`);this.panel.appendChild(list);
  }
  _expert(){
    this._title(this.lang==='en'?'Ask the expert':'Chiedi all’esperto');
    const chat=el('div','exh-chat');
    const messages=el('div','exh-chat-messages');
    const status=el('div','exh-chat-status',this.lang==='en'?'Checking configured model…':'Verifica del modello configurato…');
    const form=el('div','exh-chat-form');
    const input=el('input');input.placeholder=this.lang==='en'?'Ask about the Moon…':'Chiedi qualcosa sulla Luna…';
    const quiz=el('button','exh-chat-quiz','🎯 Quiz');
    const send=el('button','exh-chat-send',this.lang==='en'?'Send':'Invia');
    form.append(input,quiz,send);chat.append(status,messages,form);this.panel.appendChild(chat);
    const bubble=(role,text)=>{const b=el('div',`exh-bubble ${role}`);b.innerHTML=role==='assistant'?renderMarkdown(text):esc(text);messages.appendChild(b);messages.scrollTop=messages.scrollHeight;return b;};
    bubble('assistant',this.lang==='en'?'Hi, ask me anything about this world.':'Ciao, chiedimi pure qualcosa su questo mondo.');
    AI.init(true).then(ok=>{status.textContent=ok?`${AI.provider} · ${AI.model}`:(this.lang==='en'?'No reachable model: check Settings.':'Nessun modello raggiungibile: controlla le Impostazioni.');});
    const ask=async(prompt,shown)=>{
      bubble('user',shown);const out=bubble('assistant','…');
      try{
        if(!AI.enabled)await AI.init(true);
        if(!AI.enabled)throw new Error('AI_DISABLED');
        status.textContent=`${AI.provider} · ${AI.model}`;
        await AI.ask({prompt,system:`Sei una guida esperta di astronomia. Rispondi in ${this.lang==='en'?'English':'italiano'}, chiaro e conciso. Corpo: ${field(this.body.name)}.`,stream:true,timeout:120000,onChunk:(_p,full)=>{out.innerHTML=renderMarkdown(full);messages.scrollTop=messages.scrollHeight;}});
      }catch(e){out.textContent=e.message==='AI_DISABLED'?(this.lang==='en'?'No reachable model: check Settings.':'Nessun modello raggiungibile: controlla le Impostazioni.'):(this.lang==='en'?'Expert unavailable right now.':'Esperto non raggiungibile al momento.');}
    };
    const submit=()=>{const q=input.value.trim();if(!q)return;input.value='';ask(q,q);};
    send.addEventListener('click',submit);input.addEventListener('keydown',e=>{if(e.key==='Enter')submit();});
    quiz.addEventListener('click',async()=>{
      bubble('user','🎯 Quiz');
      const box=el('div','exh-bubble assistant exh-quiz');box.innerHTML='<p>Preparo le domande…</p>';messages.appendChild(box);
      try{
        if(!AI.enabled)await AI.init(true);
        if(!AI.enabled)throw new Error('AI_DISABLED');
        const data=await AI.ask({json:true,timeout:120000,
          system:`Sei una guida esperta di astronomia. Rispondi solo con JSON valido. Corpo: ${field(this.body.name)}.`,
          prompt:`Crea un quiz di 3 domande a scelta multipla su questo corpo celeste, difficoltà crescente, in ${this.lang==='en'?'English':'italiano'}.
Formato obbligatorio: {"questions":[{"q":"domanda","options":["a","b","c","d"],"answer":0,"explain":"spiegazione breve"}]}
answer è l'indice 0-3 della risposta corretta. Non aggiungere testo fuori dal JSON.`});
        const questions=(data?.questions||[]).filter(q=>q.q&&Array.isArray(q.options)&&q.options.length>=2);
        if(!questions.length)throw new Error('BAD_QUIZ');
        let idx=0,score=0;
        const render=()=>{
          if(idx>=questions.length){
            box.innerHTML=`<h3>Quiz completato</h3><p>Punteggio: <strong>${score} / ${questions.length}</strong></p>`;
            const again=el('button','exh-quiz-next','Nuovo quiz');again.addEventListener('click',()=>quiz.click());box.appendChild(again);return;
          }
          const q=questions[idx];
          box.innerHTML=`<div class="exh-meta">Domanda ${idx+1} / ${questions.length} · Punti ${score}</div><h3>${esc(q.q)}</h3>`;
          const opts=el('div','exh-quiz-options');
          q.options.forEach((opt,i)=>{
            const b=el('button','exh-quiz-option',`${'ABCD'[i]}. ${esc(opt)}`);
            b.addEventListener('click',()=>{
              if(box.dataset.done)return;box.dataset.done='1';
              const correct=i===q.answer;if(correct)score++;
              opts.querySelectorAll('button').forEach((x,j)=>{x.disabled=true;x.classList.toggle('correct',j===q.answer);x.classList.toggle('wrong',j===i&&!correct);});
              const fb=el('div','exh-quiz-feedback',`<p><strong>${correct?'Corretto.':'Non proprio.'}</strong> ${esc(q.explain||'')}</p>`);
              const next=el('button','exh-quiz-next',idx===questions.length-1?'Vedi risultato':'Prossima domanda');
              next.addEventListener('click',()=>{idx++;delete box.dataset.done;render();});
              box.append(fb,next);
            });opts.appendChild(b);
          });box.appendChild(opts);messages.scrollTop=messages.scrollHeight;
        };render();
      }catch(e){box.innerHTML=`<p>${e.message==='AI_DISABLED'?'Nessun modello raggiungibile: controlla le Impostazioni.':'Quiz non disponibile, riprova.'}</p>`;}
    });
  }
}
