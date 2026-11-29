export const WEAPON_DEFS={
  'AK-47':{capacity:26,fireRate:.105,reloadTime:1.65,damage:1,projectiles:1,spread:.012,color:'#c3a76f',reserve:360},
  'MP5':{capacity:30,fireRate:.09,reloadTime:1.35,damage:.8,projectiles:1,spread:.035,color:'#9aa7a0',reserve:150},
  'UMP':{capacity:25,fireRate:.13,reloadTime:1.5,damage:1.1,projectiles:1,spread:.045,color:'#78887f',reserve:125},
  'BIZON':{capacity:64,fireRate:.075,reloadTime:1.9,damage:.62,projectiles:1,spread:.055,color:'#6c896d',reserve:192},
  'SPAS-12':{capacity:8,fireRate:.62,reloadTime:1.8,damage:.24,projectiles:6,spread:.22,color:'#bd9360',reserve:48},
  'M1887':{capacity:2,fireRate:.88,reloadTime:1.5,damage:.3,projectiles:6,spread:.27,color:'#b47c52',reserve:24}
};
export const ENEMY_WEAPON_NAMES=['MP5','UMP','BIZON','SPAS-12','M1887'];
export function createWeapon(name,magazine=null,reserve=null){
  const def=WEAPON_DEFS[name]||WEAPON_DEFS['AK-47'];
  return{name,...def,magazine:magazine??def.capacity,reserve:reserve??def.reserve,reloadRemaining:0};
}
export function advanceReload(weapon,dt){
  if(!weapon||weapon.reloadRemaining<=0)return;
  weapon.reloadRemaining=Math.max(0,weapon.reloadRemaining-dt);
  if(weapon.reloadRemaining===0){const amount=Math.min(weapon.capacity-weapon.magazine,weapon.reserve);weapon.magazine+=amount;weapon.reserve-=amount;}
}
export function startReload(weapon){
  if(!weapon||weapon.reloadRemaining>0||weapon.magazine>=weapon.capacity||weapon.reserve<=0)return false;
  weapon.reloadRemaining=weapon.reloadTime;return true;
}
export function randomEnemyWeapon(){return ENEMY_WEAPON_NAMES[Math.floor(Math.random()*ENEMY_WEAPON_NAMES.length)];}
