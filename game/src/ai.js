// Rival AI shot selection: draw to the button (or around a guard, or up
// beside its own counting stone), guard a lead late in the end, or hit a
// takeout when the player is counting and the shot stone is reachable.
// Sweeping is planned per shot: the release speed is discounted for the
// lower swept friction, and main.js only sweeps while the stone is below
// target pace, so a swept draw still stops at the button.
(function () {
  'use strict';
  var A = window.Aurora = window.Aurora || {};
  var S = A.SHEET, P = A.PHYS;

  function powerForSpeed(v) {
    return A.clamp((v - P.minSpeed) / (P.maxSpeed - P.minSpeed), 0.03, 1);
  }
  function angleTo(x, y) {
    return Math.atan2(y - S.centerY, x - S.hackX);
  }
  // Release speed to stop near tx. When the sweepers will work (main.js
  // sweeps until farHogX + 170), most of the sheet is polished ice, so
  // the same stopping point needs far less initial speed; computing the
  // speed as if unswept and then sweeping sails the stone through the
  // house and out the back.
  function speedFor(tx, sweeping) {
    if (!sweeping) return A.speedToReach(S.hackX, tx);
    var sweepUntil = S.farHogX + 170;
    var sweptDist = Math.max(0, Math.min(tx, sweepUntil) - S.hackX);
    var plainDist = Math.max(0, tx - sweepUntil);
    return Math.sqrt(2 * P.friction *
      (P.sweepFrictionMul * sweptDist + plainDist));
  }

  // Returns {angle, power01, spin, label, sweepPlan} for the rival (team 1).
  A.chooseAiShot = function (G) {
    var stones = G.stones.filter(function (s) { return s.inPlay; });
    var score = A.scoreEnd(stones);
    var mine = stones.filter(function (s) { return s.team === 1; });
    var theirs = stones.filter(function (s) { return s.team === 0; });
    var deliveriesLeft = G.totalDeliveries - G.delivery; // including this one
    var lastStone = deliveriesLeft === 1;
    var err = 0.011; // aim error scale, radians
    var shot = null;

    function draw(tx, ty, label) {
      var spin = A.rng() < 0.5 ? -0.7 : 0.7;
      var sweepPlan = A.rng() < 0.75;
      // Aim off to the side the curl will bring the stone back from;
      // sweeping holds the stone straighter, so it needs less offset.
      var aimY = ty - spin * (sweepPlan ? 54 : 82);
      var v = speedFor(tx, sweepPlan) * A.rand(0.985, 1.02);
      return {
        angle: angleTo(tx, aimY) + A.gauss() * err,
        power01: powerForSpeed(v),
        spin: spin, label: label,
        sweepPlan: sweepPlan, targetX: tx
      };
    }
    function takeout(target, label) {
      var spin = A.rng() < 0.5 ? -0.35 : 0.35;
      var sweepPlan = A.rng() < 0.4;
      var aimY = target.y - spin * (sweepPlan ? 14 : 30);
      // Hitting weight: well past draw weight for the target's x, with
      // the same sweep discount so sweeping does not add a second boost.
      var v = speedFor(target.x, sweepPlan) * A.rand(1.28, 1.45);
      return {
        angle: angleTo(target.x, aimY) + A.gauss() * err * 1.15,
        power01: powerForSpeed(v),
        spin: spin, label: label,
        sweepPlan: sweepPlan,
        // Pace target well past the stone: sweeping must not ease off
        // before impact, it only trims a genuinely overcooked hit.
        targetX: target.x + 170
      };
    }
    function guard() {
      // Just past the far hog line: the house's front edge is only ~45px
      // beyond it, so a centre guard thrown deeper lands in the house
      // instead of the free-guard zone.
      var gx = S.farHogX + A.rand(14, 24);
      var gy = S.centerY + (A.rng() < 0.5 ? -1 : 1) * A.rand(18, 54);
      var sweepPlan = A.rng() < 0.6;
      var v = speedFor(gx, sweepPlan) * A.rand(0.995, 1.012);
      return {
        angle: angleTo(gx, gy) + A.gauss() * err,
        power01: powerForSpeed(v),
        spin: A.rand(-0.2, 0.2), label: 'Guard',
        sweepPlan: sweepPlan, targetX: gx
      };
    }

    var closestTheirs = null, bestD = Infinity;
    theirs.forEach(function (s) {
      if (!A.inHouse(s)) return;
      var d = A.dist(s.x, s.y, A.HOUSE.x, A.HOUSE.y);
      if (d < bestD) { bestD = d; closestTheirs = s; }
    });
    var guardsTheirs = theirs.filter(function (s) { return A.inFreeGuardZone(s); });
    var protectedByGuard = closestTheirs && guardsTheirs.some(function (g) {
      return Math.abs(g.y - closestTheirs.y) < 44 && g.x < closestTheirs.x;
    });

    // Free-guard zone: during the first deliveries, removing a player
    // guard resets the end and forfeits the stone, so never call a
    // takeout whose line runs through one — draw instead.
    var earlyDelivery = G.delivery < A.MATCH.freeGuardDeliveries;
    var fgzRisk = earlyDelivery && guardsTheirs.length > 0;

    if (score.team === 0 && closestTheirs) {
      // Player is counting: remove the shot stone if it is reachable.
      if (!protectedByGuard && !fgzRisk &&
          (score.points >= 2 || lastStone || A.rng() < 0.72)) {
        shot = takeout(closestTheirs, 'Takeout');
      } else if (protectedByGuard) {
        // Draw around the guard, to the far side of the button.
        var side = guardsTheirs[0].y < S.centerY ? 1 : -1;
        shot = draw(A.HOUSE.x + A.rand(-6, 30), S.centerY + side * A.rand(38, 66), 'Draw around');
      } else {
        shot = draw(A.HOUSE.x + A.rand(-14, 14), S.centerY + A.rand(-30, 30), 'Draw');
      }
    } else if (score.team === 1) {
      // Rival counting: guard the lead late, otherwise add another counter.
      if (deliveriesLeft <= 3 && A.rng() < 0.65) shot = guard();
      else if (mine.length && A.rng() < 0.4) {
        var c = mine[0];
        shot = draw(c.x + A.rand(-34, 34), c.y + (c.y < S.centerY ? -40 : 40), 'Draw');
      } else {
        shot = draw(A.HOUSE.x + A.rand(-30, 44), S.centerY + A.rand(-58, 58), 'Draw');
      }
    } else {
      // Blank house: come to the button, or guard first with hammer late.
      if (G.hammer === 1 && deliveriesLeft > 4 && A.rng() < 0.3) shot = guard();
      else shot = draw(A.HOUSE.x + A.rand(-18, 18), S.centerY + A.rand(-34, 34), 'Draw to button');
    }
    return shot;
  };
})();
