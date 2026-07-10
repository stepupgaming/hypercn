/**
 * Optional deterministic-seek runtime for HyperFrames projects produced by the
 * compiler. Copy-pasteable into a generated project (PRD §5.1: plain JS, no
 * React). It drives every registered window.__timelines[name] to its correct
 * paused position for a given frame, so the HyperFrames engine can capture a
 * frame-by-frame deterministic render. This is a convenience, not required for
 * parity — HyperFrames' own engine already seeks GSAP timelines.
 *
 * Usage (in generated index.html): <script src="hfm-runtime.js"></script>
 */
(function () {
  "use strict";
  function seekAll(frame) {
    var timelines = (window.__timelines) || {};
    var fps = (window.__hfmFps) || 30;
    for (var name in timelines) {
      if (Object.prototype.hasOwnProperty.call(timelines, name)) {
        var tl = timelines[name];
        if (tl && typeof tl.time === "function") {
          tl.time(frame / fps);
        }
      }
    }
  }
  window.__hfmSeek = seekAll;
  if (typeof window.__hfmInitialFrame === "number") {
    seekAll(window.__hfmInitialFrame);
  }
})();
