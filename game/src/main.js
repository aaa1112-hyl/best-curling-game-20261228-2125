// Aurora House — Curling Clash: match state machine, turn flow, input
// (mouse + full keyboard), sweeping, end scoring and the render loop.
(function () {
  'use strict';
  var A = window.Aurora;
  var S = A.SHEET, P = A.PHYS;

  var G = {
    state: 'title', // title | aim | charging | aiAim | sliding | endSummary | matchOver
    end: 1, hammer: 0, nextHammer: 0,
    scores: [[], []], totals: [0, 0],
    stones: [], delivery: 0, totalDeliveries: A.MATCH.stonesPerEnd * 2,
    currentTeam: 0, stonesLeft: [6, 6],
    aimAngle: 0, power01: 0.55, curl: 0.6,
    delivered: null, sweeping: false,
    brushTrail: [], message: '', messageUntil: 0,
    stats: { thrown: 0, inHouse: 0, takeouts: 0, guards: 0, sweepSeconds: 0 },
    lastEndResult: null, matchDecided: false,
    showHelp: false, paused: false, frozen: false, time: 0,
    aiTimer: 0, aiShot: null, snapshot: null, trailTimer: 0
  };
  A.game = G;

  var canvas, ctx;
  var input = {
    mouseHeld: false, sweepKey: false, sweepButton: false,
    wiggleUntil: 0, lastMouse: null, lastMouseT: 0
  };

  function say(msg, seconds) {
    G.message = msg;
    G.messageUntil = G.time + (seconds || 2.8);
  }

  function teamToThrow() {
    var first = 1 - G.hammer;
    return G.delivery % 2 === 0 ? first : 1 - first;
  }

  function startEnd() {
    G.stones = [];
    G.delivery = 0;
    G.delivered = null;
    G.brushTrail = [];
    G.stonesLeft = [A.MATCH.stonesPerEnd, A.MATCH.stonesPerEnd];
    G.lastEndResult = null;
    beginTurn();
    say('End ' + G.end + ' — ' + A.TEAMS[G.hammer].name + ' ha' +
      (G.hammer === 0 ? 've' : 's') + ' the hammer', 3);
  }

  function startMatch() {
    G.end = 1;
    G.hammer = 0; // player throws last in the first end
    G.scores = [[], []];
    G.totals = [0, 0];
    G.stats = { thrown: 0, inHouse: 0, takeouts: 0, guards: 0, sweepSeconds: 0 };
    G.matchDecided = false;
    // A restart (R, Play again) must never inherit a frozen/paused/help
    // overlay or a held sweep/charge input from the previous match.
    G.paused = false;
    G.showHelp = false;
    G.frozen = false;
    G.sweeping = false;
    input.mouseHeld = false;
    input.sweepKey = false;
    input.sweepButton = false;
    input.wiggleUntil = 0;
    A.audio.slide(0, false);
    startEnd();
  }

  function beginTurn() {
    G.currentTeam = teamToThrow();
    G.power01 = 0.55;
    G.aimAngle = 0;
    G.sweeping = false;
    if (G.currentTeam === 1) {
      G.aiShot = A.chooseAiShot(G);
      G.aimAngle = G.aiShot.angle;
      G.power01 = G.aiShot.power01;
      G.curl = G.aiShot.spin;
      G.aiTimer = 1.15;
      G.state = 'aiAim';
      say('Rival to throw: ' + G.aiShot.label, 2.2);
    } else {
      G.curl = 0.6;
      G.state = 'aim';
      say('Your stone — aim, then hold SPACE to charge', 2.6);
    }
    syncButtons();
  }

  function throwStone(team, angle, power01, spin) {
    // Snapshot for the free-guard-zone rule (full state, so a restore
    // puts spin/touched back exactly as they were).
    G.snapshot = G.stones.map(function (st) {
      st.removedOut = false;
      return {
        st: st, x: st.x, y: st.y, inPlay: st.inPlay, angle: st.angle,
        spin: st.spin, touched: st.touched
      };
    });
    var st = A.newStone(team, S.hackX, S.centerY);
    st.id = G.delivery + 1;
    var v = P.minSpeed + (P.maxSpeed - P.minSpeed) * power01;
    st.vx = Math.cos(angle) * v;
    st.vy = Math.sin(angle) * v;
    st.spin = spin;
    st.thrown = true;
    st.trail = [];
    G.stones.push(st);
    G.delivered = st;
    G.delivery += 1;
    G.stonesLeft[team] -= 1;
    if (team === 0) G.stats.thrown += 1;
    G.state = 'sliding';
    G.sweeping = false;
    A.audio.release();
    say(team === 0 ? 'Away she goes — sweep with SPACE!' : 'Rival stone away…', 2.2);
    syncButtons();
  }

  function resolveDelivery() {
    var delivered = G.delivered;
    var team = delivered.team;
    var removedOpponents = 0;
    G.stones.forEach(function (st) {
      // Stones knocked past a line were already marked out mid-slide
      // (removedOut); count those, plus anything judged only now
      // (the hog-line-short delivery).
      if (st.removedOut) {
        if (st.team !== team) removedOpponents += 1;
        return;
      }
      if (!st.inPlay) return;
      if (A.outOfPlay(st, st === delivered)) {
        st.inPlay = false;
        st.removedOut = true;
        if (st.team !== team) removedOpponents += 1;
      }
    });

    // Free-guard zone: first 4 deliveries may not remove an opponent guard.
    if (G.delivery <= A.MATCH.freeGuardDeliveries && G.snapshot) {
      var violation = G.snapshot.some(function (snap) {
        return snap.inPlay && snap.st.team !== team &&
          A.inFreeGuardZone({ x: snap.x, y: snap.y }) && !snap.st.inPlay;
      });
      if (violation) {
        G.snapshot.forEach(function (snap) {
          snap.st.x = snap.x; snap.st.y = snap.y;
          snap.st.inPlay = snap.inPlay; snap.st.angle = snap.angle;
          snap.st.spin = snap.spin; snap.st.touched = snap.touched;
          snap.st.removedOut = false;
          snap.st.vx = 0; snap.st.vy = 0;
        });
        delivered.inPlay = false;
        say('Free-guard zone! Guard restored, stone removed.', 3.4);
        A.audio.chime(false);
        afterDelivery();
        return;
      }
    }

    if (team === 0) {
      if (removedOpponents > 0 && delivered.touched) {
        G.stats.takeouts += removedOpponents;
        say('Takeout! ' + removedOpponents + ' rival stone' +
          (removedOpponents > 1 ? 's' : '') + ' removed.', 2.8);
      }
      if (delivered.inPlay && A.inHouse(delivered)) G.stats.inHouse += 1;
      if (delivered.inPlay && A.inFreeGuardZone(delivered)) G.stats.guards += 1;
    }
    if (!delivered.inPlay && team === 0 && !G.message) {
      say('Stone out of play.', 2.2);
    }
    afterDelivery();
  }

  function afterDelivery() {
    G.delivered = null;
    G.sweeping = false;
    A.audio.slide(0, false);
    if (G.delivery >= G.totalDeliveries) {
      finishEnd();
    } else {
      beginTurn();
    }
  }

  function finishEnd() {
    var result = A.scoreEnd(G.stones);
    G.lastEndResult = result;
    G.scores[0][G.end - 1] = result.team === 0 ? result.points : 0;
    G.scores[1][G.end - 1] = result.team === 1 ? result.points : 0;
    G.totals[0] += G.scores[0][G.end - 1];
    G.totals[1] += G.scores[1][G.end - 1];
    // Team that did not score takes the hammer; a blank end keeps it.
    G.nextHammer = result.team === -1 ? G.hammer : 1 - result.team;
    G.matchDecided = G.end >= A.MATCH.ends && G.totals[0] !== G.totals[1];
    G.state = 'endSummary';
    G.message = '';
    A.audio.chime(result.team === 0);
    syncButtons();
  }

  function advanceFromSummary() {
    if (G.matchDecided) {
      G.state = 'matchOver';
      A.audio.chime(G.totals[0] > G.totals[1]);
    } else {
      G.end += 1;
      G.hammer = G.nextHammer;
      startEnd();
    }
    syncButtons();
  }

  function confirm() {
    A.audio.unlock();
    if (G.showHelp) { G.showHelp = false; return; }
    if (G.paused) return;
    if (G.state === 'title') startMatch();
    else if (G.state === 'endSummary') advanceFromSummary();
    else if (G.state === 'matchOver') startMatch();
    syncButtons();
  }

  // ---- per-frame update -------------------------------------------------
  function update(dt) {
    G.time += dt;
    if (G.message && G.time > G.messageUntil) G.message = '';

    // Brush trail fades off the ice.
    for (var i = G.brushTrail.length - 1; i >= 0; i--) {
      G.brushTrail[i].alpha -= dt * 0.22;
      if (G.brushTrail[i].alpha <= 0.03) G.brushTrail.splice(i, 1);
    }

    if (G.state === 'charging') {
      // ~1.8s from empty to full power: fine control around draw weight.
      G.power01 = A.clamp(G.power01 + dt / 1.8, 0, 1);
    } else if (G.state === 'aiAim') {
      G.aiTimer -= dt;
      if (G.aiTimer <= 0) {
        throwStone(1, G.aiShot.angle, G.aiShot.power01, G.aiShot.spin);
      }
    } else if (G.state === 'sliding' && G.delivered) {
      var d = G.delivered;
      if (d.team === 0) {
        G.sweeping = input.sweepKey || input.mouseHeld || input.sweepButton ||
          G.time < input.wiggleUntil;
      } else {
        // Rival sweepers work only while the stone is below target pace:
        // if it would already glide to the target unswept, sweeping
        // would carry it through the house and out the back.
        G.sweeping = !!(G.aiShot && G.aiShot.sweepPlan && d.x < S.farHogX + 170);
        if (G.sweeping && typeof G.aiShot.targetX === 'number') {
          var spd = A.stoneSpeed(d);
          var predictedStopX = d.x + (spd * spd) / (2 * P.friction);
          if (predictedStopX >= G.aiShot.targetX + 6) G.sweeping = false;
        }
      }
      var sp = A.stoneSpeed(d);
      if (G.sweeping && sp > 25) {
        if (d.team === 0) G.stats.sweepSeconds += dt;
        // Stamp polished brush marks just ahead of the stone.
        var ux = d.vx / sp, uy = d.vy / sp;
        var side = Math.sin(G.time * 26) * 15;
        G.brushTrail.push({
          x: d.x + ux * (A.STONE_R + 24) - uy * side,
          y: d.y + uy * (A.STONE_R + 24) + ux * side,
          angle: Math.atan2(uy, ux) + (G.brushTrail.length % 2 ? 0.5 : -0.5),
          alpha: 0.9
        });
        if (G.brushTrail.length > 280) G.brushTrail.shift();
      }
      G.trailTimer -= dt;
      if (G.trailTimer <= 0 && sp > 10) {
        G.trailTimer = 0.035;
        d.trail.push({ x: d.x, y: d.y });
        if (d.trail.length > 42) d.trail.shift();
      }
      var events = A.stepStones(G.stones, d, G.sweeping, dt);
      if (events.length) {
        var strongest = 0;
        events.forEach(function (e) { strongest = Math.max(strongest, e.strength); });
        if (strongest > 0.04) A.audio.clack(strongest);
      }
      A.audio.slide(A.clamp(A.stoneSpeed(d) / P.maxSpeed, 0, 1), G.sweeping);
      if (A.allStopped(G.stones)) resolveDelivery();
    }
  }

  // ---- DOM buttons ------------------------------------------------------
  var btn = {};
  function syncButtons() {
    if (!btn.start) return;
    btn.start.textContent =
      G.state === 'title' ? '▶ Start match' :
      G.state === 'endSummary' ? (G.matchDecided ? '▶ Final result' : '▶ Next end') :
      G.state === 'matchOver' ? '▶ Play again' : '▶ Match running';
    btn.start.disabled = !(G.state === 'title' || G.state === 'endSummary' ||
      G.state === 'matchOver');
    btn.mute.textContent = A.audio.muted ? '🔇 Sound off' : '🔊 Sound on';
  }

  function wireButtons() {
    btn.start = document.getElementById('btn-start');
    btn.help = document.getElementById('btn-help');
    btn.mute = document.getElementById('btn-mute');
    btn.sweep = document.getElementById('btn-sweep');
    btn.start.addEventListener('click', function () { confirm(); btn.start.blur(); });
    btn.help.addEventListener('click', function () {
      G.showHelp = !G.showHelp;
      if (G.showHelp) A.audio.slide(0, false);
      btn.help.blur();
    });
    btn.mute.addEventListener('click', function () {
      A.audio.setMuted(!A.audio.muted); syncButtons(); btn.mute.blur();
    });
    function sweepOn(e) { e.preventDefault(); input.sweepButton = true; }
    function sweepOff() { input.sweepButton = false; }
    btn.sweep.addEventListener('pointerdown', sweepOn);
    btn.sweep.addEventListener('pointerup', function () {
      sweepOff();
      // Do not leave focus parked on the sweep button after a click.
      btn.sweep.blur();
    });
    btn.sweep.addEventListener('pointerleave', sweepOff);
    // Keyboard trap fix: if Tab lands focus on HOLD TO SWEEP, Space must
    // still mean the game's Space (charge / sweep / confirm), not a
    // button activation that swallows the key and locks the flow.
    // Blur on keydown so the matching keyup reaches the window handler.
    btn.sweep.addEventListener('keydown', function (e) {
      if (e.key === ' ') {
        e.preventDefault();
        e.stopPropagation();
        if (e.repeat) return;
        btn.sweep.blur();
        spaceDown();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        btn.sweep.blur();
        confirm();
      }
    });
    btn.sweep.addEventListener('keyup', function (e) {
      if (e.key === ' ') {
        e.preventDefault();
        e.stopPropagation();
        spaceUp();
      }
    });
    syncButtons();
  }

  // ---- input ------------------------------------------------------------
  // Releasing the charge while paused/help is open cancels it: the stone
  // must never launch from behind an overlay.
  function releaseCharge() {
    if (G.state !== 'charging') return;
    if (G.paused || G.showHelp) {
      G.state = 'aim';
      G.power01 = 0.55;
      syncButtons();
      return;
    }
    throwStone(0, G.aimAngle, G.power01, G.curl);
  }
  function spaceDown() {
    A.audio.unlock();
    if (G.showHelp || G.paused) return;
    if (G.state === 'aim') { G.state = 'charging'; G.power01 = 0.06; }
    else if (G.state === 'sliding') input.sweepKey = true;
    else confirm();
  }
  function spaceUp() {
    input.sweepKey = false;
    releaseCharge();
  }

  function canvasPos(e) {
    var rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * A.W / rect.width,
      y: (e.clientY - rect.top) * A.H / rect.height
    };
  }

  function wireInput() {
    canvas.addEventListener('mousemove', function (e) {
      var p = canvasPos(e);
      if (G.state === 'aim' || G.state === 'charging') {
        var ang = Math.atan2(p.y - S.centerY, Math.max(60, p.x - S.hackX));
        G.aimAngle = A.clamp(ang, -0.34, 0.34);
      }
      // Fast mouse wiggling sweeps, like scrubbing a real brush.
      var now = performance.now();
      if (input.lastMouse && G.state === 'sliding') {
        var dtm = Math.max(1, now - input.lastMouseT) / 1000;
        var v = A.dist(p.x, p.y, input.lastMouse.x, input.lastMouse.y) / dtm;
        if (v > 950) input.wiggleUntil = G.time + 0.28;
      }
      input.lastMouse = p;
      input.lastMouseT = now;
    });
    canvas.addEventListener('mousedown', function () {
      A.audio.unlock();
      if (G.showHelp || G.paused) return;
      input.mouseHeld = true;
      if (G.state === 'aim') {
        G.state = 'charging';
        G.power01 = 0.06;
      }
    });
    window.addEventListener('mouseup', function () {
      input.mouseHeld = false;
      releaseCharge();
    });
    // Losing window focus mid-hold must not leave sweep/charge stuck on.
    window.addEventListener('blur', function () {
      input.mouseHeld = false;
      input.sweepKey = false;
      input.sweepButton = false;
      input.wiggleUntil = 0;
      if (G.state === 'charging') {
        G.state = 'aim';
        G.power01 = 0.55;
        syncButtons();
      }
    });

    window.addEventListener('keydown', function (e) {
      // Never steal Space/Enter from a focused button or control.
      var tag = e.target && e.target.tagName;
      if (tag === 'BUTTON' || tag === 'INPUT' || tag === 'SELECT' ||
          tag === 'TEXTAREA' || (e.target && e.target.isContentEditable)) {
        return;
      }
      var k = e.key;
      var isArrow = k === 'ArrowUp' || k === 'ArrowDown' ||
        k === 'ArrowLeft' || k === 'ArrowRight';
      if (isArrow || k === ' ') e.preventDefault();
      // Held arrow keys repeat (aim/curl fine adjustment); every other
      // key acts once per press.
      if (e.repeat && !isArrow) return;
      A.audio.unlock();
      if (k === 'h' || k === 'H') {
        G.showHelp = !G.showHelp;
        if (G.showHelp) A.audio.slide(0, false);
        return;
      }
      if (k === 'm' || k === 'M') {
        A.audio.setMuted(!A.audio.muted); syncButtons(); return;
      }
      if (k === 'p' || k === 'P') {
        G.paused = !G.paused;
        if (G.paused) A.audio.slide(0, false);
        return;
      }
      if (k === 'r' || k === 'R') { startMatch(); return; }
      if (k === 'Enter') { confirm(); return; }
      if (G.showHelp || G.paused) return;
      if (k === 'ArrowUp') G.aimAngle = A.clamp(G.aimAngle - 0.006, -0.34, 0.34);
      else if (k === 'ArrowDown') G.aimAngle = A.clamp(G.aimAngle + 0.006, -0.34, 0.34);
      else if (k === 'ArrowLeft') {
        G.curl = A.clamp(G.curl - (e.repeat ? 0.05 : 0.25), -1, 1);
      } else if (k === 'ArrowRight') {
        G.curl = A.clamp(G.curl + (e.repeat ? 0.05 : 0.25), -1, 1);
      }
      else if (k === 's' || k === 'S') input.sweepKey = true;
      else if (k === ' ') spaceDown();
    });
    window.addEventListener('keyup', function (e) {
      if (e.key === 's' || e.key === 'S') input.sweepKey = false;
      if (e.key === ' ') spaceUp();
    });
  }

  function fitToWindow() {
    var wrap = document.getElementById('wrap');
    var scale = Math.min(window.innerWidth / A.W, window.innerHeight / A.H);
    wrap.style.transform = 'translate(-50%, -50%) scale(' + scale + ')';
  }

  function init() {
    canvas = document.getElementById('game');
    ctx = canvas.getContext('2d');
    A.seedFromUrl();
    wireButtons();
    wireInput();
    fitToWindow();
    window.addEventListener('resize', fitToWindow);

    var shot = /[?&]shot=([a-z]+)/.exec(window.location.search || '');
    if (shot) {
      A.applyShot(G, shot[1]);
      // Screenshot scenes: DOM buttons would cover the canvas HUD
      // labels in the top-right corner, so hide them for the shot.
      document.getElementById('controls').style.display = 'none';
      document.getElementById('btn-sweep').style.display = 'none';
    }
    syncButtons();

    var last = performance.now();
    function frame(now) {
      var dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      if (!G.frozen && !G.paused && !G.showHelp) update(dt);
      else {
        if (!G.frozen) G.time += dt;
        // Paused/help/frozen: the slide rumble must not drone on.
        A.audio.slide(0, false);
      }
      A.render(ctx, G);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
