// Stone physics: ice friction, spin curl, sweeping, and equal-mass
// stone-on-stone collisions (draws, guards, takeouts, raises).
(function () {
  'use strict';
  var A = window.Aurora = window.Aurora || {};
  var P = A.PHYS, S = A.SHEET, R = A.STONE_R;

  function speed(st) { return Math.sqrt(st.vx * st.vx + st.vy * st.vy); }
  A.stoneSpeed = speed;

  // Past a sideline or the back line a stone is dead immediately, mid-slide:
  // it must not stay collidable until the delivery resolves. (A delivery
  // stopping short of the far hog line is still judged at rest, in
  // resolveDelivery, since it may yet touch a stone.)
  function markOutIfPastLines(st) {
    if (!st.inPlay) return;
    if (st.y < S.sideTop - 4 || st.y > S.sideBottom + 4 ||
        st.x > S.backLineX + R || st.x < S.left + 6) {
      st.inPlay = false;
      st.removedOut = true;
      st.vx = 0; st.vy = 0;
    }
  }
  A.markOutIfPastLines = markOutIfPastLines;

  A.newStone = function (team, x, y) {
    return {
      team: team, x: x, y: y, vx: 0, vy: 0,
      spin: 0, angle: A.rand(0, Math.PI * 2),
      inPlay: true, thrown: false, touched: false, removedOut: false, id: 0
    };
  };

  // Advance every moving stone by dt seconds. `sweeping` applies to the
  // delivered stone only. Returns collision events for sound/stats.
  A.stepStones = function (stones, delivered, sweeping, dt) {
    var events = [];
    var sub = 4, h = dt / sub, i, j, k;
    for (k = 0; k < sub; k++) {
      for (i = 0; i < stones.length; i++) {
        var st = stones[i];
        if (!st.inPlay) continue;
        var sp = speed(st);
        if (sp <= 0) continue;
        var isDelivered = st === delivered;
        var fric = P.friction * (isDelivered && sweeping ? P.sweepFrictionMul : 1);
        // Curl grows as the stone slows, like real ice.
        var curl = st.spin * P.curlAccel * A.clamp(1.15 - sp / 380, 0.15, 1);
        if (isDelivered && sweeping) curl *= P.sweepCurlMul;
        var ux = st.vx / sp, uy = st.vy / sp;
        // Perpendicular acceleration (spin sign picks the curl side).
        st.vx += (-uy * curl - ux * fric) * h;
        st.vy += (ux * curl - uy * fric) * h;
        var sp2 = speed(st);
        if (sp2 < P.stopSpeed && sp <= fric * h + P.stopSpeed) {
          st.vx = 0; st.vy = 0;
        }
        st.x += st.vx * h;
        st.y += st.vy * h;
        st.angle += st.spin * h * 0.9;
        markOutIfPastLines(st);
      }
      // Collisions: equal masses, exchange the normal velocity component.
      for (i = 0; i < stones.length; i++) {
        for (j = i + 1; j < stones.length; j++) {
          var a = stones[i], b = stones[j];
          if (!a.inPlay || !b.inPlay) continue;
          var dx = b.x - a.x, dy = b.y - a.y;
          var d2 = dx * dx + dy * dy, min = R * 2;
          if (d2 >= min * min || d2 === 0) continue;
          var d = Math.sqrt(d2), nx = dx / d, ny = dy / d;
          var overlap = (min - d) / 2;
          a.x -= nx * overlap; a.y -= ny * overlap;
          b.x += nx * overlap; b.y += ny * overlap;
          var van = a.vx * nx + a.vy * ny;
          var vbn = b.vx * nx + b.vy * ny;
          var rel = van - vbn;
          if (rel <= 0) continue;
          var impulse = rel * (1 + P.restitution) / 2;
          a.vx -= impulse * nx; a.vy -= impulse * ny;
          b.vx += impulse * nx; b.vy += impulse * ny;
          a.touched = b.touched = true;
          // A struck stone keeps a little of the striker's rotation.
          b.spin = A.clamp(b.spin + a.spin * 0.25, -1, 1);
          events.push({ a: a, b: b, strength: A.clamp(rel / 420, 0, 1) });
        }
      }
      // Collision separation can also push a stone past a line.
      for (i = 0; i < stones.length; i++) markOutIfPastLines(stones[i]);
    }
    return events;
  };

  A.allStopped = function (stones) {
    for (var i = 0; i < stones.length; i++) {
      if (stones[i].inPlay && speed(stones[i]) > 0) return false;
    }
    return true;
  };

  // A stone is out of play past a sideline, past the back line, or (for the
  // delivered stone that touched nothing) short of the far hog line.
  A.outOfPlay = function (st, isDelivered) {
    if (st.y < S.sideTop - 4 || st.y > S.sideBottom + 4) return true;
    if (st.x > S.backLineX + R) return true;
    if (st.x < S.left + 6) return true;
    if (isDelivered && !st.touched && st.x + R < S.farHogX) return true;
    return false;
  };

  A.inHouse = function (st) {
    return A.dist(st.x, st.y, A.HOUSE.x, A.HOUSE.y) - R <= A.HOUSE.outer;
  };
  // Between the far hog line and the tee line, outside the house.
  A.inFreeGuardZone = function (st) {
    return st.x > S.farHogX && st.x < S.teeX && !A.inHouse(st) &&
      st.y > S.sideTop && st.y < S.sideBottom;
  };

  // End scoring: the team with the closest stone in the house scores one
  // for each of its stones closer than the opponent's best.
  A.scoreEnd = function (stones) {
    var best = [Infinity, Infinity], i, d;
    for (i = 0; i < stones.length; i++) {
      var st = stones[i];
      if (!st.inPlay || !A.inHouse(st)) continue;
      d = A.dist(st.x, st.y, A.HOUSE.x, A.HOUSE.y);
      if (d < best[st.team]) best[st.team] = d;
    }
    if (best[0] === Infinity && best[1] === Infinity) {
      return { team: -1, points: 0, counting: [] };
    }
    // An exact tie for shot stone is a blank end: nobody scores and the
    // hammer stays where it is (finishEnd keys off team === -1).
    if (best[0] === best[1]) {
      return { team: -1, points: 0, counting: [] };
    }
    var team = best[0] < best[1] ? 0 : 1;
    var limit = best[1 - team];
    var counting = [];
    for (i = 0; i < stones.length; i++) {
      var s2 = stones[i];
      if (!s2.inPlay || s2.team !== team || !A.inHouse(s2)) continue;
      if (A.dist(s2.x, s2.y, A.HOUSE.x, A.HOUSE.y) < limit) counting.push(s2);
    }
    return { team: team, points: counting.length, counting: counting };
  };

  // Simulate a delivery's path (no collisions) for the aim guide.
  A.predictPath = function (angle, power01, spin) {
    var v = P.minSpeed + (P.maxSpeed - P.minSpeed) * power01;
    var ghost = A.newStone(0, S.hackX, S.centerY);
    ghost.vx = Math.cos(angle) * v;
    ghost.vy = Math.sin(angle) * v;
    ghost.spin = spin;
    var pts = [], h = 1 / 60, guard = 0;
    while (speed(ghost) > 0 && guard++ < 900) {
      A.stepStones([ghost], ghost, false, h);
      if (guard % 5 === 0) pts.push({ x: ghost.x, y: ghost.y });
      if (ghost.x > S.right) break;
    }
    pts.push({ x: ghost.x, y: ghost.y, stop: true });
    return pts;
  };

  // Speed needed to stop near a target x (straight-line approximation).
  A.speedToReach = function (fromX, toX) {
    var d = Math.max(10, toX - fromX);
    return Math.sqrt(2 * P.friction * d);
  };
})();
