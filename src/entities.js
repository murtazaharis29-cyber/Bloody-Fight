import { CONFIG, clamp, distance, circleHitsWall } from './config.js';
import { advanceReload, createWeapon, randomEnemyWeapon, startReload } from './weapons.js';

const random = (min, max) => min + Math.random() * (max - min);
const PATH_CELL = 64;
const DIRECTIONS = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];

function segmentBlocked(a,b,world,radius){
  const minX=Math.min(a.x,b.x)-radius,maxX=Math.max(a.x,b.x)+radius,minY=Math.min(a.y,b.y)-radius,maxY=Math.max(a.y,b.y)+radius,dx=b.x-a.x,dy=b.y-a.y,steps=Math.ceil(Math.hypot(dx,dy)/8);
  for(const wall of world.obstacles||[]){if(maxX<wall.x||minX>wall.x+wall.width||maxY<wall.y||minY>wall.y+wall.height)continue;for(let i=1;i<steps;i++){const t=i/steps,x=a.x+dx*t,y=a.y+dy*t,px=clamp(x,wall.x,wall.x+wall.width),py=clamp(y,wall.y,wall.y+wall.height);if(Math.hypot(x-px,y-py)<radius)return true;}}
  return false;
}
const hasLineOfSight=(a,b,world,radius)=>!segmentBlocked(a,b,world,radius);

function findPath(start,target,world,radius){
  const cols=Math.ceil(world.width/PATH_CELL),rows=Math.ceil(world.height/PATH_CELL),total=cols*rows;
  const cellAt=(x,y)=>Math.max(0,Math.min(cols-1,Math.floor(x/PATH_CELL)))+Math.max(0,Math.min(rows-1,Math.floor(y/PATH_CELL)))*cols;
  const center=(id)=>({x:(id%cols+.5)*PATH_CELL,y:(Math.floor(id/cols)+.5)*PATH_CELL});
  const blocked=new Uint8Array(total);
  for(let id=0;id<total;id++){const p=center(id);if(p.x>world.width-radius||p.y>world.height-radius||circleHitsWall(p.x,p.y,radius,world.obstacles))blocked[id]=1;}
  const nearestOpen=(origin)=>{
    const ox=origin%cols,oy=Math.floor(origin/cols);let best=-1,bestD=Infinity;
    for(let ring=0;ring<=7&&best<0;ring++)for(let y=Math.max(0,oy-ring);y<=Math.min(rows-1,oy+ring);y++)for(let x=Math.max(0,ox-ring);x<=Math.min(cols-1,ox+ring);x++){
      if(Math.max(Math.abs(x-ox),Math.abs(y-oy))!==ring)continue;const id=y*cols+x;if(blocked[id])continue;
      const p=center(id),d=(p.x-origin%cols*PATH_CELL)**2+(p.y-Math.floor(origin/cols)*PATH_CELL)**2;if(d<bestD){bestD=d;best=id;}
    }
    return best;
  };
  let from=cellAt(start.x,start.y),to=cellAt(target.x,target.y);
  if(blocked[from])from=nearestOpen(from);if(blocked[to])to=nearestOpen(to);if(from<0||to<0)return[];
  if(from===to)return[];
  const parent=new Int32Array(total);parent.fill(-2);parent[from]=-1;
  const queue=new Int32Array(total);let head=0,tail=0;queue[tail++]=from;
  while(head<tail&&parent[to]===-2){const current=queue[head++],cx=current%cols,cy=Math.floor(current/cols);
    for(const [dx,dy] of DIRECTIONS){const nx=cx+dx,ny=cy+dy;if(nx<0||ny<0||nx>=cols||ny>=rows)continue;const next=ny*cols+nx;if(blocked[next]||parent[next]!==-2)continue;
      if(dx&&dy&&(blocked[cy*cols+nx]||blocked[ny*cols+cx]))continue;if(segmentBlocked(center(current),center(next),world,radius))continue;parent[next]=current;queue[tail++]=next;
    }
  }
  if(parent[to]===-2)return[];
  const path=[];for(let id=to;id!==from;id=parent[id])path.push(center(id));path.reverse();return path;
}

