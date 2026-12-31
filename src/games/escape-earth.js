import * as THREE from 'three';
import { createShip, createTrajectoryLine } from '../ship-renderer.js';

const ROUTES = {
  efficient: { label: 'Efficiente', factor: 1.22, fuelBonus: -10, accuracy: 82 },
  balanced: { label: 'Bilanciata', factor: 1, fuelBonus: 0, accuracy: 74 },
  fast: { label: 'Rapida', factor: 0.78, fuelBonus: 14, accuracy: 65 },
};

const EVENT_POOL = [
  event('solar-storm','Tempesta solare','Una espulsione coronale sta per investire la nave.',[
    choice('shield','Scudo attivo · −14 energia',{energy:-14,integrity:2}),
    choice('shutdown','Spegni strumenti · −8 scienza',{science:-8,energy:4}),
    choice('ride','Attraversala · rischio scafo',{integrity:-14,science:6}),
  ]),
  event('coolant','Perdita nel raffreddamento','La temperatura del reattore sale lentamente.',[
    choice('repair','Ripara · −18 energia',{energy:-18,integrity:9,accuracy:4}),
    choice('vent','Sfoga e riduci potenza',{energy:-7,integrity:-5,science:-4}),
    choice('continue','Prosegui · rischio alto',{integrity:-17,accuracy:-6}),
  ]),
  event('micrometeorites','Sciame di micrometeoriti','Il radar segnala particelle sulla rotta.',[
    choice('dodge','Manovra evasiva · −8 propellente',{fuel:-8,accuracy:-3}),
    choice('armor','Orienta lo scafo corazzato',{integrity:-6,accuracy:3}),
    choice('through','Passa attraverso lo sciame',{integrity:-15,science:7}),
  ]),
  event('power-dip','Calo di potenza','Un bus elettrico è instabile e i sistemi competono per l’energia.',[
    choice('life','Priorità supporto vitale',{science:-7,integrity:4}),
    choice('engines','Priorità propulsione',{energy:-10,accuracy:6}),
    choice('balance','Bilancia i carichi',{energy:-5,science:-3,integrity:-3}),
  ]),
  event('science-window','Finestra scientifica','Una configurazione rara è visibile dagli strumenti.',[
    choice('observe','Osserva · +22 scienza, −6 energia',{science:22,energy:-6,accuracy:-4}),
    choice('sample','Avvicinati · +34 scienza, −9 propellente',{science:34,fuel:-9,accuracy:-8}),
    choice('skip','Mantieni la rotta',{accuracy:5}),
  ]),
  event('crew-fatigue','Equipaggio sotto pressione','Turni lunghi e allarmi continui stanno riducendo l’attenzione.',[
    choice('rest','Turno di riposo · −5 energia',{energy:-5,accuracy:7,integrity:3}),
    choice('push','Continua a pieno regime',{accuracy:-8,science:8}),
    choice('automate','Automatizza i controlli',{energy:-9,accuracy:3}),
  ]),
  event('navigation-drift','Deriva di navigazione','La traiettoria sta deviando dal corridoio previsto.',[
    skillChoice('manual-burn','Correzione manuale a tempo','alignment'),
    choice('auto-burn','Correzione automatica · −12 propellente',{fuel:-12,accuracy:12}),
    choice('ignore','Ignora per ora',{accuracy:-12}),
  ]),
  event('attitude','Assetto instabile','I giroscopi oscillano: la nave ruota lentamente fuori asse.',[
    skillChoice('stabilize','Stabilizza manualmente','stabilization'),
    choice('rcs','Usa i thruster automatici · −10 propellente',{fuel:-10,accuracy:8}),
    choice('wait','Aspetta che si smorzi',{integrity:-6,accuracy:-7}),
  ]),
  event('signal','Segnale debole','Il controllo missione è coperto da rumore. Devi sintonizzare la frequenza.',[
    skillChoice('tune','Sintonizza manualmente','signal'),
    choice('relay','Usa un relè · −9 energia',{energy:-9,accuracy:5}),
    choice('silent','Procedi in silenzio radio',{accuracy:-9,science:5}),
  ]),
  event('reactor-sequence','Sequenza di riavvio','Il reattore richiede la sequenza di sicurezza mostrata dal computer.',[
    skillChoice('sequence','Ripeti la sequenza','sequence'),
    choice('safe-mode','Modalità sicura · −14 energia',{energy:-14,integrity:5}),
    choice('bypass','Bypassa il controllo',{integrity:-12,energy:6}),
  ]),
  event('approach','Avvicinamento finale','Scegli come entrare nel sistema del pianeta di destinazione.',[
    choice('orbit','Inserzione orbitale · −16 propellente',{fuel:-16,accuracy:13}),
    choice('aerobrake','Aerofrenata · rischio scafo',{integrity:-12,accuracy:8,science:8}),
    choice('flyby','Sorvolo ravvicinato · +18 scienza',{science:18,accuracy:-10}),
  ]),
];

