export class UI {
  constructor(){
    this.el={intro:document.querySelector('#introOverlay'),pause:document.querySelector('#pauseOverlay'),end:document.querySelector('#endOverlay'),toast:document.querySelector('#toast'),banner:document.querySelector('#stageBanner'),levelSelect:document.querySelector('#levelSelectOverlay'),levelGrid:document.querySelector('#levelGrid'),closeLevels:document.querySelector('#closeLevelsButton'),resumeGame:document.querySelector('#resumeGameButton'),levelButton:document.querySelector('#levelSelectButton'),wave:document.querySelector('#waveNumber'),name:document.querySelector('#waveName'),count:document.querySelector('#enemyCount'),progress:document.querySelector('#waveProgress'),health:document.querySelector('#healthText'),bar:document.querySelector('#healthBar'),note:document.querySelector('#healthNote'),exit:document.querySelector('#exitCard'),exitText:document.querySelector('#exitText'),intel:document.querySelector('#intelText'),endTitle:document.querySelector('#endTitle'),endKicker:document.querySelector('#endKicker'),endText:document.querySelector('#endText'),restart:document.querySelector('#restartButton'),savedCleared:document.querySelector('#savedCleared'),savedNext:document.querySelector('#savedNext'),start:document.querySelector('#startButton'),introFoot:document.querySelector('.intro-foot'),weapon:document.querySelector('#weaponName'),ammoMagazine:document.querySelector('#ammoMagazine'),ammoReserve:document.querySelector('#ammoReserve'),reload:document.querySelector('#reloadState')};
    this.toastTime=0;this.bannerTime=0;
  }
  showToast(text){this.el.toast.textContent=text;this.el.toast.classList.remove('hidden');this.toastTime=2.2;}
  showStageBanner(text){this.el.banner.textContent=text;this.el.banner.classList.remove('hidden');this.el.banner.classList.remove('show');requestAnimationFrame(()=>this.el.banner.classList.add('show'));this.bannerTime=1.8;}
  configureStart(progress){
    this.el.start.innerHTML='NEW GAME <span>↗</span>';
    this.el.resumeGame.disabled=!progress.hasSave;
    this.el.resumeGame.innerHTML=`RESUME LEVEL ${String(progress.currentWave).padStart(2,'0')} <span>↗</span>`;
    this.el.introFoot.textContent=`${progress.clearedThrough} LEVELS CLEARED · RESUME LEVEL ${String(progress.currentWave).padStart(2,'0')}`;
  }
  updateSavedProgress(progress){
    this.el.savedCleared.textContent=`${progress.clearedThrough} / 10`;
    this.el.savedNext.textContent=progress.clearedThrough>=10?'ALL LEVELS COMPLETE':`RESUME AT LEVEL ${String(progress.currentWave).padStart(2,'0')}`;
    this.configureStart(progress);
  }
  renderLevels(progress,onSelect){
    const unlocked=progress.clearedThrough>=10?10:Math.max(1,progress.clearedThrough+1);this.el.levelGrid.replaceChildren();
    for(let level=1;level<=10;level++){
      const button=document.createElement('button'),isLocked=level>unlocked,isCleared=level<=progress.clearedThrough;
      button.type='button';button.className=`level-tile${isLocked?' locked':''}${isCleared?' cleared':''}`;button.disabled=isLocked;
      button.innerHTML=`<strong>LEVEL ${String(level).padStart(2,'0')}</strong><span>${isLocked?'LOCKED':isCleared?'CLEARED':level===progress.currentWave?'RESUME POINT':'UNLOCKED'}</span>`;
      if(!isLocked)button.addEventListener('click',()=>onSelect(level));this.el.levelGrid.append(button);
    }
    this.el.levelSelect.classList.remove('hidden');
  }
  hideLevels(){this.el.levelSelect.classList.add('hidden');}
  update(g,dt){
    const w=g.waves,remaining=w.enemies.length;this.el.wave.textContent=String(w.index).padStart(2,'0');
    this.el.name.textContent=['FIRST LIGHT','THE THICKET','LOW BRANCH','OLD ROAD','BLACKBIRD','THE HOLLOW','DEEP GREEN','NIGHTFALL','LAST MILE','WILDLIGHT'][w.index-1];
    this.el.count.textContent=String(remaining).padStart(2,'0');this.el.progress.style.width=`${w.index*10}%`;
    this.el.health.textContent=`${Math.ceil(g.player.health)}%`;this.el.bar.style.height=`${g.player.health}%`;this.el.bar.style.background=g.player.health<30?'#ef806b':'linear-gradient(0deg,#9fd881,#c5e66b)';this.el.note.textContent=g.player.health<30?'CRITICAL':'HEALTH';
    const gun=g.player.activeWeapon;if(gun){this.el.weapon.textContent=gun.name;this.el.ammoMagazine.textContent=gun.magazine;this.el.ammoReserve.textContent=gun.reserve;this.el.reload.classList.toggle('hidden',gun.reloadRemaining<=0);}
    this.el.exit.classList.toggle('active',w.complete);this.el.exitText.textContent=w.complete?'Portal ready · follow arrow':'Clear the area';
    this.el.intel.textContent=w.complete?'The path is clear. Follow the EXIT arrow to the glowing portal.':'Red marks on the radar show enemy positions. Stay alert; alerted enemies keep following.';
    if(this.toastTime>0){this.toastTime-=dt;if(this.toastTime<=0)this.el.toast.classList.add('hidden');}
    if(this.bannerTime>0){this.bannerTime-=dt;if(this.bannerTime<=0){this.el.banner.classList.remove('show');setTimeout(()=>this.el.banner.classList.add('hidden'),280);}}
  }
  end(victory,wave){
    this.el.endKicker.textContent=victory?'FIELD REPORT / COMPLETE':'RUN ENDED';this.el.endTitle.textContent=victory?'You found the light.':'The wild wins.';
    this.el.endText.textContent=victory?'All ten levels cleared. The outpost is yours again.':`You made it through ${Math.max(0,wave-1)} wave${wave===2?'':'s'}.`;
    this.el.restart.innerHTML=`RETRY LEVEL ${String(wave).padStart(2,'0')} <span>↗</span>`;this.el.end.classList.remove('hidden');
  }
}