export class Player {
  constructor(x, y) { this.x=x; this.y=y; this.radius=CONFIG.player.radius; this.health=100; this.angle=0; this.cooldown=0; this.flash=0;this.muzzleFlash=0;this.walk=0;this.inventory=[createWeapon('AK-47'),null];this.activeSlot=0; }
  get activeWeapon(){return this.inventory[this.activeSlot];}
  reload(){return startReload(this.activeWeapon);}
  switchWeapon(){if(!this.inventory[1-this.activeSlot])return false;this.activeSlot=1-this.activeSlot;return true;}
  update(dt, input, world) {
    let x=(input.has('d')?1:0)-(input.has('a')?1:0), y=(input.has('s')?1:0)-(input.has('w')?1:0); const len=Math.hypot(x,y)||1;
    const speed=CONFIG.player.speed*(input.has('shift')?CONFIG.player.sprint:1);
    const nextX=clamp(this.x+x/len*speed*dt,this.radius,world.width-this.radius);if(!circleHitsWall(nextX,this.y,this.radius,world.obstacles))this.x=nextX;
    const nextY=clamp(this.y+y/len*speed*dt,this.radius,world.height-this.radius);if(!circleHitsWall(this.x,nextY,this.radius,world.obstacles))this.y=nextY;
    this.walk += (Math.abs(x)+Math.abs(y))*dt*9; this.cooldown=Math.max(0,this.cooldown-dt); this.flash=Math.max(0,this.flash-dt);this.muzzleFlash=Math.max(0,this.muzzleFlash-dt);for(const weapon of this.inventory)advanceReload(weapon,dt);
  }
  damage(amount) { this.health=Math.max(0,this.health-amount); this.flash=.18; }
}