function event(id,title,text,choices){ return {id,title,text,choices}; }
function choice(id,label,effects){ return {id,label,effects}; }
function skillChoice(id,label,special){ return {id,label,special}; }
function shuffle(items){ return [...items].sort(()=>Math.random()-0.5); }

function generateEvents(context){
  const approach = EVENT_POOL.find(e=>e.id==='approach');
  const others = shuffle(EVENT_POOL.filter(e=>e.id!=='approach'));
  const density = context?.settings?.value?.functioning?.missionEventDensity || 'normal';
  const count = density === 'low' ? 4 : density === 'high' ? 9 : 6 + Math.floor(Math.random()*4);
  const selected = others.slice(0,count);
  // Garantisce almeno tre prove di abilità quando disponibili.
  const skillEvents = others.filter(e=>e.choices.some(c=>c.special));
  for(const skill of skillEvents.slice(0,3)){
    if(!selected.includes(skill)) selected[selected.length-1-Math.floor(Math.random()*3)] = skill;
  }
  const unique=[...new Map(selected.map(e=>[e.id,e])).values()];
  const thresholds = unique.map((_,i)=>0.09 + (0.72*(i+Math.random()*0.65))/Math.max(1,unique.length)).sort((a,b)=>a-b);
  return [...unique.map((e,i)=>({...e,at:thresholds[i]})), {...approach,at:0.88}];
}

function pickDestination(context, excludeName=null){
  const options = context.catalog.listDestinations().filter(d=>d.name!==excludeName);
  return options[Math.floor(Math.random()*options.length)];
}
function baseDays(destination){
  return Math.round(THREE.MathUtils.clamp(105 + destination.distanceAU*48, 150, 560));
}
function routeValues(destination, routeId){
  const route=ROUTES[routeId];
  return {
    days: Math.round(baseDays(destination)*route.factor),
    fuel: Math.round(92 + destination.distanceAU*2.2 + route.fuelBonus),
    accuracy: route.accuracy,
  };
}

