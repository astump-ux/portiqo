// Portiqo: Messung und Formular für alle Seiten. Bewusst ohne Cookie und ohne localStorage (kein Einwilligungsbanner nötig).
(function(){
  var qs = new URLSearchParams(location.search);
  var V = /^[abc]$/.test(qs.get('v') || '') ? qs.get('v') : 'c';   // ?v=a|b|c erzwingt die Variante, sonst C
  var PAGE = document.body.getAttribute('data-page') || 'start';
  // Sprache der Seite (html lang). Englische Seiten melden die Variante mit Anhang „-en“ (c-en), deutsche unverändert (c).
  var EN = document.documentElement.lang === 'en';
  function t(de, en){ return EN ? en : de; }
  if (EN) V += '-en';
  var utm = {};
  ['utm_source','utm_medium','utm_campaign','utm_content','utm_term'].forEach(function(k){ if (qs.get(k)) utm[k] = qs.get(k).slice(0,100); });

  function track(ev){
    try {
      var body = JSON.stringify({ event: ev, page: PAGE, variant: V, utm_source: utm.utm_source || null, utm_campaign: utm.utm_campaign || null });
      if (navigator.sendBeacon) navigator.sendBeacon('/api/track', new Blob([body], { type: 'application/json' }));
      else fetch('/api/track', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: body, keepalive: true });
    } catch (e) {}
  }
  track('view');

  document.querySelectorAll('[data-track]').forEach(function(el){
    el.addEventListener('click', function(){ track(el.getAttribute('data-track')); });
  });

  // Umschalter EN / DE: Kampagnen-Parameter und Anker mitnehmen.
  document.querySelectorAll('.lang a').forEach(function(a){
    var ziel = a.getAttribute('href');
    a.addEventListener('click', function(){ a.setAttribute('href', ziel + location.search + location.hash); });
  });

  // Klick auf „Zugang anfragen“ (Nav/Fuß): Cursor direkt ins E-Mail-Feld des ersten Formulars der Seite.
  document.querySelectorAll('a[href="#beta"]').forEach(function(a){
    a.addEventListener('click', function(){
      setTimeout(function(){
        var i = document.querySelector('form.signup input[type=email]');
        if (i) i.focus({ preventScroll: true });
      }, 350);
    });
  });

  var started = false;
  document.querySelectorAll('.signup input[type=email]').forEach(function(inp){
    inp.addEventListener('focus', function(){ if (!started) { started = true; track('form_start'); } });
  });

  var token = null;

  function surveyHtml(){
    // Gespeichert wird immer der deutsche Wert (value), übersetzt ist nur die Anzeige.
    function chips(name, opts, multi, en){
      return '<div class="chips">' + opts.map(function(o, i){
        return '<label><input type="' + (multi ? 'checkbox' : 'radio') + '" name="' + name + '" value="' + o + '"><span>' + (EN && en ? en[i] : o) + '</span></label>';
      }).join('') + '</div>';
    }
    return '' +
      '<h3>' + t('Fast geschafft – bitte bestätige deine E-Mail.', 'Almost done – please confirm your email.') + '</h3>' +
      '<p>' + t('Wir haben dir einen Link geschickt. Erst nach dem Klick ist deine Anfrage gültig.', 'We have sent you a link. Your request only counts once you have clicked it.') + '</p>' +
      '<form class="survey">' +
        '<p class="ql" style="margin-bottom:12px">' + t('Optional: 4 kurze Fragen, damit wir Portiqo passend für dich bauen.', 'Optional: 4 short questions to help us build Portiqo.') + '</p>' +
        '<div class="q"><p class="ql">' + t('Wie viele Einzelaktien hast du im Depot?', 'How many individual stocks do you hold?') + '</p>' + chips('stocks', ['keine','1–5','6–15','16–30','über 30'], false, ['none','1–5','6–15','16–30','more than 30']) + '</div>' +
        '<div class="q"><p class="ql">' + t('Was würdest du zuerst nutzen?', 'What would you use first?') + '</p>' + chips('first', ['Ereignis-Monitoring','Morgen-Briefing','Analysen','Eigene Regeln'], false, ['Event monitoring','Morning email','Analyses','My own rules']) + '</div>' +
        '<div class="q"><p class="ql">' + t('Wie oft möchtest du von Portiqo hören?', 'How often would you like to hear from Portiqo?') + '</p>' + chips('cadence', ['jeden Börsentag','einmal pro Woche','nur bei Signalen'], false, ['every trading day','once a week','only when there is a signal']) + '</div>' +
        '<div class="q"><p class="ql">' + t('Was nutzt du heute schon? (mehrere möglich)', 'What do you already use today? (choose any that apply)') + '</p>' + chips('tools', ['Parqet','getquin','Finanzfluss Copilot','Excel','App vom Broker','nichts','anderes'], true, ['Parqet','getquin','Finanzfluss Copilot','Excel','My broker\'s app','nothing','something else']) + '</div>' +
        '<button class="btn btn-primary" type="submit">' + t('Antworten senden', 'Send answers') + '</button>' +
        '<p class="thanks">' + t('Danke! Das hilft uns sehr.', 'Thank you! That helps us a lot.') + '</p>' +
      '</form>';
  }

  function sendSurvey(extra){
    if (!token) return Promise.resolve();
    return fetch('/api/survey', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.assign({ token: token }, extra || {})) }).catch(function(){});
  }

  function showDone(container){
    document.querySelectorAll('.signup').forEach(function(f){ f.style.display = 'none'; });
    var box = container;
    box.innerHTML = surveyHtml();
    box.classList.add('on');
    var sf = box.querySelector('form.survey');
    sf.addEventListener('submit', function(e){
      e.preventDefault();
      var data = {};
      ['stocks','first','cadence'].forEach(function(n){ var c = sf.querySelector('input[name=' + n + ']:checked'); if (c) data[n] = c.value; });
      data.tools = Array.prototype.map.call(sf.querySelectorAll('input[name=tools]:checked'), function(c){ return c.value; });
      var btn = sf.querySelector('button'); btn.disabled = true;
      sendSurvey(data).then(function(){
        btn.style.display = 'none';
        sf.querySelector('.thanks').style.display = 'block';
        track('survey_submit');
      });
    });
  }

  document.querySelectorAll('form.signup').forEach(function(form){
    var err = form.querySelector('.err');
    form.addEventListener('submit', function(e){
      e.preventDefault();
      err.textContent = '';
      var email = form.querySelector('input[name=email]').value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { err.textContent = t('Bitte gib eine gültige E-Mail-Adresse ein.', 'Please enter a valid email address.'); return; }
      var watchEl = form.querySelector('input[name=watch]');
      var btn = form.querySelector('button[type=submit]'); btn.disabled = true;
      fetch('/api/waitlist', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email, variant: V, lang: t('de', 'en'), utm: utm, watch: watchEl ? watchEl.value.trim().slice(0, 300) : '',
          form: form.getAttribute('data-form'), referrer: document.referrer ? document.referrer.slice(0, 200) : null,
          company: form.querySelector('input[name=company]').value }) })
        .then(function(r){ return r.json().then(function(j){ return { ok: r.ok, j: j }; }); })
        .then(function(res){
          btn.disabled = false;
          if (!res.ok || !res.j.ok) { err.textContent = (res.j && res.j.error) || t('Das hat nicht geklappt. Bitte versuch es noch einmal.', 'That did not work. Please try again.'); return; }
          token = res.j.token || null;
          showDone(form.nextElementSibling);
        })
        .catch(function(){ btn.disabled = false; err.textContent = t('Keine Verbindung. Bitte versuch es noch einmal.', 'No connection. Please try again.'); });
    });
  });
})();
