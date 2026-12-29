// Deterministic seeded random numbers, so screenshot scenes and AI
// variation are reproducible from a ?seed= value.
(function () {
  'use strict';
  var A = window.Aurora = window.Aurora || {};

  function makeRng(seed) {
    var s = (seed >>> 0) || 1;
    return function () {
      s ^= s << 13; s >>>= 0;
      s ^= s >> 17;
      s ^= s << 5; s >>>= 0;
      return s / 4294967296;
    };
  }

  A.makeRng = makeRng;
  A.rng = makeRng(20261228);
  A.rand = function (lo, hi) { return lo + A.rng() * (hi - lo); };
  // Roughly bell-shaped noise in [-1, 1], used for AI throwing error.
  A.gauss = function () { return (A.rng() + A.rng() + A.rng()) / 1.5 - 1; };

  A.seedFromUrl = function () {
    var m = /[?&]seed=(\d+)/.exec(window.location.search || '');
    if (m) A.rng = makeRng(parseInt(m[1], 10));
  };
})();
