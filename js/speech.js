/* Felolvasás: Web Speech API (magyar hang), vagy szavanként megadott hangfájl. */
(function () {
  var SP = {
    supported: 'speechSynthesis' in window,
    voices: [],      // magyar hangok
    voice: null,
    rate: 0.85,
    speaking: false,
    _audio: null,
    _token: 0,
    onstate: null
  };

  function score(v) {
    var n = (v.name || '').toLowerCase(), s = 0;
    if (/natural|online|neural/.test(n)) s += 50;      // Edge természetes hangjai
    if (/noémi|noemi|tamás|tamas/.test(n)) s += 20;
    if (/google/.test(n)) s += 10;
    if (/szabolcs/.test(n)) s += 5;                     // Windows beépített
    if (v.localService === false) s += 3;
    return s;
  }

  SP.loadVoices = function () {
    if (!SP.supported) return;
    var all = window.speechSynthesis.getVoices() || [];
    SP.voices = all.filter(function (v) { return /^hu(\b|-|_)/i.test(v.lang || ''); })
      .sort(function (a, b) { return score(b) - score(a); });
    var pref = HT.Store && HT.Store.data.settings.voiceURI;
    var found = null;
    if (pref) for (var i = 0; i < SP.voices.length; i++) if (SP.voices[i].voiceURI === pref) found = SP.voices[i];
    SP.voice = found || SP.voices[0] || null;
  };

  SP.init = function () {
    if (!SP.supported) return;
    SP.loadVoices();
    window.speechSynthesis.onvoiceschanged = SP.loadVoices;
    // néhány böngésző csak késve tölti be a hangokat
    setTimeout(SP.loadVoices, 400);
    setTimeout(SP.loadVoices, 1500);
  };

  SP.hasHungarian = function () { return SP.voices.length > 0; };

  SP.cycleVoice = function (dir) {
    if (!SP.voices.length) return null;
    var i = SP.voices.indexOf(SP.voice);
    i = (i + dir + SP.voices.length) % SP.voices.length;
    SP.voice = SP.voices[i];
    return SP.voice;
  };

  SP.voiceName = function () {
    if (!SP.voice) return SP.supported ? 'nincs magyar hang' : 'nem támogatott';
    return SP.voice.name.replace(/Microsoft\s*/i, '').replace(/\s*-\s*Hungarian.*$/i, '').replace(/\(Hungary\)|\(Magyarország\)/i, '').replace(/Online \(Natural\)/i, '(természetes)').trim();
  };

  function setSpeaking(on) {
    SP.speaking = on;
    if (SP.onstate) SP.onstate(on);
  }

  SP.cancel = function () {
    SP._token++;
    if (SP.supported) window.speechSynthesis.cancel();
    if (SP._audio) { try { SP._audio.pause(); } catch (e) { } SP._audio = null; }
    setSpeaking(false);
  };

  /* Szövegek sorban felolvasása, a végén callback. */
  SP.say = function (texts, done) {
    SP.cancel();
    var token = SP._token;
    if (!Array.isArray(texts)) texts = [texts];
    texts = texts.filter(Boolean);
    if (!SP.supported || !texts.length) { if (done) setTimeout(done, 300); return; }
    setSpeaking(true);
    var i = 0;
    var watchdog = null;
    function next() {
      if (token !== SP._token) return;
      if (i >= texts.length) { setSpeaking(false); if (done) done(); return; }
      var u = new SpeechSynthesisUtterance(texts[i++]);
      u.lang = 'hu-HU';
      if (SP.voice) u.voice = SP.voice;
      u.rate = SP.rate;
      u.pitch = 1.0;
      var fired = false;
      function adv(delay) {
        if (fired) return;
        fired = true;
        clearTimeout(watchdog);
        setTimeout(next, delay);
      }
      u.onend = function () { adv(260); };
      u.onerror = function () { adv(50); };
      window.speechSynthesis.speak(u);
      // biztonsági időzítő, ha az onend elmaradna
      watchdog = setTimeout(function () { adv(0); }, 2500 + u.text.length * 160 / SP.rate);
    }
    next();
  };

  /* Egy szó felolvasása (hangfájl esetén azt játssza le). */
  SP.sayWord = function (entry, withSentence, done) {
    if (entry.audio) {
      SP.cancel();
      var token = SP._token;
      var a = new Audio(entry.audio);
      SP._audio = a;
      setSpeaking(true);
      a.onended = a.onerror = function () {
        if (token !== SP._token) return;
        SP._audio = null;
        if (withSentence && entry.mondat) SP.say([entry.mondat], done);
        else { setSpeaking(false); if (done) done(); }
      };
      a.play().catch(function () { setSpeaking(false); SP.say([entry.szo], done); });
      return;
    }
    var list = [entry.szo];
    if (withSentence && entry.mondat) list.push(entry.mondat);
    SP.say(list, done);
  };

  HT.Speech = SP;
})();