export class Enemy {
  constructor(x,y,wave,coverRoom=null) { this.x=x; this.y=y; this.radius=CONFIG.enemy.radius; this.health=wave>=7?3:2; this.maxHealth=this.health; this.speed=CONFIG.enemy.speed+wave*2; this.attack=CONFIG.waves[wave-1].damage; this.active=false; this.coverRoom=coverRoom; this.weapon=createWeapon(randomEnemyWeapon());this.mp5Weapon=this.weapon.name==='MP5'?this.weapon:createWeapon('MP5');this.shotgunWeapon=['SPAS-12','M1887'].includes(this.weapon.name)?this.weapon:createWeapon('SPAS-12');this.activeWeapon=this.weapon;this.cooldown=random(.2,1);this.muzzleFlash=0;this.hitFlash=0; this.phase=random(0,6.28); this.angle=0;this.path=[];this.pathTimer=0;this.pathTarget=-1; }
  update(dt, player, world, effects, enemyBullets) {
    this.cooldown-=dt;this.muzzleFlash=Math.max(0,this.muzzleFlash-dt);this.hitFlash=Math.max(0,this.hitFlash-dt);this.phase+=dt*3;advanceReload(this.weapon,dt);if(this.mp5Weapon!==this.weapon)advanceReload(this.mp5Weapon,dt);if(this.shotgunWeapon!==this.weapon&&this.shotgunWeapon!==this.mp5Weapon)advanceReload(this.shotgunWeapon,dt);
    const d=distance(this,player),visible=hasLineOfSight(this,player,world,this.radius+3);
    if(!this.active&&this.coverRoom){
      const r=this.coverRoom,inside=player.x>=r.x-18&&player.x<=r.x+r.width+18&&player.y>=r.y-18&&player.y<=r.y+r.height+18;
      const near=Math.hypot(player.x-r.x-r.width/2,player.y-r.y-r.height/2)<=r.triggerRadius;
      if(inside||near){this.active=true;effects.push({x:this.x,y:this.y,life:.45,max:.45,color:'#ef806b',size:28});}
    }else if(!this.active&&d<=CONFIG.enemy.noticeRange&&visible)this.active=true;
    if(this.active) {
      this.angle=Math.atan2(player.y-this.y,player.x-this.x);
      this.activeWeapon=d<=CONFIG.enemy.shotgunRange?this.shotgunWeapon:d<=CONFIG.enemy.mp5Range?this.mp5Weapon:this.weapon;
      if(this.activeWeapon.magazine<=0)startReload(this.activeWeapon);
      this.pathTimer-=dt;
      const targetCell=Math.floor(player.x/PATH_CELL)+Math.floor(player.y/PATH_CELL)*Math.ceil(world.width/PATH_CELL);
      if(!visible&&(this.pathTimer<=0||this.pathTarget!==targetCell)){this.path=findPath(this,player,world,this.radius+5);this.pathTimer=.38+random(0,.12);this.pathTarget=targetCell;}
      while(this.path.length&&Math.hypot(this.path[0].x-this.x,this.path[0].y-this.y)<this.radius+9)this.path.shift();
      const destination=visible?player:(this.path[0]||player),dd=Math.hypot(destination.x-this.x,destination.y-this.y);
      if(d>88||!visible) {
        const dx=(destination.x-this.x)/(dd||1),dy=(destination.y-this.y)/(dd||1);
        const speedMultiplier=d<=CONFIG.enemy.rushRange?CONFIG.enemy.rushSpeed:d<=CONFIG.enemy.fastRange?CONFIG.enemy.fastSpeed:CONFIG.enemy.distantSpeed;
        const nextX=clamp(this.x+dx*this.speed*speedMultiplier*dt,this.radius,world.width-this.radius);if(!circleHitsWall(nextX,this.y,this.radius,world.obstacles))this.x=nextX;
        const nextY=clamp(this.y+dy*this.speed*speedMultiplier*dt,this.radius,world.height-this.radius);if(!circleHitsWall(this.x,nextY,this.radius,world.obstacles))this.y=nextY;
      }
      if(visible&&d<=CONFIG.enemy.attackRange&&this.cooldown<=0){
        const gun=this.activeWeapon;
        if(gun.reloadRemaining<=0){
          if(gun.magazine<=0)startReload(gun);
          else{
            const shotgun=d<=CONFIG.enemy.shotgunRange,pellets=shotgun?5:1,baseAngle=Math.atan2(player.y-this.y,player.x-this.x),spread=shotgun?gun.spread:gun.spread*.4;
            for(let i=0;i<pellets;i++){const offset=pellets===1?0:(i-(pellets-1)/2)*spread/(pellets-1),angle=baseAngle+offset+(Math.random()-.5)*(shotgun?0.025:0.015);enemyBullets.push({x:this.x+Math.cos(angle)*17,y:this.y+Math.sin(angle)*17,vx:Math.cos(angle)*CONFIG.enemy.projectileSpeed,vy:Math.sin(angle)*CONFIG.enemy.projectileSpeed,damage:this.attack/pellets,life:3,weaponName:gun.name});}
            gun.magazine--;this.muzzleFlash=.09;this.cooldown=shotgun?0.92:d>CONFIG.enemy.mediumRange?0.62:d>CONFIG.enemy.mp5Range?0.3:0.12;
          }
        }
      }
    }
  }
  takeDamage(amount,effects) { this.health-=amount; this.hitFlash=.12; effects.push({x:this.x,y:this.y,life:.35,max:.35,color:'#fa7966',size:20}); return this.health<=0; }
}

export function spawnEnemies(count, player, world) {
  const result=[];
  for(let i=0;i<count;i++){
    const roomIndex=Math.floor(i/2),coverRoom=roomIndex<world.coverRooms.length?world.coverRooms[roomIndex]:null;
    let x,y,tries=0;
    do{
      if(coverRoom){x=random(coverRoom.x+48,coverRoom.x+coverRoom.width-48);y=random(coverRoom.y+48,coverRoom.y+coverRoom.height-48);}
      else{x=random(45,world.width-45);y=random(45,world.height-45);}
      tries++;
    }while((Math.hypot(x-player.x,y-player.y)<230||circleHitsWall(x,y,CONFIG.enemy.radius+4,world.obstacles))&&tries<100);
    result.push(new Enemy(x,y,Math.ceil((count-3)/2),coverRoom));
  }
  return result;
}