export const escapeEarthGame = {
  id:'escape-earth-prototype', title:'Fuga dalla Terra — prototipo', version:3,
  createInitialState(context){
    const destination=pickDestination(context);
    const values=routeValues(destination,'balanced');
    return {
      phase:'planning', cameraMode:'chase', destination, routeId:'balanced',
      durationDays:values.days, launchDay:null, progress:0,
      fuel:values.fuel, energy:100, integrity:100, accuracy:values.accuracy, science:0,
      events:generateEvents(context), eventIndex:0, currentEvent:null, skill:null,
      log:[`Destinazione assegnata: ${destination.name}.`],
      message:`Destinazione casuale: ${destination.name}. Scegli la rotta o chiedi una nuova destinazione.`,
      ship:null, trajectory:null, curve:null, prevShipPosition:null, lastCameraInteraction:0, cameraInteracting:false, cockpitYaw:0, cockpitPitch:-0.04, cockpitDragging:false,
    };
  },
  start(context,state){
    if(!context.__shipCameraListeners){
      context.__shipCameraListeners=true;
      context.controls.addEventListener('start',()=>{ if(context.__activeShipState){ context.__activeShipState.cameraInteracting=true; context.__activeShipState.lastCameraInteraction=performance.now(); }});
      context.controls.addEventListener('end',()=>{ if(context.__activeShipState){ context.__activeShipState.cameraInteracting=false; context.__activeShipState.lastCameraInteraction=performance.now(); }});
    }
    if(!context.__cockpitLookListeners){
      context.__cockpitLookListeners=true;
      const el=context.controls.domElement;
      let lastX=0,lastY=0;
      el.addEventListener('pointerdown',e=>{
        const st=context.__activeShipState;
        if(st?.cameraMode==='cockpit'){ st.cockpitDragging=true; lastX=e.clientX; lastY=e.clientY; }
      });
      el.addEventListener('pointermove',e=>{
        const st=context.__activeShipState;
        if(st?.cameraMode==='cockpit' && st.cockpitDragging){
          st.cockpitYaw=THREE.MathUtils.clamp(st.cockpitYaw-(e.clientX-lastX)*0.0035,-1.15,1.15);
          st.cockpitPitch=THREE.MathUtils.clamp(st.cockpitPitch-(e.clientY-lastY)*0.003,-0.62,0.55);
          lastX=e.clientX; lastY=e.clientY;
        }
      });
      const stop=()=>{ if(context.__activeShipState) context.__activeShipState.cockpitDragging=false; };
      el.addEventListener('pointerup',stop); el.addEventListener('pointercancel',stop);
      el.addEventListener('dblclick',()=>{
        const st=context.__activeShipState;
        if(st?.cameraMode==='cockpit'){ st.cockpitYaw=0; st.cockpitPitch=-0.04; }
      });
    }
    context.__activeShipState=state;
    context.ui.show(state); context.ui.render(state);
  },
  handleAction(context,state,action){
    if(action.type==='reroll-destination' && state.phase==='planning'){
      state.destination=pickDestination(context,state.destination.name);
      state.events=generateEvents(context); state.eventIndex=0;
      applyRoute(state,state.routeId);
      state.message=`Nuova destinazione: ${state.destination.name}. Eventi di viaggio rigenerati.`;
      addLog(state,`Destinazione cambiata: ${state.destination.name}.`);
    }
    if(action.type==='route' && state.phase==='planning'){
      applyRoute(state,action.routeId);
      state.message=`Rotta ${ROUTES[action.routeId].label.toLowerCase()} verso ${state.destination.name}: ${state.durationDays} giorni simulati.`;
    }
    if(action.type==='launch' && state.phase==='planning') launch(context,state);
    if(action.type==='camera'){
      state.cameraMode=action.mode;
      state.cameraInitialized=false;
      if(action.mode==='cockpit'){ state.cockpitYaw=0; state.cockpitPitch=-0.04; }
      context.controls.enabled=action.mode!=='cockpit';
      context.controls.minDistance=action.mode==='chase'?0.08:0.005;
      context.controls.maxDistance=action.mode==='chase'?1.2:2000;
      if(action.mode==='map'){ context.camera.position.set(0,18,24); context.controls.target.set(0,0,0); }
    }
    if(action.type==='event-choice' && state.phase==='event') resolveEvent(context,state,action.choice);
    if(action.type==='skill-action') handleSkillAction(context,state,action);
    if(action.type==='restart'){
      cleanup(context,state);
      Object.assign(state,this.createInitialState(context));
      context.controls.enabled=true; context.clock.pause();
    }
    context.ui.render(state);
  },
  update(context,state,deltaSeconds){
    updateSkill(context,state,deltaSeconds);
    if(!state.ship || !state.curve) return;
    if(state.phase==='travel'){
      state.progress=THREE.MathUtils.clamp((context.clock.nowDays()-state.launchDay)/state.durationDays,0,1);
      const next=state.events[state.eventIndex];
      if(next && state.progress>=next.at){
        state.currentEvent=next; state.phase='event'; context.clock.pause();
        state.message=`${next.title}. ${next.text}`; addLog(state,next.title+'.');
      } else if(state.progress>=1) finish(context,state);
    }
    positionShip(context,state);
    updateCamera(context,state,deltaSeconds);
    context.ui.render(state);
  },
  dispose(context,state){ context.__activeShipState=null; cleanup(context,state); context.controls.enabled=true; context.ui.hide(); },
};

