export const CONFIG = {
  world: { width: 1700, height: 1060 },
  player: { radius: 14, speed: 185, sprint: 1.55, maxHealth: 100, fireRate: 0.22 },
  enemy: { radius: 13, speed: 52, noticeRange: 1080, attackRange: 1080, mediumRange: 675, fastRange: 675, rushRange: 486, mp5Range: 540, shotgunRange: 270, distantSpeed: 2, fastSpeed: 2.5, rushSpeed: 3.5, attackCooldown: 0.85, projectileSpeed: 350 },
  waves: Array.from({ length: 10 }, (_, i) => ({ count: 5 + i * 2, damage: [5, 12, 15, 15, 15, 16, 17, 18, 19, 20][i], name: ['FIRST LIGHT','THE THICKET','LOW BRANCH','OLD ROAD','BLACKBIRD','THE HOLLOW','DEEP GREEN','NIGHTFALL','LAST MILE','WILDLIGHT'][i] }))
};

export const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const stageScale = (index) => 1 + (index - 1) * .045;
export const medkitHealAmount = (health) => health <= 80 ? (health <= 35 ? 10 : 5) : 0;
export const registerWallHit = (wall) => {
  if (!wall?.lined) return false;
  wall.hits = (wall.hits || 0) + 1;
  return wall.hits >= 10;
};
export const circleHitsWall = (x, y, radius, walls = []) => walls.some(w => {
  const px = clamp(x, w.x, w.x + w.width), py = clamp(y, w.y, w.y + w.height);
  return Math.hypot(x - px, y - py) < radius;
});
export const pointHitsWall = (x, y, walls = []) => walls.some(w => x >= w.x && x <= w.x + w.width && y >= w.y && y <= w.y + w.height);
