// Aurora House — Curling Clash: sheet geometry, teams and tuning constants.
(function () {
  'use strict';
  var A = window.Aurora = window.Aurora || {};

  A.W = 1280;
  A.H = 720;

  // The sheet is drawn left (hack) to right (house), seen from above.
  A.SHEET = {
    left: 24, right: 1256, top: 106, bottom: 694,
    centerY: 400,
    hackX: 150,
    nearHogX: 332,
    farHogX: 842,
    backLineX: 1196,
    teeX: 1035,
    sideTop: 132,
    sideBottom: 668
  };
  A.HOUSE = { x: 1035, y: 400, outer: 148, rings: [148, 98, 52, 19] };
  A.STONE_R = 16;

  A.TEAMS = [
    { id: 0, name: 'You', short: 'YOU', color: '#0fb5a3', dark: '#07776c', light: '#7df0df' },
    { id: 1, name: 'Rival', short: 'RIV', color: '#e5484d', dark: '#9c2430', light: '#ffb3ab' }
  ];

  A.MATCH = {
    ends: 4,            // regulation ends; a tie plays extra ends
    stonesPerEnd: 6,    // stones per team per end
    freeGuardDeliveries: 4
  };

  A.PHYS = {
    friction: 58,          // px/s^2 deceleration on plain ice
    sweepFrictionMul: 0.52, // sweeping polishes the ice ahead of the stone
    curlAccel: 17,         // peak lateral acceleration from spin, px/s^2
    sweepCurlMul: 0.32,    // sweeping also holds the stone straighter
    restitution: 0.92,     // stone-on-stone bounciness
    stopSpeed: 4,          // below this a stone is at rest
    minSpeed: 175,
    maxSpeed: 545
  };

  A.clamp = function (v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); };
  A.dist = function (x1, y1, x2, y2) {
    var dx = x2 - x1, dy = y2 - y1;
    return Math.sqrt(dx * dx + dy * dy);
  };
  A.lerp = function (a, b, t) { return a + (b - a) * t; };
})();
