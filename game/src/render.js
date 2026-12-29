// Rendering: aurora-lit ice sheet from above, house rings, granite stones
// with team handles, brush trail, aim guide, scoreboard HUD and panels.
(function () {
  'use strict';
  var A = window.Aurora = window.Aurora || {};
  var S = A.SHEET, R = A.STONE_R;
  var iceCanvas = null;

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  A.roundRect = roundRect;

  // Pebbled ice is pre-rendered once with a fixed seed.
  function buildIce() {
    iceCanvas = document.createElement('canvas');
    iceCanvas.width = A.W; iceCanvas.height = A.H;
    var c = iceCanvas.getContext('2d');
    var grad = c.createLinearGradient(0, S.top, 0, S.bottom);
    grad.addColorStop(0, '#dff2fb');
    grad.addColorStop(0.45, '#eef9ff');
    grad.addColorStop(1, '#cfe9f7');
    c.fillStyle = grad;
    c.fillRect(S.left, S.top, S.right - S.left, S.bottom - S.top);
    var rng = A.makeRng(777);
    for (var i = 0; i < 5200; i++) {
      var x = S.left + rng() * (S.right - S.left);
      var y = S.top + rng() * (S.bottom - S.top);
      c.fillStyle = rng() < 0.5 ? 'rgba(255,255,255,0.55)' : 'rgba(140,190,220,0.28)';
      c.beginPath();
      c.arc(x, y, 0.8 + rng() * 1.7, 0, Math.PI * 2);
      c.fill();
    }
    // Faint lengthwise skate sheen.
    for (var j = 0; j < 26; j++) {
      c.strokeStyle = 'rgba(255,255,255,0.16)';
      c.lineWidth = 5 + rng() * 9;
      c.beginPath();
      var yy = S.top + rng() * (S.bottom - S.top);
      c.moveTo(S.left, yy);
      c.bezierCurveTo(420, yy + rng() * 22 - 11, 860, yy + rng() * 22 - 11, S.right, yy);
      c.stroke();
    }
  }

  function drawHouse(ctx) {
    var cols = ['#2f7fd0', '#ffffff', '#e5484d', '#ffffff'];
    for (var i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(A.HOUSE.x, A.HOUSE.y, A.HOUSE.rings[i], 0, Math.PI * 2);
      ctx.fillStyle = cols[i];
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(20,60,100,0.35)';
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(A.HOUSE.x, A.HOUSE.y, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#173a5e';
    ctx.fill();
  }

  function drawSheet(ctx) {
    if (!iceCanvas) buildIce();
    // Surround: deep aurora navy boards.
    var bg = ctx.createLinearGradient(0, 0, 0, A.H);
    bg.addColorStop(0, '#0a1c33');
    bg.addColorStop(1, '#0d2a44');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, A.W, A.H);
    ctx.drawImage(iceCanvas, 0, 0);
    // Sheet border and sidelines.
    ctx.strokeStyle = '#7fb6d9';
    ctx.lineWidth = 3;
    ctx.strokeRect(S.left, S.top, S.right - S.left, S.bottom - S.top);
    ctx.strokeStyle = 'rgba(47,127,208,0.55)';
    ctx.lineWidth = 2;
    [S.sideTop, S.sideBottom].forEach(function (y) {
      ctx.beginPath(); ctx.moveTo(S.left, y); ctx.lineTo(S.right, y); ctx.stroke();
    });
    drawHouse(ctx);
    // Centre line and tee line.
    ctx.strokeStyle = 'rgba(23,58,94,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(S.left, S.centerY); ctx.lineTo(S.right, S.centerY); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(S.teeX, S.sideTop); ctx.lineTo(S.teeX, S.sideBottom); ctx.stroke();
    // Hog lines (red) and back line.
    ctx.fillStyle = 'rgba(229,72,77,0.85)';
    ctx.fillRect(S.nearHogX - 3, S.sideTop, 6, S.sideBottom - S.sideTop);
    ctx.fillRect(S.farHogX - 3, S.sideTop, 6, S.sideBottom - S.sideTop);
    ctx.fillStyle = 'rgba(23,58,94,0.65)';
    ctx.fillRect(S.backLineX - 2, S.sideTop, 4, S.sideBottom - S.sideTop);
    // Labels.
    ctx.fillStyle = 'rgba(23,58,94,0.75)';
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HOG LINE', S.farHogX, S.sideTop + 22);
    ctx.fillText('BACK LINE', S.backLineX, S.sideTop + 22);
    ctx.fillText('THE HOUSE', A.HOUSE.x - 96, S.sideBottom + 22);
    // Hack.
    ctx.fillStyle = '#173a5e';
    roundRect(ctx, S.hackX - 26, S.centerY - 30, 14, 60, 5); ctx.fill();
    ctx.fillStyle = 'rgba(23,58,94,0.75)';
    ctx.fillText('HACK', S.hackX - 19, S.centerY + 52);
  }

  function drawStone(ctx, st, highlight) {
    // Shadow.
    ctx.beginPath();
    ctx.ellipse(st.x + 4, st.y + 6, R, R * 0.92, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(15,45,75,0.28)';
    ctx.fill();
    // Granite body.
    var g = ctx.createRadialGradient(st.x - 6, st.y - 7, 3, st.x, st.y, R + 2);
    g.addColorStop(0, '#fdfefe');
    g.addColorStop(0.55, '#c9d4dc');
    g.addColorStop(1, '#8fa3b0');
    ctx.beginPath();
    ctx.arc(st.x, st.y, R, 0, Math.PI * 2);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#5d7180';
    ctx.stroke();
    // Speckles rotate with the stone.
    ctx.save();
    ctx.translate(st.x, st.y);
    ctx.rotate(st.angle);
    ctx.fillStyle = 'rgba(90,110,125,0.55)';
    var dots = [[-8, -4], [5, -9], [9, 6], [-4, 9], [0, 0], [-11, 5]];
    dots.forEach(function (d) {
      ctx.beginPath(); ctx.arc(d[0], d[1], 1.6, 0, Math.PI * 2); ctx.fill();
    });
    ctx.restore();
    // Team handle: coloured cap and grip.
    var team = A.TEAMS[st.team];
    ctx.beginPath();
    ctx.arc(st.x, st.y, 10.5, 0, Math.PI * 2);
    ctx.fillStyle = team.color;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = team.dark;
    ctx.stroke();
    ctx.save();
    ctx.translate(st.x, st.y);
    ctx.rotate(st.angle);
    // Short grip bar with a round centre knob: a full-width bar across
    // the coloured cap reads as a no-entry sign at small sizes.
    ctx.fillStyle = team.dark;
    roundRect(ctx, -6, -2.6, 12, 5.2, 2.6);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    roundRect(ctx, -6, -2.6, 12, 2, 1);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, 3.4, 0, Math.PI * 2);
    ctx.fillStyle = team.dark;
    ctx.fill();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.stroke();
    ctx.restore();
    if (highlight) {
      ctx.beginPath();
      ctx.arc(st.x, st.y, R + 6, 0, Math.PI * 2);
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#ffc53d';
      ctx.stroke();
    }
  }
  A.drawStone = drawStone;

  // Brush trail: polished streaks left on the ice by sweeping.
  function drawBrushTrail(ctx, trail) {
    for (var i = 0; i < trail.length; i++) {
      var t = trail[i];
      ctx.save();
      ctx.translate(t.x, t.y);
      ctx.rotate(t.angle);
      ctx.globalAlpha = t.alpha;
      var g = ctx.createLinearGradient(-36, 0, 36, 0);
      g.addColorStop(0, 'rgba(15,181,163,0)');
      g.addColorStop(0.5, 'rgba(15,181,163,0.62)');
      g.addColorStop(1, 'rgba(15,181,163,0)');
      ctx.fillStyle = g;
      roundRect(ctx, -38, -10, 76, 20, 10);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      roundRect(ctx, -34, -3.5, 68, 7, 3.5);
      ctx.fill();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  // The brush itself, scrubbing side to side just ahead of the stone.
  function drawBrush(ctx, st, time) {
    var sp = A.stoneSpeed(st);
    var ux = sp > 1 ? st.vx / sp : 1, uy = sp > 1 ? st.vy / sp : 0;
    var scrub = Math.sin(time * 26) * 15;
    var bx = st.x + ux * (R + 26) - uy * scrub;
    var by = st.y + uy * (R + 26) + ux * scrub;
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(Math.atan2(uy, ux) + Math.PI / 2 - 0.95 + Math.sin(time * 26) * 0.22);
    // Handle.
    ctx.strokeStyle = '#8a5a2b';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -64); ctx.stroke();
    // Brush head with bristles.
    ctx.fillStyle = '#0fb5a3';
    roundRect(ctx, -30, -6, 60, 15, 6); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 2;
    for (var i = -26; i <= 26; i += 6) {
      ctx.beginPath(); ctx.moveTo(i, 9); ctx.lineTo(i + 2, 17); ctx.stroke();
    }
    ctx.restore();
  }

  function drawAim(ctx, G) {
    var pts = A.predictPath(G.aimAngle, G.power01, G.curl);
    ctx.fillStyle = 'rgba(23,58,94,0.55)';
    pts.forEach(function (p, i) {
      if (p.stop) return;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3.2, 0, Math.PI * 2);
      ctx.fill();
    });
    var stop = pts[pts.length - 1];
    if (stop) {
      ctx.beginPath();
      ctx.arc(stop.x, stop.y, R, 0, Math.PI * 2);
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 5]);
      ctx.strokeStyle = A.TEAMS[G.currentTeam].color;
      ctx.stroke();
      ctx.setLineDash([]);
    }
    // Ready stone at the hack.
    drawStone(ctx, { team: G.currentTeam, x: S.hackX, y: S.centerY, angle: G.curl * 0.8 }, false);
  }

  function text(ctx, str, x, y, size, color, align, weight) {
    ctx.font = (weight || 700) + ' ' + size + 'px system-ui, sans-serif';
    ctx.fillStyle = color;
    ctx.textAlign = align || 'left';
    ctx.fillText(str, x, y);
  }
  A.text = text;

  function drawHud(ctx, G) {
    // Aurora ribbons across the top bar.
    var ribbons = [
      ['rgba(15,181,163,0.5)', 18], ['rgba(124,92,255,0.4)', 34], ['rgba(47,127,208,0.45)', 50]
    ];
    ribbons.forEach(function (r, i) {
      ctx.beginPath();
      ctx.moveTo(0, r[1]);
      for (var x = 0; x <= A.W; x += 64) {
        ctx.lineTo(x, r[1] + Math.sin(x / 190 + i * 1.7 + G.time * 0.25) * 9);
      }
      ctx.lineWidth = 13;
      ctx.strokeStyle = r[0];
      ctx.stroke();
    });
    text(ctx, 'AURORA HOUSE', 26, 40, 30, '#ffffff', 'left', 900);
    text(ctx, 'CURLING CLASH', 28, 64, 15, '#7df0df', 'left', 800);

    // End + hammer badges.
    var endLabel = G.end > A.MATCH.ends
      ? 'END ' + G.end + ' · EXTRA'
      : 'END ' + G.end + ' / ' + A.MATCH.ends;
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    roundRect(ctx, 300, 16, 168, 62, 12); ctx.fill();
    text(ctx, endLabel, 384, 44, 23, '#ffffff', 'center', 900);
    var hammerTeam = A.TEAMS[G.hammer];
    text(ctx, 'HAMMER: ' + hammerTeam.name.toUpperCase(), 384, 68, 15, hammerTeam.light, 'center', 800);

    // Scoreboard table. Extra ends shrink the columns so the table
    // (x 472..818 at 5 ends) never runs into the stones-left pips.
    var ends = Math.max(A.MATCH.ends, G.scores[0].length, G.end);
    var colW = ends <= 4 ? 46 : (ends === 5 ? 38 : 32);
    var x0 = 580, y0 = 12;
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    roundRect(ctx, x0 - 108, y0, 108 + colW * (ends + 1) + 10, 76, 12); ctx.fill();
    text(ctx, '', x0, y0 + 20, 14, '#cfe9f7', 'center');
    for (var e = 0; e < ends; e++) {
      text(ctx, 'E' + (e + 1), x0 + colW * e + colW / 2, y0 + 21, 14,
        e + 1 === G.end ? '#ffc53d' : '#9fc6de', 'center', 800);
    }
    text(ctx, 'TOT', x0 + colW * ends + colW / 2, y0 + 21, 14, '#ffffff', 'center', 900);
    for (var t = 0; t < 2; t++) {
      var yy = y0 + 46 + t * 24;
      ctx.beginPath();
      ctx.arc(x0 - 74, yy - 6, 8, 0, Math.PI * 2);
      ctx.fillStyle = A.TEAMS[t].color; ctx.fill();
      text(ctx, A.TEAMS[t].short, x0 - 60, yy, 15, '#ffffff', 'left', 800);
      for (var e2 = 0; e2 < ends; e2++) {
        var v = G.scores[t][e2];
        text(ctx, v === undefined ? '·' : String(v),
          x0 + colW * e2 + colW / 2, yy, 18, '#ffffff', 'center', 800);
      }
      text(ctx, String(G.totals[t]), x0 + colW * ends + colW / 2, yy, 21,
        A.TEAMS[t].light, 'center', 900);
    }
    // Hammer marker beside the scoreboard row.
    text(ctx, '⚒', x0 - 102, y0 + 46 + G.hammer * 24, 17, '#ffc53d', 'left', 900);

    // Stones remaining pips + turn banner.
    var px = 842;
    text(ctx, 'STONES LEFT', px, 30, 13, '#9fc6de', 'left', 800);
    for (var t2 = 0; t2 < 2; t2++) {
      var left = G.stonesLeft[t2];
      for (var i = 0; i < A.MATCH.stonesPerEnd; i++) {
        ctx.beginPath();
        ctx.arc(px + i * 26, 52 + t2 * 26, 9, 0, Math.PI * 2);
        ctx.fillStyle = i < left ? A.TEAMS[t2].color : 'rgba(255,255,255,0.16)';
        ctx.fill();
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = 'rgba(255,255,255,0.5)';
        ctx.stroke();
      }
    }
    // Turn badge: "TO THROW" only while someone is actually to throw;
    // other states name what is happening instead of showing a stale
    // thrower.
    var badgeLabel, badgeValue, badgeColor;
    if (G.state === 'sliding') {
      var thrower = A.TEAMS[G.delivered ? G.delivered.team : G.currentTeam];
      badgeLabel = 'THROWING';
      badgeValue = thrower.name.toUpperCase();
      badgeColor = thrower.light;
    } else if (G.state === 'endSummary') {
      badgeLabel = 'END RESULT';
      if (G.lastEndResult && G.lastEndResult.team >= 0) {
        var scorer = A.TEAMS[G.lastEndResult.team];
        badgeValue = scorer.name.toUpperCase() + ' +' + G.lastEndResult.points;
        badgeColor = scorer.light;
      } else {
        badgeValue = 'BLANK';
        badgeColor = '#ffffff';
      }
    } else if (G.state === 'matchOver') {
      var winner = A.TEAMS[G.totals[0] > G.totals[1] ? 0 : 1];
      badgeLabel = 'MATCH OVER';
      badgeValue = winner.name.toUpperCase();
      badgeColor = winner.light;
    } else if (G.state === 'title') {
      badgeLabel = 'MATCH';
      badgeValue = A.MATCH.ends + ' ENDS';
      badgeColor = '#ffffff';
    } else {
      var turn = A.TEAMS[G.currentTeam];
      badgeLabel = 'TO THROW';
      badgeValue = turn.name.toUpperCase();
      badgeColor = turn.light;
    }
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    roundRect(ctx, 1006, 16, 108, 62, 12); ctx.fill();
    text(ctx, badgeLabel, 1060, 40, 13, '#9fc6de', 'center', 800);
    text(ctx, badgeValue, 1060, 68, badgeValue.length > 7 ? 17 : 21,
      badgeColor, 'center', 900);
  }

  function drawPowerAndCurl(ctx, G) {
    if (G.state !== 'aim' && G.state !== 'charging' && G.state !== 'aiAim') return;
    // Power meter, bottom-left over the ice.
    var x = 44, y = 596, w = 330, h = 26;
    ctx.fillStyle = 'rgba(10,28,51,0.82)';
    roundRect(ctx, x - 14, y - 40, w + 178, 108, 14); ctx.fill();
    text(ctx, G.state === 'aiAim' ? 'RIVAL IS AIMING…' :
      (G.state === 'charging' ? 'RELEASE TO THROW!' : 'HOLD SPACE / MOUSE TO CHARGE'),
      x, y - 14, 16, '#ffffff', 'left', 900);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    roundRect(ctx, x, y, w, h, 8); ctx.fill();
    var grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, '#0fb5a3');
    grad.addColorStop(0.62, '#ffc53d');
    grad.addColorStop(1, '#e5484d');
    ctx.fillStyle = grad;
    if (G.power01 > 0.01) { roundRect(ctx, x, y, w * G.power01, h, 8); ctx.fill(); }
    // Draw-weight marker: power that stops at the button.
    var drawV = A.speedToReach(S.hackX, A.HOUSE.x);
    var drawP = (drawV - A.PHYS.minSpeed) / (A.PHYS.maxSpeed - A.PHYS.minSpeed);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x + w * drawP - 2, y - 5, 4, h + 10);
    text(ctx, 'DRAW', x + w * drawP, y + h + 20, 12, '#cfe9f7', 'center', 800);
    text(ctx, 'TAKEOUT →', x + w, y + h + 20, 12, '#ffb3ab', 'right', 800);
    // Curl meter.
    var cx = x + w + 66, cy = y + 12;
    text(ctx, 'CURL', cx, y - 14, 16, '#ffffff', 'center', 900);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx - 52, cy); ctx.lineTo(cx + 52, cy); ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + G.curl * 52, cy, 11, 0, Math.PI * 2);
    ctx.fillStyle = A.TEAMS[G.currentTeam].color;
    ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = '#ffffff'; ctx.stroke();
    text(ctx, 'in-turn · out-turn', cx, y + h + 20, 12, '#cfe9f7', 'center', 700);
  }

  function drawMessage(ctx, G) {
    if (!G.message) return;
    ctx.font = '900 27px system-ui, sans-serif';
    var w = ctx.measureText(G.message).width + 52;
    ctx.fillStyle = 'rgba(10,28,51,0.86)';
    roundRect(ctx, A.W / 2 - w / 2, 116, w, 50, 14); ctx.fill();
    ctx.strokeStyle = 'rgba(125,240,223,0.7)';
    ctx.lineWidth = 2;
    roundRect(ctx, A.W / 2 - w / 2, 116, w, 50, 14); ctx.stroke();
    text(ctx, G.message, A.W / 2, 150, 27, '#ffffff', 'center', 900);
  }

  function panel(ctx, w, h, xLeft) {
    var x = xLeft === undefined ? A.W / 2 - w / 2 : xLeft;
    var y = A.H / 2 - h / 2 + 26;
    ctx.fillStyle = 'rgba(7,22,40,0.90)';
    roundRect(ctx, x, y, w, h, 20); ctx.fill();
    ctx.strokeStyle = 'rgba(125,240,223,0.75)';
    ctx.lineWidth = 2.5;
    roundRect(ctx, x, y, w, h, 20); ctx.stroke();
    return { x: x, y: y, w: w, h: h };
  }

  function drawTitle(ctx, G) {
    var p = panel(ctx, 660, 430);
    var cx = A.W / 2;
    text(ctx, 'AURORA HOUSE', cx, p.y + 76, 54, '#ffffff', 'center', 900);
    text(ctx, 'C U R L I N G   C L A S H', cx, p.y + 112, 21, '#7df0df', 'center', 800);
    var lines = [
      'Four ends against the Rival. Six stones each per end.',
      'Closest stone in the house scores; the other team',
      'takes the hammer (last stone) next end.',
      '',
      'Aim with the mouse or ↑ ↓ · set curl with ← →',
      'Hold SPACE / mouse to charge, release to throw.',
      'While it slides, hold SPACE or wiggle the mouse',
      'to sweep: sweeping carries the stone farther',
      'and holds it straighter. Watch the brush trail!'
    ];
    lines.forEach(function (ln, i) {
      text(ctx, ln, cx, p.y + 152 + i * 27, 19, '#d9eefb', 'center', 600);
    });
    text(ctx, 'Press ENTER or click START MATCH', cx, p.y + p.h - 30, 21, '#ffc53d', 'center', 900);
  }

  function drawHelp(ctx, G) {
    var p = panel(ctx, 720, 470);
    var cx = A.W / 2;
    text(ctx, 'HOW TO PLAY', cx, p.y + 56, 36, '#ffffff', 'center', 900);
    var lines = [
      'Match: 4 ends, 6 stones per team per end, hammer throws last.',
      'A tie after 4 ends plays extra ends until someone scores.',
      '',
      'Aim: mouse or ↑ / ↓.  Curl: ← / → (spin bends the stone late).',
      'Throw: hold SPACE or mouse to charge power, release to slide.',
      'Sweep: hold SPACE / S / mouse, or wiggle the mouse fast.',
      'Sweeping reduces friction and curl — carry a draw to the button',
      'or hold a takeout on line. The brush leaves a polished trail.',
      '',
      'House rules (simplified): stones past a sideline or the back',
      'line are out; a delivery stopping short of the far hog line',
      'without touching a stone is removed. Free-guard zone: in the',
      'first 4 deliveries you may not remove an opponent guard —',
      'the end is reset and your stone is taken off.',
      '',
      'Scoring: only the team with the closest stone in the house',
      'scores, one point per stone closer than the rival best.',
      'Keys: H help · M mute · P pause · R restart · ENTER confirm.'
    ];
    lines.forEach(function (ln, i) {
      text(ctx, ln, cx, p.y + 96 + i * 24, 17.5, '#d9eefb', 'center', 600);
    });
    text(ctx, 'Press H or ENTER to close', cx, p.y + p.h - 24, 18, '#ffc53d', 'center', 800);
  }

  function drawEndSummary(ctx, G) {
    // Panel sits left so the house and its counting stones stay visible.
    var p = panel(ctx, 540, 300, 56);
    var cx = p.x + p.w / 2;
    var r = G.lastEndResult;
    text(ctx, 'END ' + G.end + ' COMPLETE', cx, p.y + 58, 36, '#ffffff', 'center', 900);
    if (r.team === -1) {
      text(ctx, 'Blank end — no score.', cx, p.y + 112, 26, '#d9eefb', 'center', 700);
      if (!G.matchDecided) {
        text(ctx, A.TEAMS[G.nextHammer].name + ' keeps the hammer.', cx, p.y + 148, 21, '#ffc53d', 'center', 700);
      }
    } else {
      text(ctx, A.TEAMS[r.team].name + ' score' + (r.team === 0 ? '' : 's') + ' ' + r.points + '!',
        cx, p.y + 116, 34, A.TEAMS[r.team].light, 'center', 900);
      text(ctx, 'Counting stones are ringed in gold.', cx, p.y + 150, 19, '#d9eefb', 'center', 600);
      if (!G.matchDecided) {
        text(ctx, A.TEAMS[G.nextHammer].name + ' takes the hammer next end.',
          cx, p.y + 182, 20, '#ffc53d', 'center', 700);
      }
    }
    text(ctx, 'You ' + G.totals[0] + ' — ' + G.totals[1] + ' Rival', cx, p.y + 226, 30, '#ffffff', 'center', 900);
    text(ctx, G.matchDecided ? 'Press ENTER for the final result' :
      'Press ENTER for end ' + (G.end + 1), cx, p.y + p.h - 32, 20, '#ffc53d', 'center', 900);
  }

  function drawMatchOver(ctx, G) {
    // Panel sits left so the final house stays visible beside it.
    var p = panel(ctx, 620, 380, 56);
    var cx = p.x + p.w / 2;
    var won = G.totals[0] > G.totals[1];
    text(ctx, won ? '🏆 YOU WIN THE MATCH!' : 'RIVAL TAKES THE MATCH',
      cx, p.y + 78, 40, won ? '#ffc53d' : '#ffb3ab', 'center', 900);
    text(ctx, 'You ' + G.totals[0] + ' — ' + G.totals[1] + ' Rival', cx, p.y + 140, 40, '#ffffff', 'center', 900);
    var st = G.stats;
    var lines = [
      'Stones thrown: ' + st.thrown + '   ·   Draws in house: ' + st.inHouse,
      'Takeouts: ' + st.takeouts + '   ·   Guards played: ' + st.guards,
      'Sweeping time: ' + st.sweepSeconds.toFixed(1) + 's'
    ];
    lines.forEach(function (ln, i) {
      text(ctx, ln, cx, p.y + 196 + i * 32, 21, '#d9eefb', 'center', 700);
    });
    text(ctx, 'Press ENTER or R to play again', cx, p.y + p.h - 36, 21, '#ffc53d', 'center', 900);
  }

  A.render = function (ctx, G) {
    drawSheet(ctx);
    drawBrushTrail(ctx, G.brushTrail);
    // Motion trails for moving stones.
    G.stones.forEach(function (st) {
      if (!st.inPlay || !st.trail || st.trail.length < 2) return;
      ctx.beginPath();
      ctx.moveTo(st.trail[0].x, st.trail[0].y);
      st.trail.forEach(function (p) { ctx.lineTo(p.x, p.y); });
      ctx.lineWidth = 5;
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.stroke();
    });
    if (G.state === 'aim' || G.state === 'charging' || G.state === 'aiAim') drawAim(ctx, G);
    var counting = (G.state === 'endSummary' && G.lastEndResult)
      ? G.lastEndResult.counting : [];
    G.stones.forEach(function (st) {
      if (st.inPlay) drawStone(ctx, st, counting.indexOf(st) >= 0);
    });
    if (G.state === 'sliding' && G.sweeping && G.delivered && G.delivered.inPlay) {
      drawBrush(ctx, G.delivered, G.time);
    }
    drawHud(ctx, G);
    drawPowerAndCurl(ctx, G);
    drawMessage(ctx, G);
    if (G.state === 'title') drawTitle(ctx, G);
    if (G.showHelp) drawHelp(ctx, G);
    if (G.state === 'endSummary') drawEndSummary(ctx, G);
    if (G.state === 'matchOver') drawMatchOver(ctx, G);
    if (G.paused && G.state !== 'title') {
      text(ctx, 'PAUSED — press P to resume', A.W / 2, 190, 30, '#ffffff', 'center', 900);
    }
    // Small stats strip, bottom-right.
    var st2 = G.stats;
    text(ctx, 'Thrown ' + st2.thrown + ' · Draws in house ' + st2.inHouse +
      ' · Takeouts ' + st2.takeouts + ' · Sweep ' + st2.sweepSeconds.toFixed(0) + 's',
      A.W - 30, A.H - 14, 15, 'rgba(207,233,247,0.9)', 'right', 700);
  };
})();
