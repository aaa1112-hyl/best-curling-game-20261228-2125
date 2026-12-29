// WebAudio sound: sliding rumble, stone clacks, brush swish, score chime.
// Everything is synthesised; no audio files, no network.
(function () {
  'use strict';
  var A = window.Aurora = window.Aurora || {};
  var ctx = null, master = null, slideGain = null, sweepGain = null, noiseBuf = null;

  A.audio = { muted: false };

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = A.audio.muted ? 0 : 0.9;
    master.connect(ctx.destination);

    var len = ctx.sampleRate * 2;
    noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = noiseBuf.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

    function loop(filterType, freq, q) {
      var src = ctx.createBufferSource();
      src.buffer = noiseBuf; src.loop = true;
      var f = ctx.createBiquadFilter();
      f.type = filterType; f.frequency.value = freq; f.Q.value = q;
      var g = ctx.createGain(); g.gain.value = 0;
      src.connect(f); f.connect(g); g.connect(master);
      src.start();
      return g;
    }
    slideGain = loop('lowpass', 420, 0.6);   // granite on pebbled ice
    sweepGain = loop('bandpass', 2400, 0.8); // brush bristles
    return true;
  }

  A.audio.unlock = function () { ensure(); };
  A.audio.setMuted = function (m) {
    A.audio.muted = m;
    if (master) master.gain.value = m ? 0 : 0.9;
  };
  // Called every frame while a stone slides: speed 0..1, sweeping boolean.
  A.audio.slide = function (speed01, sweeping) {
    if (!ctx) return;
    var t = ctx.currentTime;
    slideGain.gain.setTargetAtTime(speed01 * 0.16, t, 0.08);
    sweepGain.gain.setTargetAtTime(sweeping && speed01 > 0.02 ? 0.10 : 0, t, 0.05);
  };
  A.audio.clack = function (strength) {
    if (!ensure()) return;
    var t = ctx.currentTime;
    var osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1900, t);
    osc.frequency.exponentialRampToValueAtTime(720, t + 0.07);
    var g = ctx.createGain();
    var v = Math.min(0.5, 0.08 + strength * 0.5);
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    osc.connect(g); g.connect(master);
    osc.start(t); osc.stop(t + 0.14);
  };
  A.audio.chime = function (good) {
    if (!ensure()) return;
    var notes = good ? [659, 880, 1318] : [440, 349, 262];
    for (var i = 0; i < notes.length; i++) {
      var t = ctx.currentTime + i * 0.13;
      var osc = ctx.createOscillator();
      osc.type = 'triangle'; osc.frequency.value = notes[i];
      var g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.16, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
      osc.connect(g); g.connect(master);
      osc.start(t); osc.stop(t + 0.55);
    }
  };
  A.audio.release = function () {
    if (!ensure()) return;
    var t = ctx.currentTime;
    var src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    var f = ctx.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = 900;
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.12, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t); src.stop(t + 0.3);
  };
})();
