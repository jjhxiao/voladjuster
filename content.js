(async function () {
  const hostname = location.hostname;
  let audioCtx, gainNode;
  const hooked = new WeakSet();

  // 1. audio context setup
  function initAudio() {
    if (audioCtx) return;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AudioContext();
    gainNode = audioCtx.createGain();
    gainNode.connect(audioCtx.destination);
    
    document.addEventListener("click", () => {
       if(audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
    }, { once: true });
  }

  function applyGain(val) {
    if (val === 1 && !audioCtx) return; // don't init if default
    if (!audioCtx) initAudio();
    gainNode.gain.setValueAtTime(val, audioCtx.currentTime);
  }

  function hook(el) {
    if (hooked.has(el)) return;
    try {
      // only create source if actually modifying volume
      if (audioCtx) {
        const src = audioCtx.createMediaElementSource(el);
        src.connect(gainNode);
        hooked.add(el);
      }
    } catch (e) {
      // ignore CORS errors for now
    }
  }

  function scan() {
    document.querySelectorAll("audio, video").forEach(hook);
  }

  // 2. wildcard matching logic
  
  // convert "*.google.com" -> regex /^.*\.google\.com$/
  function patternToRegex(pattern) {
    const escapedParts = pattern.split('*').map(s => 
      s.replace(/[.+?^${}()|[\]\\]/g, '\\$&') // escape special chars
    );
    return new RegExp('^' + escapedParts.join('.*') + '$'); 
  }

  function findBestRule(allRules) {
    // find all patterns that match the current hostname
    const matches = Object.keys(allRules).filter(pattern => {
      // exact match
      if (pattern === hostname) return true;
      // wildcard match
      return patternToRegex(pattern).test(hostname);
    });

    if (matches.length === 0) return 1; // default volume

    // sort by length descending (longest pattern = most specific)
    // e.g., "*.google.com" (12 chars) beats "*" (1 char)
    matches.sort((a, b) => b.length - a.length);

    const bestPattern = matches[0];
    return allRules[bestPattern].gain;
  }

  // 3. main

  async function updateVolume() {
    // must fetch ALL data to check wildcards
    const allData = await browser.storage.local.get(null);
    const targetGain = findBestRule(allData);
    
    applyGain(targetGain);
    if (targetGain !== 1) scan();
  }

  // initial run
  updateVolume();

  // watch for DOM updates
  new MutationObserver(() => {
    if (audioCtx) scan(); 
  }).observe(document, { childList: true, subtree: true });

  // watch for settings changes
  browser.storage.onChanged.addListener((changes, area) => {
    if (area === 'local') {
      // if ANY key changed (e.g. adding a generic wildcard)
      // recalc
      updateVolume();
    }
  });

})();