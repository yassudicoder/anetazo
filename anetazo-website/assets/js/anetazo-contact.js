/* Contact form in the home page's contact section (index.html, <form id="contact-form">).
   Styles: assets/css/anetazo-forms.css (.ct). Settings: assets/js/anetazo-forms.js.
   Each message is emailed to contact@anetazo.com through Web3Forms, straight from the visitor's browser, with the
   visitor's email as the reply-to address, so replying to the email answers the visitor.
   Until the Web3Forms key is set, sending opens the visitor's own email app with the message filled in instead. */
(function () {
  var form = document.getElementById('contact-form');
  if (!form) return;
  var FORMS = window.ANETAZO_FORMS || {};
  var ENDPOINT = FORMS.endpoint || 'https://api.web3forms.com/submit';
  var KEY = FORMS.key || '';
  var INBOX = FORMS.inbox || 'contact@anetazo.com';
  var EMAIL = /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]{2,}$/;
  var RULES = [
    { id: 'ct-name', ok: function (v) { return v.length >= 2; }, msg: 'Enter your name.' },
    { id: 'ct-email', ok: function (v) { return EMAIL.test(v); }, msg: 'Enter the email we should reply to, like you@company.com.' },
    { id: 'ct-phone', ok: function (v) { return !v || /^\+?[\d\s()-]{7,}$/.test(v); }, msg: 'Enter a valid phone number, or leave it blank.' },
    { id: 'ct-message', ok: function (v) { return v.length >= 10; }, msg: 'Tell us a little more: at least 10 characters.' }
  ];
  function byId(id) { return document.getElementById(id); }
  var btn = byId('ct-submit'), label = byId('ct-submit-label'), alertBox = byId('ct-error'), done = byId('ct-done');
  var LABEL_HTML = label.innerHTML, attempted = false;

  function check(rule) {
    var input = byId(rule.id), err = byId(rule.id + '-err'), valid = rule.ok(input.value.trim());
    input.setAttribute('aria-invalid', valid ? 'false' : 'true');
    err.textContent = valid ? '' : rule.msg;
    err.hidden = valid;
    return valid;
  }
  RULES.forEach(function (rule) {
    byId(rule.id).addEventListener('input', function () { if (attempted) check(rule); });
  });

  function fields() {
    var raw = new FormData(form);
    function val(name) { return String(raw.get(name) || '').trim(); }
    return { topic: val('topic') || 'General', name: val('name'), email: val('email'), company: val('company'),
      phone: val('phone'), message: val('message'), trap: val('company_website') };
  }
  function subject(f) { return 'Website message: ' + f.topic + ' · ' + f.name + (f.company ? ', ' + f.company : ''); }

  // One email per message, with readable field names. Web3Forms lists the fields in the order they are added.
  function web3Data(f) {
    var fd = new FormData();
    function add(lab, value) { if (value) fd.append(lab, value); }
    fd.append('access_key', KEY);
    fd.append('subject', subject(f));
    fd.append('from_name', 'Anetazo website');
    fd.append('replyto', f.email);
    add('Topic', f.topic);
    add('Name', f.name);
    add('Email', f.email);
    add('Company', f.company);
    add('Phone / WhatsApp', f.phone);
    add('Message', f.message);
    add('Page', location.href.split('#')[0]);
    return fd;
  }
  function mailto(f) {
    var body = [f.message, '', '—', f.name + (f.company ? ', ' + f.company : ''), f.email, f.phone].filter(function (line, i) {
      return i < 3 || line;
    }).join('\n');
    return 'mailto:' + INBOX + '?subject=' + encodeURIComponent(subject(f)) + '&body=' + encodeURIComponent(body);
  }
  function send(f) {
    if (!KEY) {
      console.warn('[contact] The Web3Forms key in anetazo-forms.js is empty, so the message went to the visitor\'s email app.');
      window.location.href = mailto(f);
      return Promise.resolve('mailto');
    }
    return fetch(ENDPOINT, { method: 'POST', body: web3Data(f), headers: { Accept: 'application/json' } })
      .then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (json) {
          if (!res.ok || json.success === false) throw new Error(json.message || (json.body && json.body.message) || res.status);
          return 'sent';
        });
      });
  }

  function showDone(f, how) {
    byId('ct-done-title').textContent = 'Thanks, ' + f.name.split(/\s+/)[0];
    var text = byId('ct-done-text'), strong = document.createElement('strong');
    text.textContent = '';
    if (how === 'mailto') {
      strong.textContent = INBOX;
      text.append('Your email app should now open with your message to ', strong, '. Press Send there and it reaches our team.');
    } else {
      strong.textContent = f.email;
      text.append('Your message is with our team. We’ll reply to ', strong, '.');
    }
    form.hidden = true;
    done.hidden = false;
    done.focus();
  }
  function showError() {
    var a = document.createElement('a');
    a.href = 'mailto:' + INBOX;
    a.textContent = INBOX;
    alertBox.textContent = '';
    alertBox.append('We couldn’t send your message. Check your connection and try again, or email us at ', a, '.');
    alertBox.hidden = false;
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (btn.disabled) return;
    attempted = true;
    alertBox.hidden = true;
    var firstBad = null;
    RULES.forEach(function (rule) { if (!check(rule) && !firstBad) firstBad = rule.id; });
    if (firstBad) { byId(firstBad).focus(); return; }
    var f = fields();
    if (f.trap) { showDone(f, 'sent'); return; }   // spam trap filled: a bot. Pretend it worked.
    btn.disabled = true;
    label.textContent = 'Sending…';
    send(f).then(function (how) { showDone(f, how); }, showError)
      .then(function () { btn.disabled = false; label.innerHTML = LABEL_HTML; });
  });

  byId('ct-again').addEventListener('click', function () {
    form.reset();
    attempted = false;
    RULES.forEach(function (rule) { byId(rule.id).removeAttribute('aria-invalid'); byId(rule.id + '-err').hidden = true; });
    alertBox.hidden = true;
    done.hidden = true;
    form.hidden = false;
    byId('ct-name').focus();
  });
})();
