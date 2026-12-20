(() => {
  "use strict";
  const script = document.currentScript;
  const atlas = new Image();
  atlas.src = new URL("boss-atlas-v1.png", script.src).href;
  const cell = 112;
  // The foot anchor is consistent across the directional atlas. These widths are
  // visual only; hitboxes and cover remain in the simulation at (x,y).
  const profiles = {
    spider:  [0, 89, 19, 11.5, .054],
    vampire: [1, 83, 13,  9,   .040],
    dragon:  [2,110, 22, 12,   .047],
    iceking: [3,104, 22,  9,   .027],
    mirror:  [4, 78, 11, 12,   .057]
  };
  function draw(ctx, actor) {
    const p = profiles[actor.kind];
    if (!p || !atlas.complete || atlas.naturalWidth !== cell * 5) return false;
    const [col, size, anchor, cadence, spring] = p;
    const phase = actor.now * (actor.moving ? cadence : 3.2);
    const sign = actor.dir === "left" ? -1 : 1;
    const side = actor.dir === "left" || actor.dir === "right";
    const row = side ? 1 : actor.dir === "up" ? 2 : 0;
    const bob = actor.moving ? Math.abs(Math.sin(phase)) * 3.8 : Math.sin(phase) * 1.15;
    const sway = actor.moving ? Math.sin(phase) * spring : Math.sin(phase) * .013;
    const cast = !!actor.attack;
    const w = size * (1 + (cast ? .08 : 0) + (actor.moving ? Math.cos(phase * 2) * .026 : 0));
    const h = size * (1 - (cast ? .055 : 0) - (actor.moving ? Math.cos(phase * 2) * .03 : 0));
    ctx.save();
    ctx.translate(actor.x, actor.y);
    ctx.fillStyle = "rgba(10,14,27,.30)";
    ctx.beginPath();
    ctx.ellipse(0, anchor - 7, size * .35 * (1 - bob * .022), size * .092, 0, 0, Math.PI * 2);
    ctx.fill();
    if (cast) {
      const tint = {spider:"#c29de8", vampire:"#ff6b93", dragon:"#ffad46", iceking:"#80e4ff", mirror:"#fff087"}[actor.kind];
      ctx.strokeStyle = tint;
      ctx.globalAlpha *= .58;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(0, anchor - 6, size * .42, size * .14, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha /= .58;
    }
    ctx.translate(side && cast ? sign * 3 : 0, -bob);
    ctx.scale(sign, 1);
    ctx.rotate(sway + (cast && side ? .085 : 0));
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(atlas, col * cell, row * cell, cell, cell, -w / 2, anchor - h, w, h);
    ctx.restore();
    return true;
  }
  window.NightmareBossArt = {draw};
})();

