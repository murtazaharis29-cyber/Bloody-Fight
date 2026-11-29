import { CONFIG, clamp, distance, pointHitsWall, stageScale } from './config.js';
import { AudioManager } from './audio.js';
import { medkitHealAmount, registerWallHit } from './config.js';
import { createWeapon, startReload } from './weapons.js';
import { Player } from './entities.js';
import { Input } from './input.js';
import { Renderer } from './renderer.js';
import { UI } from './ui.js';
import { Waves } from './waves.js';

const canvas=document.querySelector('#game'),gameFrame=document.querySelector('#gameFrame'),gameLayout=document.querySelector('#gameLayout');
const input=new Input(canvas),renderer=new Renderer(canvas),ui=new UI(),audio=new AudioManager();
const world={...CONFIG.world},progressKey='wildlight.progress.v1';
let player,waves,effects=[],bullets=[],enemyBullets=[],medkits=[],weaponDrops=[],state='menu',last=performance.now(),shownWave=1,screenFlash=0,damageFlash=0,hitDirection=null;
function loadProgress(){try{const p=JSON.parse(localStorage.getItem(progressKey)||'{}');return{currentWave:clamp(Number(p.currentWave)||1,1,10),clearedThrough:clamp(Number(p.clearedThrough)||0,0,10),hasSave:Boolean(p.hasSave||p.currentWave)};}catch{return{currentWave:1,clearedThrough:0,hasSave:false};}}
let savedProgress=loadProgress();
function fitStageViewport(level=savedProgress.currentWave){
  if(window.innerWidth<=850){gameLayout.style.width='';gameLayout.style.maxWidth='';gameFrame.style.height='';gameFrame.style.aspectRatio='';return;}
  const fullscreen=document.fullscreenElement===gameLayout,progress=clamp((level-1)/9,0,1),available=fullscreen?window.innerWidth:document.querySelector('.shell').clientWidth,layoutWidth=available*(.70+.30*progress);
  gameLayout.style.width=`${layoutWidth}px`;gameLayout.style.maxWidth=fullscreen?'none':'100%';gameFrame.style.aspectRatio='auto';
  requestAnimationFrame(()=>{const height=fullscreen?window.innerHeight:gameFrame.clientWidth*9/16;gameFrame.style.height=`${height}px`;});
}
function saveProgress(currentWave,clearedThrough=Math.max(savedProgress.clearedThrough,currentWave-1)){
  savedProgress={currentWave:clamp(currentWave,1,10),clearedThrough:clamp(clearedThrough,0,10),hasSave:true};
  try{localStorage.setItem(progressKey,JSON.stringify(savedProgress));}catch{}
  ui.updateSavedProgress(savedProgress);
}
function reset(startWave=1){
  world.width=CONFIG.world.width;world.height=CONFIG.world.height;player=new Player(world.width*.5,world.height*.77);waves=new Waves(world,player,startWave);
  effects=[];bullets=[];enemyBullets=[];medkits=[];weaponDrops=[];shownWave=waves.index;screenFlash=0;damageFlash=0;hitDirection=null;
  saveProgress(waves.index);fitStageViewport(waves.index);ui.showStageBanner(`LEVEL ${String(waves.index).padStart(2,'0')} START`);
  ui.el.end.classList.add('hidden');ui.el.pause.classList.add('hidden');ui.el.intro.classList.add('hidden');ui.hideLevels();
  state='playing';last=performance.now();canvas.requestPointerLock?.();
}
function makeBloodBurst(enemy){
  const particles=Array.from({length:9},()=>{const angle=Math.random()*Math.PI*2,speed=25+Math.random()*95;return{x:enemy.x,y:enemy.y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed-25,radius:1.4+Math.random()*1.7};});
  effects.push({life:.62,max:.62,particles});
}
function wallAlongSegment(x1,y1,x2,y2){
  const steps=Math.ceil(Math.hypot(x2-x1,y2-y1)/6);
  for(let i=1;i<=steps;i++){const t=i/steps,x=x1+(x2-x1)*t,y=y1+(y2-y1)*t;const wall=world.obstacles.find(w=>x>=w.x&&x<=w.x+w.width&&y>=w.y&&y<=w.y+w.height);if(wall)return wall;}
  return null;
}
function hitWall(wall,x,y){
  effects.push({x,y,life:.2,max:.2,color:wall.lined?'#c9d19d':'#d4d89b',size:9});
  if(!wall.lined)return;
  audio.wallHit();
  if(registerWallHit(wall)){world.obstacles.splice(world.obstacles.indexOf(wall),1);audio.wallBreak();ui.showToast('LINED WALL BROKEN');effects.push({x,y,life:.55,max:.55,color:'#c4b99b',size:26});}
}
function shoot(){
  const gun=player.activeWeapon;if(!gun||player.cooldown>0||gun.reloadRemaining>0)return;
  if(gun.magazine<=0){if(!player.reload())ui.showToast('OUT OF AMMO');else ui.showToast('RELOADING');return;}
  const dpr=renderer.dpr,scale=stageScale(waves.index),zoom=Math.max(renderer.w/(850*scale),renderer.h/(620*scale)),vw=renderer.w/zoom,vh=renderer.h/zoom;
  const cx=clamp(player.x-vw/2,0,Math.max(0,world.width-vw)),cy=clamp(player.y-vh/2,0,Math.max(0,world.height-vh));
  const tx=input.pointer.x/dpr/zoom+cx,ty=input.pointer.y/dpr/zoom+cy,dx=tx-player.x,dy=ty-player.y,len=Math.hypot(dx,dy)||1;
  player.angle=Math.atan2(dy,dx);const count=gun.projectiles;
  for(let i=0;i<count;i++){const offset=count===1?0:(i-(count-1)/2)*gun.spread/(count-1),angle=player.angle+offset+(Math.random()-.5)*(count>1 ? .025 : .012);bullets.push({x:player.x+Math.cos(angle)*19,y:player.y+Math.sin(angle)*19,vx:Math.cos(angle)*550,vy:Math.sin(angle)*550,damage:gun.damage,weaponName:gun.name,life:1.2});}
  gun.magazine--;player.cooldown=gun.fireRate;player.muzzleFlash=.08;audio.playerShot(gun.name);
}
function nearbyDrop(){return weaponDrops.map((drop,index)=>({drop,index,d:distance(drop,player)})).filter(x=>x.d<58).sort((a,b)=>a.d-b.d)[0]||null;}
function interactWeapon(){
  const nearby=nearbyDrop();
  if(nearby){const {drop,index}=nearby,empty=player.inventory.findIndex(slot=>!slot);
    if(empty>=0){player.inventory[empty]=drop.weapon;player.activeSlot=empty;weaponDrops.splice(index,1);}
    else{const old=player.activeWeapon;player.inventory[player.activeSlot]=drop.weapon;drop.weapon=old;drop.phase=Math.random()*6.28;}
    player.cooldown=0;audio.pickup();ui.showToast(empty>=0?`${player.activeWeapon.name} PICKED UP`:`${player.activeWeapon.name} EQUIPPED`);return;
  }
  if(player.switchWeapon()){player.cooldown=0;audio.pickup();ui.showToast(`${player.activeWeapon.name} EQUIPPED`);}
}
function update(dt){
  if(state!=='playing')return;screenFlash=Math.max(0,screenFlash-dt);damageFlash=Math.max(0,damageFlash-dt);if(hitDirection)hitDirection.time-=dt;
  if(waves.transition>0){
    waves.update(dt);
    if(waves.index!==shownWave){shownWave=waves.index;enemyBullets=[];bullets=[];medkits=[];weaponDrops=[];effects=[];screenFlash=.48;saveProgress(shownWave);fitStageViewport(shownWave);ui.showStageBanner(`LEVEL ${String(shownWave).padStart(2,'0')} START`);}
    if(waves.transition===-1){state='victory';saveProgress(10,10);ui.end(true,10);}
    ui.update({player,waves},dt);return;
  }
  player.update(dt,input,world);
  const scale=stageScale(waves.index),zoom=Math.max(renderer.w/(850*scale),renderer.h/(620*scale)),cx=clamp(player.x-renderer.w/zoom/2,0,Math.max(0,world.width-renderer.w/zoom)),cy=clamp(player.y-renderer.h/zoom/2,0,Math.max(0,world.height-renderer.h/zoom));
  player.angle=Math.atan2(input.pointer.y/renderer.dpr/zoom+cy-player.y,input.pointer.x/renderer.dpr/zoom+cx-player.x);
  for(const e of waves.enemies){const previousCount=enemyBullets.length;e.update(dt,player,world,effects,enemyBullets);if(enemyBullets.length>previousCount)audio.enemyShot(e.activeWeapon?.name);}
  if(input.down)shoot();
  for(const b of bullets){
    const oldX=b.x,oldY=b.y;b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;
    const wall=wallAlongSegment(oldX,oldY,b.x,b.y);if(wall){hitWall(wall,b.x,b.y);b.life=0;continue;}
    for(const e of waves.enemies){if(distance(b,e)<e.radius+4){b.life=0;if(e.takeDamage(b.damage,effects)){waves.enemies.splice(waves.enemies.indexOf(e),1);makeBloodBurst(e);audio.enemyDown();const droppedGun=e.activeWeapon||e.weapon;weaponDrops.push({x:e.x,y:e.y,phase:Math.random()*6.28,weapon:createWeapon(droppedGun.name,droppedGun.magazine,droppedGun.reserve)});const heal=medkitHealAmount(player.health);if(heal)medkits.push({x:e.x,y:e.y,phase:Math.random()*6.28,heal});effects.push({x:e.x,y:e.y,life:.6,max:.6,color:'#c5e66b',size:30});}break;}}
  }
  bullets=bullets.filter(b=>b.life>0);
  for(const b of enemyBullets){
    const oldX=b.x,oldY=b.y;b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;
    if(wallAlongSegment(oldX,oldY,b.x,b.y))b.life=0;
    else if(distance(b,player)<player.radius+4){b.life=0;player.damage(b.damage);damageFlash=.55;hitDirection={angle:Math.atan2(-b.vy,-b.vx),time:.75};audio.playerHit();effects.push({x:player.x,y:player.y,life:.34,max:.34,color:'#ff785f',size:22});}
  }
  enemyBullets=enemyBullets.filter(b=>b.life>0);
  for(const m of medkits){if(distance(m,player)<26){player.health=Math.min(100,player.health+m.heal);m.collected=true;ui.showToast('MEDKIT COLLECTED');effects.push({x:player.x,y:player.y,life:.45,max:.45,color:'#c5e66b',size:27});}}
  medkits=medkits.filter(m=>!m.collected);
  if(waves.tryPortal()){screenFlash=.18;ui.showToast('EXIT REACHED - NEXT WAVE IN 2 SECONDS');}
  if(player.health<=0){state='gameover';ui.end(false,waves.index);}
  ui.update({player,waves},dt);
}
function frame(now){const dt=Math.min((now-last)/1000,.05);last=now;if(state==='playing')update(dt);else ui.update({player:player||{health:100},waves:waves||{index:1,enemies:[],complete:false}},dt);if(player&&waves){const near=state==='playing'?nearbyDrop():null,pickupPrompt=near?`F  ${player.inventory.some(Boolean)&&player.inventory.every(Boolean)?'SWAP':'PICK UP'} ${near.drop.weapon.name}`:player.inventory[1]?`F  SWITCH TO ${player.inventory[1-player.activeSlot]?.name||'OTHER GUN'}`:'';renderer.draw({player,waves,effects,bullets,enemyBullets,medkits,weaponDrops,pickupPrompt,input,world,screenFlash,damageFlash,hitDirection},dt);}requestAnimationFrame(frame);}
document.querySelector('#startButton').addEventListener('click',()=>{saveProgress(1,savedProgress.clearedThrough);audio.start();reset(1);});
document.querySelector('#resumeGameButton').addEventListener('click',()=>{if(savedProgress.hasSave){audio.start();reset(savedProgress.currentWave);}});
document.querySelector('#levelSelectButton').addEventListener('click',()=>ui.renderLevels(savedProgress,level=>{saveProgress(level,savedProgress.clearedThrough);audio.start();reset(level);}));
document.querySelector('#closeLevelsButton').addEventListener('click',()=>ui.hideLevels());
document.querySelector('#restartButton').addEventListener('click',()=>{audio.start();reset(waves?.index||savedProgress.currentWave);});
document.querySelector('#resumeButton').addEventListener('click',()=>{state='playing';ui.el.pause.classList.add('hidden');last=performance.now();});
document.querySelector('#fullscreenButton').addEventListener('click',()=>gameLayout.requestFullscreen?.());
document.querySelector('#soundButton').addEventListener('click',e=>{audio.enabled=!audio.enabled;e.currentTarget.style.opacity=audio.enabled?'1':'.45';e.currentTarget.title=audio.enabled?'Mute sound':'Enable sound';});
window.addEventListener('resize',()=>fitStageViewport(waves?.index||savedProgress.currentWave));
document.addEventListener('fullscreenchange',()=>fitStageViewport(waves?.index||savedProgress.currentWave));
window.addEventListener('keydown',e=>{
  if(e.key==='Escape'){if(!ui.el.levelSelect.classList.contains('hidden'))ui.hideLevels();else if(state==='playing'){state='paused';ui.el.pause.classList.remove('hidden');document.exitPointerLock?.();}else if(state==='paused'){state='playing';ui.el.pause.classList.add('hidden');last=performance.now();}}
  if(state==='playing'&&!e.repeat&&e.key.toLowerCase()==='f')interactWeapon();
  if(state==='playing'&&!e.repeat&&e.key.toLowerCase()==='r'){if(player.reload())ui.showToast('RELOADING');else if(player.activeWeapon?.reserve<=0)ui.showToast('OUT OF AMMO');}
});
canvas.addEventListener('pointerdown',()=>{if(state==='playing'&&document.pointerLockElement!==canvas)canvas.requestPointerLock?.();});
document.addEventListener('pointerlockchange',()=>{if(state==='playing'&&document.pointerLockElement===canvas){canvas.addEventListener('mousemove',lockedAim);}else canvas.removeEventListener('mousemove',lockedAim);});
function lockedAim(e){input.pointer.x+=e.movementX*renderer.dpr;input.pointer.y+=e.movementY*renderer.dpr;input.pointer.x=clamp(input.pointer.x,0,renderer.w);input.pointer.y=clamp(input.pointer.y,0,renderer.h);}
ui.updateSavedProgress(savedProgress);ui.configureStart(savedProgress);fitStageViewport(savedProgress.currentWave);
requestAnimationFrame(frame);