function applyRoute(state,routeId){
  const values=routeValues(state.destination,routeId);
  state.routeId=routeId; state.durationDays=values.days; state.fuel=values.fuel; state.accuracy=values.accuracy;
}
function launch(context,state){
  const earth=context.catalog.getPosition('Terra');
  const arrival=context.catalog.predictPosition(state.destination.name,state.durationDays);
  const midpoint=earth.clone().add(arrival).multiplyScalar(0.5);
  const control=midpoint.multiplyScalar(1.14); control.y+=0.5;
  state.curve=new THREE.QuadraticBezierCurve3(earth,control,arrival);
  state.ship=createShip();
  state.trajectory=createTrajectoryLine(state.curve.getPoints(240));
  context.scene.add(state.trajectory); context.scene.add(state.ship);
  state.phase='travel'; state.launchDay=context.clock.nowDays();
  state.message=`Lancio riuscito. Rotta verso ${state.destination.name}: ${state.durationDays} giorni simulati, ${state.events.length} eventi possibili nel piano di volo.`;
  addLog(state,`Partenza per ${state.destination.name}.`);
  context.controls.enabled=true; context.controls.minDistance=0.08; context.controls.maxDistance=1.2; context.clock.setSpeed(1); context.clock.resume();
  state.cameraInitialized=false;
  positionShip(context,state);
  updateCamera(context,state,1);
}
function resolveEvent(context,state,choiceId){
  const selected=state.currentEvent.choices.find(c=>c.id===choiceId);
  if(!selected) return;
  if(selected.special){ startSkill(context,state,selected.special); return; }
  applyEffects(state,selected.effects||{});
  addLog(state,selected.label+'.');
  advanceAfterEvent(context,state,'Decisione registrata. La nave prosegue.');
}
function startSkill(context,state,type){
  state.phase='skill';
  const difficulty=context.settings?.value?.functioning?.skillDifficulty || 'normal';
  if(type==='alignment') state.skill={type,value:50,target:30+Math.random()*40,startedAt:performance.now(),speed:difficulty==='easy'?1.7:difficulty==='hard'?3.4:2.5};
  if(type==='stabilization') state.skill={type,value:50,velocity:(Math.random()<0.5?-1:1)*13,drift:0,hold:0,elapsed:0};
  if(type==='signal') state.skill={type,value:50,target:12+Math.random()*76,attempts:0};
  if(type==='sequence'){
    const pads=['cyan','green','amber','red'];
    state.skill={type,sequence:Array.from({length:difficulty==='easy'?4:difficulty==='hard'?7:5},()=>pads[Math.floor(Math.random()*pads.length)]),input:[],showUntil:performance.now()+(difficulty==='easy'?4200:difficulty==='hard'?2600:3200),flashIndex:-1};
  }
  state.message={
    alignment:'Allinea l’indicatore con la zona bersaglio e accendi i motori al momento giusto.',
    stabilization:'Usa i thruster sinistro/destro per mantenere l’assetto nella zona verde per 4 secondi.',
    signal:'Muovi il sintonizzatore: più il segnale è forte, più sei vicino alla frequenza corretta. Conferma quando è stabile.',
    sequence:'Memorizza la sequenza di colori, poi ripetila nell’ordine corretto.',
  }[type];
  addLog(state,'Prova manuale iniziata: '+type+'.');
}
function updateSkill(context,state,delta){
  if(state.phase!=='skill' || !state.skill) return;
  const skill=state.skill;
  if(skill.type==='alignment'){
    skill.value=50+Math.sin((performance.now()-skill.startedAt)/1000*(skill.speed||2.5))*48;
  }
  if(skill.type==='stabilization'){
    skill.elapsed+=delta;
    skill.drift += (Math.random()-0.5)*22*delta;
    skill.drift=THREE.MathUtils.clamp(skill.drift,-18,18);
    skill.velocity += skill.drift*delta;
    skill.velocity*=Math.pow(0.55,delta);
    skill.value += skill.velocity*delta;
    if(skill.value<0){skill.value=0;skill.velocity=Math.abs(skill.velocity)*0.45;}
    if(skill.value>100){skill.value=100;skill.velocity=-Math.abs(skill.velocity)*0.45;}
    if(skill.value>=38 && skill.value<=62) skill.hold+=delta; else skill.hold=Math.max(0,skill.hold-delta*0.7);
    if(skill.hold>=4) completeSkill(context,state,0.92,'Assetto stabilizzato con precisione.');
    else if(skill.elapsed>=18) completeSkill(context,state,0.35,'Stabilizzazione lenta: i thruster automatici completano la manovra.');
  }
  if(skill.type==='sequence'){
    const now=performance.now();
    skill.showing=now<skill.showUntil;
    skill.flashIndex=skill.showing ? Math.floor((now-(skill.showUntil-(skill.sequence.length*620)))/620) : -1;
  }
  context.ui.render(state);
}
function handleSkillAction(context,state,action){
  if(state.phase!=='skill' || !state.skill) return;
  const skill=state.skill;
  if(skill.type==='alignment' && action.skill==='execute-burn'){
    const error=Math.abs(skill.value-skill.target);
    completeSkill(context,state,Math.max(0,1-error/50),error<6?'Correzione quasi perfetta.':error<16?'Correzione riuscita.':'Correzione imprecisa.');
  }
  if(skill.type==='stabilization' && action.skill==='thrust'){
    skill.velocity += action.direction*17;
  }
  if(skill.type==='signal' && action.skill==='tune'){
    skill.value=Number(action.value);
  }
  if(skill.type==='signal' && action.skill==='confirm-signal'){
    const error=Math.abs(skill.value-skill.target); skill.attempts++;
    const tolerance=(context.settings?.value?.functioning?.skillDifficulty==='easy'?8:context.settings?.value?.functioning?.skillDifficulty==='hard'?3:5);
    if(error<=tolerance) completeSkill(context,state,1-error/12,'Segnale agganciato: controllo missione di nuovo in linea.');
    else if(skill.attempts>=4) completeSkill(context,state,0.3,'Segnale parziale: il relè automatico completa la sintonia.');
    else state.message=skill.value<skill.target?'Frequenza troppo bassa. Sali ancora.':'Frequenza troppo alta. Scendi.';
  }
  if(skill.type==='sequence' && action.skill==='pad' && !skill.showing){
    skill.input.push(action.pad);
    const index=skill.input.length-1;
    if(skill.input[index]!==skill.sequence[index]){
      completeSkill(context,state,0.25,'Sequenza errata: il sistema entra in modalità sicura.');
    } else if(skill.input.length===skill.sequence.length){
      completeSkill(context,state,1,'Sequenza corretta: reattore riavviato.');
    } else {
      state.message=`Sequenza corretta finora: ${skill.input.length}/${skill.sequence.length}.`;
    }
  }
}
function completeSkill(context,state,quality,message){
  const type=state.skill.type;
  if(type==='alignment'){ state.fuel-=Math.round(17-quality*10); state.accuracy+=Math.round(3+quality*23); }
  if(type==='stabilization'){ state.fuel-=Math.round(12-quality*7); state.accuracy+=Math.round(quality*14); state.integrity-=Math.round((1-quality)*8); }
  if(type==='signal'){ state.energy-=Math.round(10-quality*6); state.accuracy+=Math.round(quality*10); state.science+=Math.round(quality*8); }
  if(type==='sequence'){ state.energy-=Math.round(14-quality*8); state.integrity+=Math.round(quality*7-(1-quality)*8); }
  clampResources(state);
  state.skill=null;
  addLog(state,message);
  advanceAfterEvent(context,state,message);
}
function advanceAfterEvent(context,state,message){
  state.eventIndex++; state.currentEvent=null; state.phase='travel'; state.message=message;
  context.clock.resume();
}
function applyEffects(state,effects){
  for(const [key,value] of Object.entries(effects)) state[key]=(state[key]||0)+value;
  clampResources(state);
}
function clampResources(state){
  state.fuel=Math.max(0,state.fuel);
  state.energy=THREE.MathUtils.clamp(state.energy,0,115);
  state.integrity=THREE.MathUtils.clamp(state.integrity,0,115);
  state.accuracy=THREE.MathUtils.clamp(state.accuracy,0,115);
  state.science=Math.max(0,state.science);
}
function finish(context,state){
  state.phase='complete'; context.clock.pause();
  const score=Math.round(THREE.MathUtils.clamp(
    state.accuracy*0.4+Math.min(state.fuel,110)*0.15+state.energy*0.1+state.integrity*0.17+Math.min(state.science,70)*0.24,0,100));
  state.score=score;
  state.message=score>=82?`Arrivo su ${state.destination.name} eccellente. Punteggio: ${score}/100.`
    :score>=62?`Missione su ${state.destination.name} riuscita. Punteggio: ${score}/100.`
    :`Arrivo duro su ${state.destination.name}, ma riuscito. Punteggio: ${score}/100.`;
  addLog(state,state.message);
}
function addLog(state,entry){ state.log=[...state.log.slice(-4),entry]; }
function positionShip(context,state){
  const t=THREE.MathUtils.clamp(state.progress,0,1);
  const position=state.curve.getPoint(t);
  const ahead=state.curve.getPoint(Math.min(1,t+0.004));
  state.ship.position.copy(position);
  if(ahead.distanceToSquared(position)>0.000001) state.ship.lookAt(ahead);
  const distance=context.camera.position.distanceTo(position);
  // Scala stabile nelle viste ravvicinate: derivarla dalla distanza camera
  // crea un feedback positivo (camera lontana -> nave enorme -> camera ancora più lontana).
  const scale=state.cameraMode==='map'
    ? THREE.MathUtils.clamp(distance*0.012,0.032,0.12)
    : 0.032;
  state.ship.scale.setScalar(scale);
  const {flames,habitatRing,beacon,exterior,cockpit}=state.ship.userData;
  habitatRing.rotation.z += 0.004;
  beacon.material.color.setHex(Math.sin(performance.now()*0.008)>0?0xff3344:0x550811);
  const pulse=0.88+Math.sin(performance.now()*0.018)*0.12;
  for(const flame of flames){ flame.scale.set(1,pulse,1); flame.visible=state.phase==='travel'; }
  const inCockpit=state.cameraMode==='cockpit';
  exterior.visible=!inCockpit;
  cockpit.visible=inCockpit;
}
function updateCamera(context,state,deltaSeconds=1/60){
  if(state.cameraMode==='map') return;
  const shipPosition=state.ship.position;
  const forward=new THREE.Vector3(0,0,1).applyQuaternion(state.ship.quaternion);
  const up=new THREE.Vector3(0,1,0).applyQuaternion(state.ship.quaternion);
  const side=new THREE.Vector3(1,0,0).applyQuaternion(state.ship.quaternion);
  const scale=state.ship.scale.x;
  if(state.cameraMode==='cockpit'){
    context.controls.enabled=false;
    const vibration=Math.sin(performance.now()*0.012)*0.00003;
    // Occhio arretrato rispetto all'origine: con cruscotto/montanti a z locale ~1
    // e scala nave 0.032, -0.018 equivale a circa -0.56 unità locali. Così entrano
    // in quadro arco superiore, console laterali, cloche e piedistallo.
    const eye=shipPosition.clone().addScaledVector(forward,-0.018).addScaledVector(up,0.012+vibration);
    context.camera.position.copy(eye);
    context.camera.fov=68;
    context.camera.updateProjectionMatrix();
    const lookDir=forward.clone()
      .applyAxisAngle(up,state.cockpitYaw||0)
      .applyAxisAngle(side,state.cockpitPitch||0);
    context.camera.lookAt(eye.clone().add(lookDir));
    return;
  }
  // Vista esterna orbitale: la nave resta il target, l'utente può girarle intorno
  // e zoomare. Dopo alcuni secondi senza input, riprende una lenta orbita cinematografica.
  if(!state.cameraInitialized){
    const initial=shipPosition.clone().addScaledVector(forward,-0.34).addScaledVector(up,0.11).addScaledVector(side,0.14);
    context.camera.position.copy(initial);
    state.cameraInitialized=true;
    state.prevShipPosition=shipPosition.clone();
  } else if(state.prevShipPosition){
    const shipDelta=shipPosition.clone().sub(state.prevShipPosition);
    context.camera.position.add(shipDelta);
    state.prevShipPosition.copy(shipPosition);
  }
  context.controls.target.copy(shipPosition);
  const idleMs=performance.now()-(state.lastCameraInteraction||0);
  if(!state.cameraInteracting && idleMs>3500){
    const offset=context.camera.position.clone().sub(shipPosition);
    const angle=Math.min(deltaSeconds,0.1)*0.07; // orbita lenta, circa 90 secondi per giro
    offset.applyAxisAngle(new THREE.Vector3(0,1,0),angle);
    context.camera.position.copy(shipPosition).add(offset);
  }
  context.controls.enabled=true;
  context.controls.update();
  context.camera.lookAt(shipPosition.clone().addScaledVector(forward,0.025));
}
function cleanup(context,state){
  if(state.ship) context.scene.remove(state.ship);
  if(state.trajectory) context.scene.remove(state.trajectory);
  state.ship=null; state.trajectory=null; state.curve=null;
}
