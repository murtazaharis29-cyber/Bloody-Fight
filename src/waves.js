import { CONFIG, stageScale } from './config.js';
import { spawnEnemies } from './entities.js';

const DIRECTIONS=[{dc:1,dr:0,side:1,opposite:3},{dc:-1,dr:0,side:3,opposite:1},{dc:0,dr:1,side:2,opposite:0},{dc:0,dr:-1,side:0,opposite:2}];
function mazeRandom(level){let seed=(level*104729+7919)%2147483647;return()=>{seed=seed*48271%2147483647;return seed/2147483647;};}
function makeWall(x,y,width,height,random,perimeter=false){return{x,y,width,height,lined:!perimeter&&random()<.34,hits:0};}
function addEdgeWalls(walls,x,y,length,vertical,open,random){
  const thickness=22,opening=140;
  const add=(from,to)=>{if(to<=from)return;walls.push(vertical?makeWall(x,y+from,thickness,to-from,random):makeWall(x+from,y,to-from,thickness,random));};
  if(!open){add(0,length);return;}
  const center=length*(.34+random()*.32);add(0,center-opening/2);add(center+opening/2,length);
}
function buildCityMaze(world,index){
  const random=mazeRandom(index),cols=7+Math.min(2,Math.floor((index-1)/5)),rows=5+Math.min(2,Math.floor((index-1)/4));
  const cellWidth=world.width/cols,cellHeight=world.height/rows,total=cols*rows;
  const cells=Array.from({length:total},(_,id)=>{const col=id%cols,row=Math.floor(id/cols);return{id,col,row,x:col*cellWidth,y:row*cellHeight,cx:(col+.5)*cellWidth,cy:(row+.5)*cellHeight,links:[false,false,false,false],distance:-1};});
  const start=cells[(rows-1)*cols+Math.floor(cols/2)],visited=new Uint8Array(total),stack=[start];visited[start.id]=1;
  while(stack.length){const cell=stack[stack.length-1],neighbors=[];for(const d of DIRECTIONS){const col=cell.col+d.dc,row=cell.row+d.dr;if(col>=0&&col<cols&&row>=0&&row<rows){const next=cells[row*cols+col];if(!visited[next.id])neighbors.push([d,next]);}}if(!neighbors.length){stack.pop();continue;}const [d,next]=neighbors[Math.floor(random()*neighbors.length)];cell.links[d.side]=true;next.links[d.opposite]=true;visited[next.id]=1;stack.push(next);}
  const loopCount=Math.floor(total*(.13+Math.min(.08,index*.006)));
  for(let i=0;i<loopCount;i++){const cell=cells[Math.floor(random()*total)],d=DIRECTIONS[Math.floor(random()*DIRECTIONS.length)],col=cell.col+d.dc,row=cell.row+d.dr;if(col<0||col>=cols||row<0||row>=rows)continue;const next=cells[row*cols+col];cell.links[d.side]=true;next.links[d.opposite]=true;}
  start.distance=0;const queue=[start];for(let head=0;head<queue.length;head++){const cell=queue[head];for(const d of DIRECTIONS){if(!cell.links[d.side])continue;const col=cell.col+d.dc,row=cell.row+d.dr,next=cells[row*cols+col];if(next.distance<0){next.distance=cell.distance+1;queue.push(next);}}}
  const walls=[
    {x:0,y:0,width:world.width,height:24,lined:false,hits:0},
    {x:0,y:world.height-24,width:world.width,height:24,lined:false,hits:0},
    {x:0,y:0,width:24,height:world.height,lined:false,hits:0},
    {x:world.width-24,y:0,width:24,height:world.height,lined:false,hits:0}
  ];
  for(let col=1;col<cols;col++)for(let row=0;row<rows;row++){const left=cells[row*cols+col-1];addEdgeWalls(walls,col*cellWidth,row*cellHeight,cellHeight,true,left.links[1],random);}
  for(let row=1;row<rows;row++)for(let col=0;col<cols;col++){const top=cells[(row-1)*cols+col];addEdgeWalls(walls,col*cellWidth,row*cellHeight,cellWidth,false,top.links[2],random);}
  const coverRooms=cells.filter(cell=>cell.id!==start.id&&cell.links.filter(Boolean).length===1).sort((a,b)=>b.distance-a.distance).map(cell=>({x:cell.x,y:cell.y,width:cellWidth,height:cellHeight,centerX:cell.cx,centerY:cell.cy,triggerRadius:Math.min(cellWidth,cellHeight)*.58,cellId:cell.id}));
  world.obstacles=walls;world.coverRooms=coverRooms;world.mazeCells=cells;world.mazeCols=cols;world.mazeRows=rows;world.startPoint={x:start.cx,y:start.cy};
  const farCells=cells.filter(cell=>cell.distance>=Math.max(3,Math.max(...cells.map(c=>c.distance))*.68)&&cell.id!==start.id);
  const exitCell=farCells[(index*13)%Math.max(1,farCells.length)]||cells[total-1];world.exitPoint={x:exitCell.cx,y:exitCell.cy};
}

export class Waves {
  constructor(world,player,startWave=1){this.world=world;this.player=player;this.index=Math.max(1,Math.min(10,startWave));this.enemies=[];this.portal={};this.transition=0;this.setStageSize();this.spawn();}
  setStageSize(){const scale=stageScale(this.index);this.world.width=CONFIG.world.width*scale;this.world.height=CONFIG.world.height*scale;}
  spawn(){const data=CONFIG.waves[this.index-1];buildCityMaze(this.world,this.index);this.player.x=this.world.startPoint.x;this.player.y=this.world.startPoint.y;this.enemies=spawnEnemies(data.count,this.player,this.world);this.portal={...this.world.exitPoint,radius:35};this.transition=0;}
  get complete(){return this.enemies.length===0;}
  update(dt){if(this.transition>0){this.transition-=dt;if(this.transition<=0){if(this.index<10){this.index++;this.setStageSize();this.player.health=100;this.spawn();}else this.transition=-1;}}}
  tryPortal(){if(this.complete&&this.transition===0&&Math.hypot(this.player.x-this.portal.x,this.player.y-this.portal.y)<this.portal.radius+this.player.radius){this.transition=2;return true;}return false;}
}
