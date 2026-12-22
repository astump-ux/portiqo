// Portiqo: Messung und Formular für alle Seiten. Bewusst ohne Cookie und ohne localStorage (kein Einwilligungsbanner nötig).
(function(){
  var qs = new URLSearchParams(location.search);
  var V = /^[abc]$/.test(qs.get('v') || '') ? qs.get('v') : 'c';   // ?v=a|b|c erzwingt die Variante, sonst C
  var PAGE = document.body.getAttribute('data-page') || 'start';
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
    function chips(name, opts, multi){
      return '<div class="chips">' + opts.map(function(o){
        return '<label><input type="' + (multi ? 'checkbox' : 'radio') + '" name="' + name + '" value="' + o + '"><span>' + o + '</span></label>';
      }).join('') + '</div>';
    }
    return '' +
      '<h3>Fast geschafft – bitte bestätige deine E-Mail.</h3>' +
      '<p>Wir haben dir einen Link geschickt. Erst nach dem Klick ist deine Anfrage gültig.</p>' +
      '<form class="survey">' +
        '<p class="ql" style="margin-bottom:12px">Optional: 4 kurze Fragen, damit wir Portiqo passend für dich bauen.</p>' +
        '<div class="q"><p class="ql">Wie viele Einzelaktien hast du im Depot?</p>' + chips('stocks', ['keine','1–5','6–15','16–30','über 30']) + '</div>' +
        '<div class="q"><p class="ql">Was würdest du zuerst nutzen?</p>' + chips('first', ['Ereignis-Monitoring','Morgen-Briefing','Analysen','Eigene Regeln']) + '</div>' +
        '<div class="q"><p class="ql">Wie oft möchtest du von Portiqo hören?</p>' + chips('cadence', ['jeden Börsentag','einmal pro Woche','nur bei Signalen']) + '</div>' +
        '<div class="q"><p class="ql">Was nutzt du heute schon? (mehrere möglich)</p>' + chips('tools', ['Parqet','getquin','Finanzfluss Copilot','Excel','App vom Broker','nichts','anderes'], true) + '</div>' +
        '<button class="btn btn-primary" type="submit">Antworten senden</button>' +
        '<p class="thanks">Danke! Das hilft uns sehr.</p>' +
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
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { err.textContent = 'Bitte gib eine gültige E-Mail-Adresse ein.'; return; }
      var watchEl = form.querySelector('input[name=watch]');
      var btn = form.querySelector('button[type=submit]'); btn.disabled = true;
      fetch('/api/waitlist', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email, variant: V, utm: utm, watch: watchEl ? watchEl.value.trim().slice(0, 300) : '',
          form: form.getAttribute('data-form'), referrer: document.referrer ? document.referrer.slice(0, 200) : null,
          company: form.querySelector('input[name=company]').value }) })
        .then(function(r){ return r.json().then(function(j){ return { ok: r.ok, j: j }; }); })
        .then(function(res){
          btn.disabled = false;
          if (!res.ok || !res.j.ok) { err.textContent = (res.j && res.j.error) || 'Das hat nicht geklappt. Bitte versuch es noch einmal.'; return; }
          token = res.j.token || null;
          showDone(form.nextElementSibling);
        })
        .catch(function(){ btn.disabled = false; err.textContent = 'Keine Verbindung. Bitte versuch es noch einmal.'; });
    });
  });
})();
