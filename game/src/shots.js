// Deterministic screenshot scenes (?shot=cover|play|end|match&seed=n).
// Each sets up a rich, frozen mid-match moment using the game's own state
// and renderer: house, both teams' stones, brush trail, end/hammer/score.
(function () {
  'use strict';
  var A = window.Aurora = window.Aurora || {};

  function addStone(G, team, x, y, angle) {
    var st = A.newStone(team, x, y);
    st.angle = angle || 0.6;
    st.thrown = true;
    G.stones.push(st);
    return st;
  }

  // Lay brush-polish stamps along a gentle curve, as sweeping would leave.
  function brushCurve(G, x0, y0, x1, y1, bend, alpha) {
    var n = 46;
    for (var i = 0; i < n; i++) {
      var t = i / (n - 1);
      var x = A.lerp(x0, x1, t);
      var y = A.lerp(y0, y1, t) + Math.sin(t * Math.PI) * bend;
      var dx = x1 - x0, dy = (y1 - y0) + Math.cos(t * Math.PI) * bend * Math.PI;
      G.brushTrail.push({
        x: x, y: y,
        angle: Math.atan2(dy, dx) + (i % 2 ? 0.5 : -0.5),
        alpha: alpha * (0.35 + 0.65 * t)
      });
    }
  }

  function base(G) {
    G.frozen = true;
    G.time = 12.3;
    G.showHelp = false;
    G.paused = false;
  }

  A.applyShot = function (G, name) {
    base(G);
    if (name === 'cover') {
      G.end = 3; G.hammer = 0;
      G.scores = [[2, 0], [0, 1]]; G.totals = [2, 1];
      G.delivery = 8; G.stonesLeft = [2, 2]; G.currentTeam = 0;
      G.stats = { thrown: 16, inHouse: 6, takeouts: 2, guards: 3, sweepSeconds: 18.4 };
      addStone(G, 0, 1026, 390, 0.4);   // teal on the button
      addStone(G, 1, 1068, 430, 2.1);   // coral counting second
      addStone(G, 0, 980, 454, 1.2);
      addStone(G, 1, 1102, 348, 5.0);
      addStone(G, 0, 872, 330, 0.9);    // teal guard
      addStone(G, 1, 866, 462, 3.3);    // coral guard
      addStone(G, 1, 934, 320, 2.8);    // coral, front of house (4v4 thrown)
      var sliding = addStone(G, 0, 692, 380, 0.8);
      sliding.vx = 215; sliding.vy = -8; sliding.spin = 0.6;
      sliding.trail = [];
      for (var i = 0; i < 22; i++) {
        sliding.trail.push({ x: 692 - i * 17, y: 380 + Math.sin(i / 5) * 7 + i * 1.4 });
      }
      G.delivered = sliding;
      G.state = 'sliding';
      G.sweeping = true;
      brushCurve(G, 330, 448, 726, 372, -34, 0.95);
      G.message = 'SWEEP! Hold SPACE to carry it to the house';
    } else if (name === 'play') {
      G.end = 2; G.hammer = 1;
      G.scores = [[2], [0]]; G.totals = [2, 0];
      G.delivery = 6; G.stonesLeft = [3, 3]; G.currentTeam = 0;
      G.stats = { thrown: 9, inHouse: 4, takeouts: 1, guards: 2, sweepSeconds: 9.6 };
      addStone(G, 1, 1046, 408, 1.9);   // coral shot stone
      addStone(G, 0, 868, 362, 0.5);    // teal guard
      addStone(G, 1, 972, 450, 4.2);
      addStone(G, 0, 1090, 342, 2.6);
      addStone(G, 1, 884, 300, 5.5);
      G.state = 'aim';
      G.aimAngle = -0.078;
      G.power01 = 0.425;
      G.curl = 0.75;
      brushCurve(G, 420, 452, 796, 382, -26, 0.55);
      G.message = 'Your stone — draw around the guard!';
    } else if (name === 'end') {
      G.end = 3; G.hammer = 0;
      G.scores = [[2, 0, 2], [0, 1, 0]]; G.totals = [4, 1];
      G.delivery = 12; G.stonesLeft = [0, 0]; G.currentTeam = 0;
      G.stats = { thrown: 18, inHouse: 7, takeouts: 3, guards: 3, sweepSeconds: 21.2 };
      var c1 = addStone(G, 0, 1028, 394, 0.4);
      var c2 = addStone(G, 0, 1074, 438, 2.2);
      addStone(G, 1, 962, 342, 4.0);
      addStone(G, 1, 1116, 452, 1.1);
      addStone(G, 0, 868, 356, 0.9);
      addStone(G, 1, 864, 452, 3.0);
      G.lastEndResult = { team: 0, points: 2, counting: [c1, c2] };
      G.nextHammer = 1; // player scored, so the rival takes the hammer
      G.matchDecided = false;
      G.state = 'endSummary';
      brushCurve(G, 380, 440, 1006, 402, -30, 0.6);
      G.message = '';
    } else if (name === 'match') {
      G.end = 4; G.hammer = 1;
      G.scores = [[2, 0, 2, 1], [0, 1, 0, 0]]; G.totals = [5, 1];
      G.delivery = 12; G.stonesLeft = [0, 0]; G.currentTeam = 0;
      G.stats = { thrown: 24, inHouse: 9, takeouts: 4, guards: 4, sweepSeconds: 27.5 };
      addStone(G, 0, 1032, 398, 0.7);
      addStone(G, 1, 1082, 446, 2.4);
      addStone(G, 0, 968, 330, 5.1);
      addStone(G, 1, 868, 366, 1.6);
      addStone(G, 0, 900, 470, 3.8);
      G.state = 'matchOver';
      brushCurve(G, 360, 446, 1000, 406, -32, 0.65);
      G.message = '';
    }
  };
})();
