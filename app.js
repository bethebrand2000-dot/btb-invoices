(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var MAX_ITEMS = 12;
  var KEYS = { token: 'btb-token', data: 'btb-data', draft: 'btb-draft' };
  var S = { settings: null, clients: [], invoices: [], sheetUrl: '', folderUrl: '', token: '', loaded: false, syncedAt: 0,
    filter: 'All', editing: '', draft: null, cleared: null, justMade: '',
    outbox: [], writes: 0, stuck: '', syncWanted: false, pdfError: {}, paperFailed: false, route: 'home', open: '' };

  /* ---------- Small tools ---------- */

  var ICONS = {
    home: '<path d="M3 11 12 4l9 7v8a1.5 1.5 0 0 1-1.5 1.5H15v-6H9v6H4.500A1.500 1.500 0 0 1 3 19z"/>',
    file: '<path d="M6 3h8l5 5v13H6z"/><path d="M14 3v5h5M9 13h7M9 17h5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    users: '<circle cx="9" cy="8" r="3.500"/><path d="M2.500 20c.4-3.700 3-5.500 6.500-5.500s6.100 1.800 6.500 5.500M16 4.800a3.500 3.500 0 0 1 0 6.400M18 15c2 .7 3.200 2.300 3.500 5"/>',
    more: '<circle cx="5" cy="12" r="1.400"/><circle cx="12" cy="12" r="1.400"/><circle cx="19" cy="12" r="1.400"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    check: '<path d="M5 12.500l4.500 4.500L19 7.500"/>',
    repeat: '<path d="M4 11V9.500A3.500 3.500 0 0 1 7.500 6H20M17 3l3 3-3 3M20 13v1.500a3.500 3.500 0 0 1-3.500 3.500H4M7 21l-3-3 3-3"/>',
    share: '<path d="M12 15V4M8 7.500 12 3.500l4 4M6 11H5v9.500h14V11h-1"/>',
    download: '<path d="M12 4v11M8 11.500l4 4 4-4M5 20h14"/>',
    edit: '<path d="M4 20l1-4.500L16 4.500 19.500 8 8.500 19z"/>',
    chat: '<path d="M4 20l1.300-4A8 8 0 1 1 8.500 19z"/>',
    sheet: '<path d="M4 4h16v16H4zM4 10h16M4 15h16M10 10v10"/>',
    folder: '<path d="M3 6h6l2 2.500h10V19H3z"/>',
    out: '<path d="M9 5h10v10M19 5 6 18"/>',
    trash: '<path d="M5 7h14M10 7V4.500h4V7M7 7l1 13h8l1-13"/>'
  };
  function icon(name) {
    var i = document.createElement('i');
    i.dataset.icon = name;
    drawIcon(i);
    return i;
  }
  function drawIcon(i) {
    i.setAttribute('aria-hidden', 'true');
    i.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + ICONS[i.dataset.icon] + '</svg>';
  }

  function el(tag, props) {
    var node = document.createElement(tag);
    Object.keys(props || {}).forEach(function (k) {
      if (k === 'text') node.textContent = props[k];
      else if (k === 'click') node.addEventListener('click', props[k]);
      else if (props[k] !== undefined && props[k] !== null) node.setAttribute(k, props[k]);
    });
    for (var i = 2; i < arguments.length; i++) if (arguments[i]) node.append(arguments[i]);
    return node;
  }
  function fill(box, nodes) { box.replaceChildren.apply(box, nodes.filter(Boolean)); }
  function read(key) { try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; } }
  function keep(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {} }
  function forget(key) { try { localStorage.removeItem(key); } catch (e) {} }

  var toastTimer;
  function toast(text, ms) {
    $('toast').textContent = text;
    $('toast').classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { $('toast').classList.remove('on'); }, ms || 3500);
  }

  function todayIso() {
    var d = new Date();
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function showDate(iso) { return iso ? iso.split('-').reverse().join('/') : ''; }
  function shortDate(iso) { var p = iso.split('-'); return iso ? Number(p[2]) + ' ' + MONTHS[p[1] - 1].slice(0, 3) : ''; }
  function rupees(n) { return '\u20B9' + (n ? formatAmount_(n) : '0'); }
  function showSum(node, n) { node.textContent = rupees(n); node.classList.toggle('long', node.textContent.length > 8); }
  function parseAmount(s) {
    var n = Number(String(s).replace(/[,\s\u20B9]/g, ''));
    return isFinite(n) ? Math.round(n * 100) / 100 : NaN;
  }
  function sum(list, pick) { return list.reduce(function (s, x) { return s + Math.round((pick ? pick(x) : x.amount) * 100); }, 0) / 100; }
  function norm(s) { return String(s || '').replace(/\s+/g, ' ').trim().toLowerCase(); }
  function initials(name) {
    var w = name.replace(/[^\p{L}\p{N}\s]/gu, ' ').trim().split(/\s+/);
    return ((w[0] || '?')[0] + (w[1] ? w[1][0] : '')).toUpperCase();
  }
  function avatar(name) { return el('span', { class: 'avatar', 'aria-hidden': 'true', text: initials(name) }); }
  function oneLine(address) { return address.replace(/\s*\n\s*/g, ', '); }
  function newId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 10); }
  /* With two Google accounts signed in, a plain link opens as the first one. This lets the person pick the right one. */
  function pickAccount(url) { return 'https://accounts.google.com/AccountChooser?continue=' + encodeURIComponent(url); }
  function plural(n, word) { return n + ' ' + word + (n === 1 ? '' : 's'); }

  function clientById(id) { return S.clients.filter(function (c) { return id && c.id === id; })[0]; }
  function clientByName(name) { return S.clients.filter(function (c) { return norm(c.name) === norm(name); })[0]; }
  function invoiceByNo(no) { return S.invoices.filter(function (i) { return i.number === no; })[0]; }
  function invoicesOf(c) { return S.invoices.filter(function (i) { return i.clientId === c.id && i.status !== 'Cancelled'; }); }
  function newestFirst(list) {
    return list.map(function (inv, i) { return [inv, i]; }).sort(function (a, b) {
      return a[0].date === b[0].date ? b[1] - a[1] : (a[0].date < b[0].date ? 1 : -1);
    }).map(function (p) { return p[0]; });
  }
  function lastInvoice(c) { return newestFirst(invoicesOf(c))[0]; }
  function workText(inv) { return inv.items.map(function (i) { return i.description; }).join(', '); }

  /* "December Month Retainer" billed again in January becomes "January Month Retainer". */
  function rollMonth(text, fromIso, toIso) {
    var from = fromIso.split('-').map(Number), to = toIso.split('-').map(Number);
    var shift = (to[0] - from[0]) * 12 + (to[1] - from[1]);
    if (!shift) return text;
    var names = MONTHS.concat(MONTHS.map(function (m) { return m.slice(0, 3); }), ['Sept']);
    var all = names.concat(names.map(function (m) { return m.toUpperCase(); })).sort(function (a, b) { return b.length - a.length; });
    return text.replace(new RegExp('\\b(' + all.join('|') + ')\\b(\\s*,?\\s*)((?:20)\\d{2})?', 'g'), function (whole, name, gap, year) {
      var index = MONTHS.map(function (m) { return m.slice(0, 3).toLowerCase(); }).indexOf(name.slice(0, 3).toLowerCase());
      var total = (year ? Number(year) : 0) * 12 + index + shift;
      var next = MONTHS[((total % 12) + 12) % 12];
      if (name.length <= 4 && !/^(May|June|July)$/i.test(name)) next = next.slice(0, 3);
      if (name === name.toUpperCase()) next = next.toUpperCase();
      return next + gap + (year ? Math.floor(total / 12) : '');
    });
  }

  /* ---------- Talking to Google ---------- */

  function call(action) {
    var args = Array.prototype.slice.call(arguments, 1);
    return fetch(window.API_URL, {
      method: 'POST', body: JSON.stringify({ action: action, args: args, token: S.token }),
      credentials: 'omit', redirect: 'follow', keepalive: action !== 'savePdf' && action !== 'getData', signal: AbortSignal.timeout ? AbortSignal.timeout(60000) : undefined
    }).catch(function (e) {
      throw later(e.name === 'TimeoutError' ? 'Google took too long to answer.' : 'No connection.');
    }).then(function (res) { return res.text(); }).then(function (text) {
      var reply;
      try { reply = JSON.parse(text); } catch (e) { throw later('Google did not answer properly.'); }
      if (reply.ok) return reply.value;
      if (reply.signedOut) signOut(true);
      throw /still running/.test(reply.message) ? later(reply.message) : new Error(reply.message);
    });
  }

  /* A problem that trying again can fix, as opposed to Google refusing the request. */
  function later(message) { var e = new Error(message); e.retry = true; return e; }

  function takeData(data) {
    ['settings', 'clients', 'invoices', 'sheetUrl', 'folderUrl'].forEach(function (k) { if (data[k]) S[k] = data[k]; });
    S.loaded = true;
    remember();
  }
  function remember() {
    keep(KEYS.data, { settings: S.settings, clients: S.clients, invoices: S.invoices, sheetUrl: S.sheetUrl, folderUrl: S.folderUrl });
  }

  var syncing = false;
  function sync() {
    if (syncing || !S.token) return;
    /* What is on this device is newer than the Sheet until every change has been sent. */
    if (S.loaded && unsent()) { S.syncWanted = true; return; }
    syncing = true;
    var writes = S.writes;
    call('getData').then(function (data) {
      if (!S.token) return;
      var newer = unsent() || writes !== S.writes;
      if (newer) S.syncWanted = true;
      if (newer && S.loaded) return;
      var same = S.loaded && ['settings', 'clients', 'invoices'].every(function (k) { return JSON.stringify(data[k]) === JSON.stringify(S[k]); });
      takeData(data);
      S.syncedAt = Date.now();
      showSaving('');
      if (!same) redraw();
    }).catch(function (e) {
      if (!S.token) return;
      showSaving(S.loaded ? 'Showing saved copy' : '');
      if (!S.loaded) fill($('v-loading'), [el('div', { class: 'card empty' }, el('p', { text: e.message }), el('button', { type: 'button', class: 'btn primary', text: 'Try again', click: sync }))]);
    }).then(function () { syncing = false; if (S.syncWanted) pump(); });
  }
  /* PDFs that cannot be made right now must not hold back everything else. */
  function unsent() { return S.outbox.some(function (j) { return j.action !== 'savePdf' || !S.paperFailed; }); }
  /* Updates what is on screen without disturbing anything being typed. */
  function redraw() {
    if (S.route === 'new' && !$('v-new').hidden) { renderPick(); refresh(); } else render(true);
  }

  /* ---------- Saving in the background ----------
     Google takes 2 to 5 seconds per change, so each change shows at once and waits here until the Sheet has it.
     Changes are kept on the device, so closing the app or losing signal does not lose them, and Google treats a repeat
     of the same change as already done, so sending one twice is harmless. */

  var sending = null, tries = 0, retryTimer, JOB = 'btb-job-';

  function loadJobs() {
    var jobs = [];
    try { for (var i = 0; i < localStorage.length; i++) if (localStorage.key(i).indexOf(JOB) === 0) jobs.push(read(localStorage.key(i))); } catch (e) {}
    return jobs.filter(Boolean).sort(function (a, b) { return a.id < b.id ? -1 : 1; });
  }
  function addJob(job) {
    job.id = Date.now().toString(36) + ('000' + (S.writes++).toString(36)).slice(-4) + newId().slice(-4);
    S.outbox.push(job);
    keep(JOB + job.id, job);
    remember();
    pump();
  }
  function dropJob(job) { S.outbox = S.outbox.filter(function (j) { return j !== job; }); forget(JOB + job.id); }
  function waiting(key, pdfToo) { return S.outbox.some(function (j) { return j.key === key && (pdfToo || j.action !== 'savePdf'); }); }

  function pump(again) {
    if (again) { clearTimeout(retryTimer); S.stuck = ''; }
    showSaving();
    if (sending || S.stuck || !S.token) return;
    /* PDFs go last, so they never hold up an invoice. */
    var job = S.outbox.filter(function (j) { return j.action !== 'savePdf'; })[0] || S.outbox[0], args = job && job.args;
    if (!unsent() && S.syncWanted) { S.syncWanted = false; sync(); }
    if (!job) return;
    if (job.action === 'savePdf') {
      var inv = invoiceByNo(job.key);
      if (!S.loaded || !Paper.ready()) return;
      if (!inv) { dropJob(job); return pump(); }
      args = [job.key, Paper.pdf(inv, S.settings).output('datauristring').split('base64,')[1]];
    }
    sending = job;
    call.apply(null, [job.action].concat(args)).then(function (value) {
      tries = 0;
      dropJob(job);
      if (!S.token) return;
      S.writes++;
      settle[job.action](job, value);
    }, function (e) {
      if (!S.token) return;
      if (e.retry) wait(e.message); else { dropJob(job); refused(job, e.message); }
    }).catch(function (e) { console.error(e); S.syncWanted = true; }).then(function () {
      sending = null;
      if (!S.token) return;
      remember();
      redraw();
      pump();
    });
  }
  function wait(message) {
    S.stuck = message;
    retryTimer = setTimeout(function () { pump(true); }, [4000, 15000, 60000][Math.min(tries++, 2)]);
  }
  function showSaving(note) {
    var busy = S.outbox.some(function (j) { return j.action !== 'savePdf'; });
    if (busy) $('sync').textContent = S.stuck ? 'Not saved yet' : 'Saving…';
    else if (note !== undefined || /sav/i.test($('sync').textContent) && !/copy/.test($('sync').textContent)) $('sync').textContent = note || '';
    if (S.route === 'invoice' && S.loaded && invoiceByNo(S.open)) renderDrive(invoiceByNo(S.open));
  }

  /* What Google sends back replaces what was shown in the meantime. */
  var settle = {
    createInvoice: function (job, res) {
      var at = S.invoices.findIndex(function (i) { return i.unsaved === job.args[0].requestId; });
      adopt(job.tempId, res.invoice.clientId);
      if (at < 0) putInvoice(res.invoice);
      else {
        var shown = S.invoices[at].number;
        S.invoices[at] = res.invoice;
        if (shown !== res.invoice.number) {
          follow(shown, res.invoice.number);
          S.syncWanted = true; /* fetch the invoice that took it */
          toast(shown + ' was already used, so this invoice is ' + res.invoice.number, 8000);
        }
      }
      renumber();
      takeClients(res.clients);
      queuePdf(res.invoice.number);
    },
    updateInvoice: function (job, res) {
      adopt(job.tempId, res.invoice.clientId);
      if (!waiting(job.key)) putInvoice(res.invoice);
      takeClients(res.clients);
      queuePdf(job.key);
    },
    setInvoiceStatus: function (job, res) {
      if (!waiting(job.key)) putInvoice(res.invoice);
      if (job.pdf) queuePdf(job.key);
    },
    saveClient: function (job, res) { adopt(job.tempId, res.client.id); takeClients(res.clients); },
    savePdf: function (job, res) { var inv = invoiceByNo(job.key); if (inv) inv.pdfUrl = res.invoice.pdfUrl; }
  };
  function refused(job, message) {
    if (job.action === 'savePdf') { S.pdfError[job.key] = message; return; }
    S.syncWanted = true;
    if (job.action !== 'createInvoice') return toast('Not saved. ' + message, 8000);
    /* Never throw away a typed invoice: hold it here while another one is being written, else put it back in the form. */
    if (S.editing || !isBlank(S.draft)) { S.outbox.unshift(job); keep(JOB + job.id, job); return wait(message); }
    S.invoices = S.invoices.filter(function (i) { return i.unsaved !== job.args[0].requestId; });
    S.draft = job.draft;
    S.draft.dated = true;
    if (/^new-/.test(S.draft.client.id)) S.draft.client.id = '';
    keepDraft();
    if (S.route === 'new' || (S.route === 'invoice' && S.open === job.key)) { go('new', true); fail(message); }
    else toast('Invoice not saved. It is back in New invoice. ' + message, 8000);
  }

  /* A new client gets its real ID from Google. Swap it in everywhere the temporary one was used. */
  function adopt(temp, real) {
    if (!temp || !real) return;
    var swap = function (o, k) { if (o && o[k] === temp) o[k] = real; };
    S.clients.forEach(function (c) { swap(c, 'id'); });
    S.invoices.forEach(function (i) { swap(i, 'clientId'); });
    swap(S.draft.client, 'id');
    swap(editingClient, 'id');
    S.outbox.forEach(function (j) {
      j.args.forEach(function (a) { swap(a, 'id'); if (a) swap(a.client, 'id'); });
      keep(JOB + j.id, j);
    });
  }
  function takeClients(list) {
    if (!S.outbox.some(function (j) { return /Client|createInvoice|updateInvoice/.test(j.action); })) S.clients = list;
  }
  /* The same rules as the Sheet: match by ID, then by name, else add. */
  function putClient(c) {
    var saved = clientById(c.id) || clientByName(c.name), temp = '';
    if (!saved) { temp = 'new-' + newId(); saved = { id: temp }; S.clients.push(saved); }
    saved.name = c.name.trim();
    saved.address = c.address.trim();
    saved.gst = c.gst.trim().toUpperCase();
    saved.phone = c.phone.trim();
    saved.regular = !!c.regular;
    return { client: saved, tempId: temp };
  }
  function follow(from, to) {
    if (S.justMade === from) S.justMade = to;
    if (S.route === 'invoice' && S.open === from) { S.open = to; history.replaceState(null, '', '#invoice/' + encodeURIComponent(to)); }
  }
  /* Invoices still on their way move up if another device took their number. */
  function renumber() {
    var used = S.invoices.filter(function (i) { return !i.unsaved; }).map(function (i) { return i.number; });
    S.invoices.forEach(function (i) {
      if (!i.unsaved) return;
      var number = nextInvoiceNumber_(i.date, used, S.settings);
      if (number !== i.number) {
        S.outbox.forEach(function (j) { if (j.args[0] && j.args[0].requestId === i.unsaved) j.key = number; });
        follow(i.number, number);
        i.number = number;
      }
      used.push(number);
    });
  }
  function queuePdf(no) {
    delete S.pdfError[no];
    if (S.outbox.some(function (j) { return j.action === 'savePdf' && j.key === no && j !== sending; })) return;
    addJob({ action: 'savePdf', args: [], key: no });
  }

  /* ---------- Signing in ---------- */

  function showLogin(message) {
    $('app').hidden = true;
    $('login').hidden = false;
    $('loginError').textContent = message || '';
    $('loginError').hidden = !message;
  }
  function signOut(expired) {
    S.token = '';
    S.loaded = false;
    clearTimeout(retryTimer);
    S.stuck = '';
    [KEYS.token, KEYS.data].forEach(forget);
    if (!expired) { forget(KEYS.draft); S.outbox.slice().forEach(dropJob); }
    document.querySelectorAll('dialog[open]').forEach(function (d) { d.close(); });
    showLogin(expired ? 'The passcode was changed. Enter the new one to continue.' : '');
  }
  $('loginForm').addEventListener('submit', function (e) {
    e.preventDefault();
    if (!$('passcode').value.trim()) { showLogin('Enter the passcode from your Google Sheet.'); return $('passcode').focus(); }
    $('loginBtn').disabled = true;
    $('loginBtn').textContent = 'Checking…';
    call('login', $('passcode').value).then(function (res) {
      S.token = res.token;
      keep(KEYS.token, S.token);
      $('passcode').value = '';
      start();
    }).catch(function (err) { showLogin(err.message); }).then(function () {
      $('loginBtn').disabled = false;
      $('loginBtn').textContent = 'Open invoices';
    });
  });

  /* ---------- Moving between screens ---------- */

  var wide = matchMedia('(min-width: 960px)');
  wide.addEventListener('change', function () { if (S.token) render(true); });
  var TITLES = { home: 'Be The Brand', 'new': 'New invoice', invoices: 'Invoices', invoice: 'Invoice', clients: 'Clients', more: 'More' };
  function go(route, replace) {
    if (location.hash === '#' + route) return render();
    if (replace) { history.replaceState(null, '', '#' + route); render(); } else location.hash = route;
  }
  /* An app left open overnight, or a form started yesterday, must not date today's invoice yesterday.
     A date the person picked themselves stays. */
  function newDay() {
    var today = todayIso(), d = S.draft, changed = S.day && S.day !== today;
    S.day = today;
    if (d && !d.dated && !S.editing && d.date !== today) { d.date = today; $('date').value = today; changed = true; }
    return changed;
  }
  setInterval(function () { if (S.token && S.loaded && newDay()) redraw(); }, 20000);

  function render(quiet) {
    newDay();
    var parts = location.hash.slice(1).split('/');
    var route = TITLES[parts[0]] ? parts[0] : 'home';
    var open = parts.length > 1 ? decodeURIComponent(parts.slice(1).join('/')) : '';
    var moved = route !== S.route || open !== S.open;
    if (S.route === 'new' && route !== 'new' && S.editing) { S.editing = ''; S.draft = read(KEYS.draft) || blankDraft(); }
    if (S.justMade && S.justMade !== open) S.justMade = '';
    S.route = route;
    S.open = open;
    var view = S.loaded ? route : 'loading';
    document.querySelectorAll('.view').forEach(function (v) { v.hidden = v.id !== 'v-' + view; });
    document.body.classList.toggle('writing', route === 'new' && S.loaded);
    $('title').textContent = route === 'new' && S.editing ? 'Correct invoice' : route === 'home' && wide.matches ? 'Home' : TITLES[route];
    $('back').hidden = route !== 'new' && route !== 'invoice';
    $('barLogo').hidden = !$('back').hidden;
    document.querySelectorAll('.nav a').forEach(function (a) {
      if (a.dataset.tab === route || (route === 'invoice' && a.dataset.tab === 'invoices')) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    if (S.loaded) ({ home: renderHome, 'new': fillForm, invoices: renderInvoices, invoice: renderDetail, clients: renderClients, more: renderMore })[route]();
    if (!quiet && moved) { window.scrollTo(0, 0); $('title').focus({ preventScroll: true }); }
  }

  /* ---------- Home ---------- */

  function renderHome() {
    var live = S.invoices.filter(function (i) { return i.status !== 'Cancelled'; });
    var due = live.filter(function (i) { return i.status === 'Unpaid'; });
    var month = todayIso().slice(0, 7);
    showSum($('dueSum'), sum(due));
    $('dueCount').textContent = due.length ? plural(due.length, 'unpaid invoice') : (live.length ? 'Everything is paid' : 'No invoices yet');
    var billed = live.filter(function (i) { return i.date.slice(0, 7) === month; });
    $('billedLabel').textContent = 'Billed in ' + MONTHS[month.slice(5) - 1];
    $('billedSum').textContent = rupees(sum(billed));
    $('billedCount').textContent = plural(billed.length, 'invoice');
    $('gotLabel').textContent = 'Received in ' + MONTHS[month.slice(5) - 1];
    $('gotSum').textContent = rupees(sum(live.filter(function (i) { return i.status === 'Paid' && (i.paidOn || i.date).slice(0, 7) === month; })));

    /* Clients not billed for longest come first, so nobody is missed. */
    var regulars = S.clients.filter(function (c) { return c.regular; }).map(function (c) { return { c: c, last: lastInvoice(c) }; })
      .sort(function (a, b) { return a.last && b.last ? (a.last.date < b.last.date ? -1 : a.last.date > b.last.date ? 1 : 0) : (a.last ? -1 : b.last ? 1 : 0); });
    fill($('homeClients'), regulars.length ? regulars.map(function (r) {
      return el('div', {}, avatar(r.c.name),
        el('span', { class: 'row-text' }, el('b', { text: r.c.name }),
          el('small', { text: r.last ? 'Last billed ' + shortDate(r.last.date) + ', ' + rupees(r.last.amount) : 'Not billed yet' })),
        el('button', { type: 'button', class: 'pill-btn', text: 'Bill', 'aria-label': 'Bill ' + r.c.name, click: function () { billClient(r.c); } }));
    }) : [el('p', { class: 'empty', text: 'Tick "Regular client" on anyone you bill often and they show up here.' })]);

    var recent = newestFirst(S.invoices).slice(0, 5);
    $('seeAll').hidden = !recent.length;
    fill($('homeInvoices'), recent.length ? recent.map(foil) : [el('div', { class: 'card empty first' }, el('div', {}, el('p', { text: 'Your invoices show up here, and in your Google Sheet.' }),
      el('a', { class: 'btn primary', href: '#new', text: 'Create your first invoice' })), el('div', { class: 'peek', 'aria-hidden': 'true' }))]);
    var peek = document.querySelector('.peek');
    if (peek && wide.matches) paint(peek, { number: nextInvoiceNumber_(todayIso(), [], S.settings), date: todayIso(), clientName: '', address: '', gst: '', status: 'Unpaid', items: [{ description: '', amount: 0 }] });
  }

  function foil(i) {
    return el('a', { class: 'foil', 'data-status': i.status, href: '#invoice/' + encodeURIComponent(i.number) },
      el('span', { class: 'f-text' }, el('span', { class: 'f-no', text: i.number }), el('b', { text: i.clientName }), el('small', {},
        el('span', { class: 'f-date', text: shortDate(i.date) }), el('span', { class: 'f-sep', text: ', ' }), el('span', { class: 'f-work', text: workText(i) }))),
      el('span', { class: 'f-end' }, el('b', { text: rupees(i.amount) }), el('span', { class: 'tag', 'data-status': i.unsaved ? 'Cancelled' : i.status, text: i.unsaved ? 'Saving' : i.status })));
  }

  /* ---------- New invoice ---------- */

  function copyClient(c) { return { id: c.id, name: c.name, address: c.address, gst: c.gst, phone: c.phone, regular: c.regular }; }
  function blankClient(name) { return { id: '', name: name || '', address: '', gst: '', phone: '', regular: false }; }
  function blankDraft() { return { requestId: newId(), date: todayIso(), dated: false, mode: 'pick', client: blankClient(), items: [{ description: '', amount: '' }] }; }
  function isBlank(d) { return !d.client.name && !d.client.address && noLines(d); }
  function noLines(d) { return d.items.every(function (i) { return !i.description && !i.amount; }); }
  function keepDraft() { if (!S.editing) { if (isBlank(S.draft)) forget(KEYS.draft); else keep(KEYS.draft, S.draft); } }

  function billClient(c) {
    S.editing = '';
    S.cleared = null;
    S.draft = blankDraft();
    S.draft.client = copyClient(c);
    S.draft.mode = 'card';
    go('new');
  }
  function rolled(inv, date) {
    return inv.items.map(function (i) { return { description: rollMonth(i.description, inv.date, date), amount: formatAmount_(i.amount) }; });
  }
  function snapshot(inv) {
    var c = clientById(inv.clientId) || clientByName(inv.clientName);
    return { id: c ? c.id : '', name: inv.clientName, address: inv.address, gst: inv.gst, phone: c ? c.phone : '', regular: c ? c.regular : false };
  }

  var FIELDS = { cName: 'name', cAddress: 'address', cGst: 'gst', cPhone: 'phone' };

  function fillForm() {
    var d = S.draft;
    $('editNote').hidden = !S.editing;
    $('editText').textContent = 'Correcting ' + S.editing + '. The number stays the same.';
    $('date').value = d.date;
    $('pickSearch').value = '';
    clearErrors();
    renderClientStep();
    renderLines();
    refresh();
    renderCreate();
  }
  function renderCreate() { $('create').disabled = false; $('create').textContent = S.editing ? 'Save correction' : 'Create invoice'; }

  function renderClientStep() {
    var d = S.draft, c = d.client;
    $('pick').hidden = d.mode !== 'pick';
    $('chosen').hidden = d.mode !== 'card';
    $('fields').hidden = d.mode !== 'fields';
    if (d.mode === 'pick') renderPick();
    if (d.mode === 'card') {
      fill($('chosen'), [avatar(c.name),
        el('div', { class: 'c-text' }, el('b', { text: c.name }), el('p', { text: (c.address || 'No address saved') + (c.gst ? '\nGST No : ' + c.gst : '') })),
        el('div', { class: 'c-links' },
          el('button', { type: 'button', class: 'link', text: 'Change client', click: function () { d.mode = 'pick'; $('pickSearch').value = ''; renderClientStep(); $('pickSearch').focus(); } }),
          el('button', { type: 'button', class: 'link', text: 'Edit details', click: function () { d.mode = 'fields'; renderClientStep(); $('cAddress').focus(); } }))]);
    }
    if (d.mode === 'fields') {
      Object.keys(FIELDS).forEach(function (id) { $(id).value = c[FIELDS[id]] || ''; });
      $('cRegular').checked = !!c.regular;
    }
  }

  function renderPick() {
    if (S.draft.mode !== 'pick') return;
    var typed = $('pickSearch').value.trim(), q = norm(typed);
    var order = {};
    S.invoices.forEach(function (i, n) { order[i.clientId] = n + 1; });
    var list = S.clients.filter(function (c) { return !q || norm(c.name + ' ' + c.address).indexOf(q) >= 0; })
      .sort(function (a, b) { return a.regular === b.regular ? (order[b.id] || 0) - (order[a.id] || 0) : (a.regular ? -1 : 1); }).slice(0, 6);
    var rows = list.map(function (c) {
      return el('button', { type: 'button', class: 'row', click: function () { chooseClient(c); } }, avatar(c.name),
        el('span', { class: 'row-text' }, el('b', { text: c.name }), el('small', { text: oneLine(c.address) || 'No address saved' })));
    });
    if (!q || !clientByName(typed)) {
      rows.push(el('button', { type: 'button', class: 'row add', click: function () { startNewClient(typed); } }, icon('plus'),
        el('span', { text: typed ? 'Add "' + typed + '" as a new client' : 'Add a new client' })));
    }
    fill($('pickList'), rows);
  }
  function chooseClient(c) {
    S.draft.client = copyClient(c);
    S.draft.mode = 'card';
    clearErrors();
    renderClientStep();
    refresh();
  }
  function startNewClient(name) {
    S.draft.client = blankClient(name);
    S.draft.mode = 'fields';
    clearErrors();
    renderClientStep();
    refresh();
    $(name ? 'cAddress' : 'cName').focus();
  }

  function renderLines(focusLast) {
    var items = S.draft.items;
    fill($('lines'), items.map(function (item, i) {
      var what = el('textarea', { rows: '1', 'aria-label': 'Description, line ' + (i + 1), placeholder: i ? 'Description' : 'December Month Retainer', autocapitalize: 'sentences' });
      what.value = item.description;
      what.addEventListener('input', function () { item.description = what.value.replace(/\n/g, ' '); refresh(); });
      var amount = el('input', { type: 'text', inputmode: 'decimal', 'aria-label': 'Amount in rupees, line ' + (i + 1), placeholder: 'Amount', autocomplete: 'off' });
      amount.value = item.amount;
      amount.addEventListener('input', function () { item.amount = amount.value; refresh(); });
      amount.addEventListener('blur', function () { var n = parseAmount(item.amount); if (n > 0) amount.value = item.amount = formatAmount_(n); });
      var line = el('div', { class: 'line' }, what, el('div', { class: 'money' + (items.length > 1 ? '' : ' only') }, amount));
      if (items.length > 1) {
        line.append(el('button', { type: 'button', class: 'rm', 'aria-label': 'Remove line ' + (i + 1), click: function () { items.splice(i, 1); renderLines(); refresh(); } }, icon('trash')));
      }
      return line;
    }));
    $('addLine').hidden = items.length >= MAX_ITEMS;
    if (focusLast) $('lines').lastChild.querySelector('textarea').focus();
  }

  function draftInvoice() {
    var d = S.draft, date = d.date || todayIso();
    return {
      number: S.editing || nextInvoiceNumber_(date, S.invoices.map(function (i) { return i.number; }), S.settings),
      date: date, clientName: d.client.name, address: d.client.address, gst: d.client.gst, status: 'Unpaid',
      items: d.items.map(function (i) { return { description: i.description, amount: parseAmount(i.amount) || 0 }; })
    };
  }

  var painting = 0;
  function refresh() {
    keepDraft();
    var d = S.draft, inv = draftInvoice(), total = sum(inv.items);
    if (!isBlank(d)) S.cleared = null;
    $('clearForm').textContent = S.cleared ? 'Undo clear' : 'Clear form';
    $('clearForm').hidden = !!S.editing || (isBlank(d) && !S.cleared);
    $('nextNo').textContent = inv.number;
    $('total').textContent = rupees(total);
    $('words').textContent = total ? amountInWords_(total) : '';

    var gst = (d.client.gst || '').trim();
    $('cGstHint').hidden = !gst || /^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z\d]Z[A-Z\d]$/i.test(gst);
    var twin = clientByName(d.client.name);
    $('cTwin').hidden = !twin || twin.id === d.client.id;
    if (twin) {
      $('cTwin').firstElementChild.textContent = twin.name + ' is already saved.';
      $('cTwinUse').onclick = function () { chooseClient(twin); };
    }

    var known = clientById(d.client.id), last = known && !S.editing && noLines(d) ? lastInvoice(known) : null;
    $('repeat').hidden = !last;
    if (last) {
      var lines = rolled(last, d.date || todayIso());
      $('repeatTitle').textContent = 'Same as last time, ' + rupees(last.amount);
      $('repeatText').textContent = lines.map(function (l) { return l.description; }).join(', ');
      $('repeat').onclick = function () { d.items = lines; renderLines(); refresh(); };
    }
    cancelAnimationFrame(painting);
    painting = requestAnimationFrame(function () { paint($('livePaper'), inv); });
  }

  function paint(box, inv) {
    if (box.id === 'livePaper' && !box.offsetParent) return; /* not shown on phones */
    if (Paper.ready()) box.innerHTML = Paper.svg(inv, S.settings);
    else if (S.paperFailed) fill(box, [el('p', { class: 'paper-note', text: 'The preview did not load. Reopen the app when you are online.' })]);
  }

  function clearErrors() {
    $('formError').hidden = true;
    document.querySelectorAll('[aria-invalid]').forEach(function (n) { n.removeAttribute('aria-invalid'); });
  }
  function fail(message, field) {
    $('formError').textContent = message;
    $('formError').hidden = false;
    if (field) { field.setAttribute('aria-invalid', 'true'); field.focus(); } 
    $('formError').scrollIntoView({ block: 'nearest' });
    return false;
  }
  function showFields() { S.draft.mode = 'fields'; renderClientStep(); }
  function checkForm() {
    clearErrors();
    var d = S.draft, lines = $('lines').children, bad;
    if (!d.client.name.trim()) return fail(d.mode === 'fields' ? 'Add the client name.' : 'Choose who the invoice is for.', d.mode === 'fields' ? $('cName') : $('pickSearch'));
    if (d.mode === 'pick') { d.mode = 'card'; renderClientStep(); }
    if ((bad = Paper.unprintable(d.client.name + d.client.address))) { showFields(); return fail(englishOnly(bad), $('cAddress')); }
    for (var i = 0; i < d.items.length; i++) {
      var what = lines[i].querySelector('textarea');
      if (!d.items[i].description.trim()) return fail('Say what line ' + (i + 1) + ' is for.', what);
      if ((bad = Paper.unprintable(d.items[i].description))) return fail(englishOnly(bad), what);
      if (!(parseAmount(d.items[i].amount) > 0)) return fail('Line ' + (i + 1) + ' needs an amount, like 50,000.', lines[i].querySelector('input'));
    }
    if (!d.date) return fail('Pick the invoice date.', $('date'));
    if (Paper.ready() && !Paper.fits(draftInvoice(), S.settings)) return fail('This is too long for one page. Shorten the text, or split it into two invoices.');
    return true;
  }
  function englishOnly(bad) { return 'The invoice can only print English letters. Replace "' + bad + '".'; }

  function submit() {
    if ($('create').disabled || !checkForm()) return;
    var editing = S.editing, d = S.draft, put = putClient(d.client), c = put.client;
    var items = d.items.map(function (i) { return { description: i.description.trim(), amount: parseAmount(i.amount) }; });
    var payload = { requestId: d.requestId, date: d.date, client: copyClient(c), items: items };
    var shown = { date: d.date, clientId: c.id, clientName: c.name, address: c.address, gst: c.gst, items: items, amount: sum(items) };
    var number = editing || draftInvoice().number;
    /* The buttons on the next screen sit where this one was, so swallow the second half of a double tap. */
    quietUntil = Date.now() + 450;
    if (editing) {
      Object.assign(invoiceByNo(editing), shown);
      S.editing = '';
      S.draft = read(KEYS.draft) || blankDraft();
      addJob({ action: 'updateInvoice', args: [editing, payload], key: editing, tempId: put.tempId });
    } else {
      S.invoices.push(Object.assign({ number: number, status: 'Unpaid', paidOn: '', pdfUrl: '', unsaved: d.requestId }, shown));
      S.justMade = number;
      S.draft = blankDraft();
      addJob({ action: 'createInvoice', args: [payload], key: number, tempId: put.tempId, draft: d });
      forget(KEYS.draft);
    }
    go('invoice/' + encodeURIComponent(number), true);
  }
  var quietUntil = 0;
  document.addEventListener('click', function (e) { if (Date.now() < quietUntil) { e.stopPropagation(); e.preventDefault(); } }, true);

  function putInvoice(inv) {
    var at = S.invoices.findIndex(function (i) { return i.number === inv.number; });
    if (at < 0) S.invoices.push(inv); else S.invoices[at] = inv;
    remember();
  }

  /* ---------- Invoices ---------- */

  function renderInvoices() {
    document.querySelectorAll('#seg button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.filter === S.filter)); });
    var q = norm($('invSearch').value);
    var list = newestFirst(S.invoices).filter(function (i) {
      return (S.filter === 'All' || i.status === S.filter) && (!q || norm(i.number + ' ' + i.clientName + ' ' + workText(i) + ' ' + formatAmount_(i.amount)).indexOf(q) >= 0);
    });
    if (!list.length) {
      return fill($('invList'), [el('div', { class: 'card empty' }, el('p', { text: S.invoices.length ? 'No invoices match. Clear the search, or choose All.' : 'No invoices yet.' }),
        S.invoices.length ? null : el('a', { class: 'btn primary', href: '#new', text: 'Create your first invoice' }))]);
    }
    var months = {}, order = [];
    list.forEach(function (i) { var m = i.date.slice(0, 7); if (!months[m]) { months[m] = []; order.push(m); } months[m].push(i); });
    var out = [];
    order.forEach(function (m) {
      out.push(el('div', { class: 'month' }, el('h2', { text: m ? MONTHS[m.slice(5) - 1] + ' ' + m.slice(0, 4) : 'No date' }),
        el('span', { text: rupees(sum(months[m].filter(function (i) { return i.status !== 'Cancelled'; }))) + ' billed' })));
      out.push(el('div', { class: 'foils' }));
      fill(out[out.length - 1], months[m].map(foil));
    });
    fill($('invList'), out);
  }

  /* ---------- One invoice ---------- */

  function renderDetail() {
    var inv = invoiceByNo(S.open);
    if (!inv) return go('invoices', true);
    var off = inv.status === 'Cancelled', paid = inv.status === 'Paid';
    $('done').hidden = S.justMade !== inv.number;
    $('dTicket').dataset.status = inv.status;
    $('dNo').textContent = inv.number;
    showSum($('dAmount'), inv.amount);
    $('dClient').textContent = inv.clientName;
    $('dStatus').textContent = inv.status;
    $('dWhen').textContent = paid && inv.paidOn ? 'on ' + shortDate(inv.paidOn) : 'Dated ' + shortDate(inv.date);
    $('togglePaid').lastElementChild.textContent = paid ? 'Mark unpaid' : 'Mark paid';
    $('togglePaid').hidden = off;
    $('edit').hidden = off;
    /* Until Google confirms the number, the invoice must not go out. */
    ['share', 'download', 'togglePaid', 'edit', 'cancel'].forEach(function (id) { $(id).disabled = !!inv.unsaved; });
    $('cancel').lastElementChild.textContent = off ? 'Restore this invoice' : 'Cancel this invoice';
    $('share').hidden = !canShare();
    $('download').classList.toggle('primary', !canShare());
    $('togglePaid').classList.toggle('wide', !canShare());
    var client = clientById(inv.clientId), phone = client ? client.phone.replace(/\D/g, '').replace(/^0+/, '') : '';
    if (phone.length === 10) phone = '91' + phone;
    $('chat').hidden = phone.length < 11 || off || !!inv.unsaved;
    if (!$('chat').hidden) $('chat').href = 'https://wa.me/' + phone + '?text=' + encodeURIComponent('Invoice ' + inv.number + ' for Rs. ' + formatAmount_(inv.amount) + ' is attached.');
    renderDrive(inv);
    paint($('detailPaper'), inv);
  }
  function renderDrive(inv) {
    var button = function (label, click) { return el('button', { type: 'button', class: 'link', text: label, click: click }); };
    var savePdf = function () { queuePdf(inv.number); };
    var sheet = waiting(inv.number), pdf = waiting(inv.number, true);
    fill($('driveLine'), pdf && S.stuck ? [el('span', { text: S.stuck + ' This is kept on your device and saves by itself later.' }), button('Try now', function () { pump(true); })] :
      inv.unsaved ? [el('span', { text: 'Saving. You can share it in a few seconds.' })] :
      sheet ? [el('span', { text: 'Saving to your Google Sheet…' })] :
      pdf && S.paperFailed ? [el('span', { text: 'The PDF maker did not load. Reopen the app when you are online.' })] :
      pdf ? [el('span', { text: 'Saving the PDF to Google Drive…' })] :
      S.pdfError[inv.number] ? [el('span', { text: 'The PDF is not in Google Drive yet. ' + S.pdfError[inv.number] }), button('Save it again', savePdf)] :
      inv.pdfUrl ? [el('span', { text: 'PDF saved.' }), el('a', { class: 'link', href: pickAccount(inv.pdfUrl), target: '_blank', rel: 'noopener', text: 'Open in Google Drive' })] :
      [el('span', { text: 'No PDF in Google Drive.' }), button('Save it now', savePdf)]);
  }

  function pdfFile(inv) { return new File([Paper.pdf(inv, S.settings).output('blob')], Paper.fileName(inv), { type: 'application/pdf' }); }
  function canShare() {
    try { return !!(navigator.canShare && navigator.canShare({ files: [new File(['x'], 'x.pdf', { type: 'application/pdf' })] })); } catch (e) { return false; }
  }
  function download(inv) {
    if (!Paper.ready()) return toast('The PDF maker did not load. Reopen the app.');
    var file = pdfFile(inv), url = URL.createObjectURL(file), a = el('a', { href: url, download: file.name });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
  }
  function share(inv) {
    if (!Paper.ready()) return toast('The PDF maker did not load. Reopen the app.');
    navigator.share({ files: [pdfFile(inv)] }).catch(function (e) {
      if (e.name === 'AbortError') return;
      download(inv);
      toast('Sharing did not work here, so the PDF was downloaded');
    });
  }
  function changeStatus(status) {
    var inv = invoiceByNo(S.open), redo = status === 'Cancelled' || inv.status === 'Cancelled';
    inv.status = status;
    inv.paidOn = status === 'Paid' ? todayIso() : '';
    addJob({ action: 'setInvoiceStatus', args: [inv.number, status], key: inv.number, pdf: redo });
    renderDetail();
  }

  /* ---------- Clients ---------- */

  function renderClients() {
    var q = norm($('cliSearch').value);
    var list = S.clients.filter(function (c) { return !q || norm(c.name + ' ' + c.address + ' ' + c.gst).indexOf(q) >= 0; })
      .sort(function (a, b) { return a.regular === b.regular ? a.name.localeCompare(b.name) : (a.regular ? -1 : 1); });
    fill($('cliList'), list.length ? list.map(function (c) {
      var mine = invoicesOf(c), last = newestFirst(mine)[0];
      return el('article', { class: 'card client' }, avatar(c.name),
        el('div', {}, el('h2', { text: c.name }),
          el('p', { class: 'addr', text: [c.address, c.gst ? 'GST No : ' + c.gst : '', c.phone].filter(Boolean).join('\n') || 'No address saved' }),
          el('p', { class: 'stats', text: (c.regular ? 'Regular' : 'One-time') + '. ' + (last ? plural(mine.length, 'invoice') + ', ' + rupees(sum(mine)) + ', last on ' + showDate(last.date) : 'Not billed yet') })),
        el('div', { class: 'c-links' },
          el('button', { type: 'button', class: 'link', text: 'New invoice', 'aria-label': 'New invoice for ' + c.name, click: function () { billClient(c); } }),
          el('button', { type: 'button', class: 'link', text: 'Edit details', 'aria-label': 'Edit details of ' + c.name, click: function () { editClient(c); } })));
    }) : [el('p', { class: 'card empty', text: q ? 'No client matches that search.' : 'No clients yet. Add one here, or type a new name on an invoice.' })]);
  }
  var editingClient = null;
  function editClient(c) {
    editingClient = c;
    $('clientTitle').textContent = c ? 'Edit client' : 'Add client';
    $('eName').value = c ? c.name : '';
    $('eAddress').value = c ? c.address : '';
    $('eGst').value = c ? c.gst : '';
    $('ePhone').value = c ? c.phone : '';
    $('eRegular').checked = c ? c.regular : true;
    $('clientError').hidden = true;
    $('clientDialog').showModal();
  }
  $('clientForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var name = $('eName').value.trim(), twin = clientByName(name), bad = Paper.unprintable(name + $('eAddress').value);
    var stop = function (m) { $('clientError').textContent = m; $('clientError').hidden = false; };
    if (!name) return stop('Add the client name.');
    if (twin && (!editingClient || twin.id !== editingClient.id)) return stop(twin.name + ' is already in your client list.');
    if (bad) return stop(englishOnly(bad));
    var put = putClient({ id: editingClient ? editingClient.id : '', name: name, address: $('eAddress').value, gst: $('eGst').value, phone: $('ePhone').value, regular: $('eRegular').checked });
    $('clientDialog').close();
    addJob({ action: 'saveClient', args: [copyClient(put.client)], key: 'client', tempId: put.tempId });
    renderClients();
  });

  /* ---------- More ---------- */

  var installEvent = null;
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); installEvent = e; if (S.route === 'more') renderMore(); });
  function renderMore() {
    $('sheetLink').href = pickAccount(S.sheetUrl);
    $('folderLink').href = pickAccount(S.folderUrl);
    var s = S.settings;
    fill($('facts'), [].concat.apply([], [['Business', s.businessName], ['Address', s.addressLine1 + ' ' + s.addressLine2], ['Account name', s.accountName], ['Bank', s.bankName],
      ['Account number', s.accountNumber], ['IFSC', s.ifsc], ['Branch', s.branch], ['GPay', s.gpay], ['Number style', s.numberStyle]].map(function (f) { return [el('dt', { text: f[0] }), el('dd', { text: f[1] })]; })));
    var installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
    $('install').hidden = !!installed;
    $('installBtn').hidden = !installEvent;
    $('installText').textContent = installEvent ? 'It opens like any other app, with its own icon.' :
      wide.matches ? 'In Chrome, click Install in the address bar. It then opens in its own window, with its own icon.' :
      'On iPhone, open this page in Safari, tap Share, then Add to Home Screen. On Android, tap the browser menu, then Add to Home screen.';
  }

  /* ---------- Wiring ---------- */

  document.querySelectorAll('i[data-icon]').forEach(drawIcon);
  window.addEventListener('hashchange', function () { if (S.token) render(); });
  $('back').addEventListener('click', function () { if (history.length > 1) history.back(); else go('home', true); });

  $('pickSearch').addEventListener('input', renderPick);
  $('pickSearch').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); var first = $('pickList').firstElementChild; if (first && this.value.trim()) first.click(); } });
  Object.keys(FIELDS).forEach(function (id) { $(id).addEventListener('input', function () { S.draft.client[FIELDS[id]] = this.value; refresh(); }); });
  $('cRegular').addEventListener('change', function () { S.draft.client.regular = this.checked; keepDraft(); });
  $('pickSaved').addEventListener('click', function () { S.draft.client = blankClient(); S.draft.mode = 'pick'; $('pickSearch').value = ''; renderClientStep(); refresh(); });
  $('date').addEventListener('change', function () { S.draft.date = this.value; S.draft.dated = !!this.value && this.value !== todayIso(); refresh(); });
  $('addLine').addEventListener('click', function () { S.draft.items.push({ description: '', amount: '' }); renderLines(true); refresh(); });
  $('create').addEventListener('click', submit);
  $('clearForm').addEventListener('click', function () {
    var undo = S.cleared;
    S.cleared = undo ? null : S.draft;
    S.draft = undo || blankDraft();
    fillForm();
  });
  $('editStop').addEventListener('click', function () { history.back(); });
  $('previewBtn').addEventListener('click', function () { paint($('previewPaper'), draftInvoice()); $('previewDialog').showModal(); });
  $('previewClose').addEventListener('click', function () { $('previewDialog').close(); });

  $('dueLink').addEventListener('click', function () { S.filter = 'Unpaid'; });
  $('seeAll').addEventListener('click', function () { S.filter = 'All'; });
  document.querySelectorAll('#seg button').forEach(function (b) { b.addEventListener('click', function () { S.filter = b.dataset.filter; renderInvoices(); }); });
  $('invSearch').addEventListener('input', renderInvoices);
  $('cliSearch').addEventListener('input', renderClients);
  $('addClient').addEventListener('click', function () { editClient(null); });
  $('clientClose').addEventListener('click', function () { $('clientDialog').close(); });

  $('share').addEventListener('click', function () { share(invoiceByNo(S.open)); });
  $('download').addEventListener('click', function () { download(invoiceByNo(S.open)); });
  var toggledAt = 0;
  $('togglePaid').addEventListener('click', function () {
    if (Date.now() - toggledAt < 450) return; /* the second half of a double tap */
    toggledAt = Date.now();
    changeStatus(invoiceByNo(S.open).status === 'Paid' ? 'Unpaid' : 'Paid');
  });
  $('again').addEventListener('click', function () {
    var inv = invoiceByNo(S.open), saved = clientById(inv.clientId);
    S.editing = '';
    S.cleared = null;
    S.draft = blankDraft();
    S.draft.client = saved ? copyClient(saved) : snapshot(inv);
    S.draft.mode = 'card';
    S.draft.items = rolled(inv, S.draft.date);
    go('new');
  });
  $('edit').addEventListener('click', function () {
    var inv = invoiceByNo(S.open);
    S.editing = inv.number;
    S.draft = { requestId: '', date: inv.date, mode: 'card', client: snapshot(inv), items: inv.items.map(function (i) { return { description: i.description, amount: formatAmount_(i.amount) }; }) };
    go('new');
  });
  $('cancel').addEventListener('click', function () {
    if (invoiceByNo(S.open).status === 'Cancelled') return changeStatus('Unpaid');
    $('cancelTitle').textContent = 'Cancel ' + S.open + '?';
    $('cancelDialog').showModal();
  });
  $('cancelKeep').addEventListener('click', function () { $('cancelDialog').close(); });
  $('cancelYes').addEventListener('click', function () { $('cancelDialog').close(); changeStatus('Cancelled'); });
  $('installBtn').addEventListener('click', function () { if (installEvent) { installEvent.prompt(); installEvent = null; renderMore(); } });
  $('signOut').addEventListener('click', function () {
    if (S.outbox.length && !confirm('Some changes are not in your Google Sheet yet and will be lost. Sign out anyway?')) return;
    signOut(false);
  });
  /* Coming back to the app picks up invoices made on the other device. */
  document.addEventListener('visibilitychange', function () {
    if (document.hidden || !S.token) return;
    if (S.loaded && newDay()) redraw();
    if (S.stuck) pump(true);
    if (Date.now() - S.syncedAt > 10000) sync();
  });
  window.addEventListener('online', function () { if (S.stuck) pump(true); });

  function start() {
    $('login').hidden = true;
    $('app').hidden = false;
    var saved = read(KEYS.data);
    if (saved && saved.settings) takeData(saved);
    S.draft = read(KEYS.draft) || blankDraft();
    S.outbox = loadJobs();
    render();
    pump();
    sync();
    if (!Paper.ready()) setTimeout(loadPaper, 0);
  }

  /* The PDF maker is large, so it loads after the first screen is up. */
  function loadPaper() {
    ['vendor/qrcode.js', 'vendor/jspdf.umd.min.js'].forEach(function (src) {
      var s = el('script', { src: src });
      s.onload = function () { if (Paper.ready() && S.loaded) { redraw(); pump(); } };
      s.onerror = function () { S.paperFailed = true; if (S.loaded) redraw(); pump(); };
      document.head.append(s);
    });
  }

  Paper.loadScreenFont();
  S.token = read(KEYS.token) || '';
  if (S.token) start(); else showLogin();

  /* The app opens from its own copy. A new version downloads quietly and takes over at the next change of screen. */
  if ('serviceWorker' in navigator) {
    var known = !!navigator.serviceWorker.controller, updated = false;
    navigator.serviceWorker.addEventListener('controllerchange', function () { updated = known; known = true; });
    window.addEventListener('hashchange', function () {
      if (updated && S.route !== 'new' && !S.outbox.length && !document.querySelector('dialog[open]')) location.reload();
    });
    navigator.serviceWorker.register('sw.js').catch(function () {});
  }
})();
