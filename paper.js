/* Draws the invoice. One layout, two outputs: an SVG for the screen and a PDF for the client.
   Units are the original design's: an A4 page of 794 x 1123. */
var Paper = (function () {
  var W = 794, H = 1123;
  var HEADING_FONT = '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';
  var CHAR_FIX = { '\u2018': "'", '\u2019': "'", '\u201C': '"', '\u201D': '"', '\u2013': '-', '\u2014': '-', '\u2022': '-', '\u2026': '...', '\u00A0': ' ', '\u20B9': 'Rs.' };

  function clean(s) {
    return String(s == null ? '' : s).replace(/[\u2018\u2019\u201C\u201D\u2013\u2014\u2022\u2026\u00A0\u20B9]/g, function (c) { return CHAR_FIX[c]; });
  }
  /* Letters the invoice font has no shape for (Tamil, emoji and so on). */
  function unprintable(s) {
    var m = clean(s).match(/[^\n\r\t\x20-\x7E\u00A1-\u00FF]+/);
    return m ? m[0] : '';
  }

  var ruler = null;
  function newDoc() {
    var doc = new window.jspdf.jsPDF({ unit: 'pt', format: 'a4', compress: true });
    doc.addFileToVFS('heading.ttf', HEADING_FONT);
    doc.addFont('heading.ttf', 'Heading', 'normal');
    return doc;
  }
  function ready() { return !!(window.jspdf && window.qrcode); }
  function setFont(doc, style, size) {
    if (style === 'heading') doc.setFont('Heading', 'normal'); else doc.setFont('helvetica', style);
    doc.setFontSize(size);
  }
  function width(text, style, size, spacing) {
    if (!ruler) ruler = newDoc();
    setFont(ruler, style, size);
    return ruler.getStringUnitWidth(text) * size + (spacing || 0) * Math.max(0, text.length - 1);
  }

  function wrap(text, style, size, max) {
    var out = [];
    clean(text).split(/\r?\n/).forEach(function (para) {
      var line = '';
      para.trim().split(/\s+/).forEach(function (word) {
        while (width(word, style, size) > max) {
          var cut = word.length - 1;
          while (cut > 1 && width(word.slice(0, cut), style, size) > max) cut--;
          if (line) { out.push(line); line = ''; }
          out.push(word.slice(0, cut));
          word = word.slice(cut);
        }
        var next = line ? line + ' ' + word : word;
        if (line && width(next, style, size) > max) { out.push(line); line = word; } else line = next;
      });
      if (line) out.push(line);
    });
    return out;
  }

  /* Shrinks a block step by step until its lines fit the box. */
  function fit(maxHeight, build) {
    var scale = 1, block = build(1);
    while (block.height > maxHeight && scale > 0.45) { scale -= 0.05; block = build(scale); }
    return block;
  }

  function draw(s, inv, set) {
    var L = 24.5, R = 763.5, T = 33, B = 1095.5, COL = 521.5, PAD = 34.5;

    s.rect(L, T, R - L, B - T, 3.6);
    [147.5, 362.5, 407, 773.5, 815].forEach(function (y) { s.line(L, y, R, y, 2); });
    s.line(COL, 362.5, COL, 773.5, 2);

    /* Business name and address */
    var name = clean(set.businessName), nameSize = 41, gap = 2.9;
    var room = R - L - 40;
    while (width(name, 'heading', nameSize, gap) > room && nameSize > 14) { nameSize -= 1; gap *= 0.97; }
    s.text(name, 397 - width(name, 'heading', nameSize, gap) / 2, 75.6, 'heading', nameSize, gap);
    centredWithOrdinals(s, clean(set.addressLine1), 397, 103, 18.8, room);
    centredWithOrdinals(s, clean(set.addressLine2), 397, 129.5, 18.8, room);

    /* Client */
    var client = fit(190, function (k) {
      var size = 20.4 * k, step = 28.2 * k, max = 446, lines = [];
      wrap(clean(inv.clientName).toUpperCase(), 'bold', size, max).forEach(function (t) { lines.push([t, 'bold']); });
      wrap(inv.address, 'normal', size, max).forEach(function (t) { lines.push([t, 'normal']); });
      if (inv.gst) lines.push(['GST No : ' + clean(inv.gst), 'normal']);
      return { lines: lines, size: size, step: step, height: lines.length * step };
    });
    var top = client.height > 150 ? 176 : 194.5;
    client.lines.forEach(function (l, i) { s.text(l[0], PAD, top + i * client.step, l[1], client.size); });

    /* Number and date */
    pair(s, 'Inv No : ', clean(inv.number), 513.5, 212);
    pair(s, 'Date : ', inv.date.split('-').reverse().join('/'), 513.5, 250);

    /* Lines */
    s.text('Description', 75.5, 392, 'bold', 24);
    var mid = (COL + R) / 2;
    s.text('Amount', mid - width('Amount', 'bold', 24) / 2, 392, 'bold', 24);
    var total = inv.items.reduce(function (sum, it) { return sum + Math.round((Number(it.amount) || 0) * 100); }, 0) / 100;
    var table = fit(270, function (k) {
      var size = 22.7 * k, step = 28.5 * k, y = 0, rows = [];
      inv.items.forEach(function (it) {
        var lines = wrap(it.description, 'normal', size, 440);
        if (!lines.length) lines = [''];
        rows.push({ y: y, lines: lines, amount: Number(it.amount) ? formatAmount_(it.amount) : '' });
        y += lines.length * step + 9 * k;
      });
      return { rows: rows, size: size, step: step, height: y };
    });
    s.overflow = client.height > 190 || table.height > 270;
    var widest = Math.max.apply(null, table.rows.map(function (r) { return width(r.amount, 'normal', table.size); }));
    var many = table.rows.length > 1;
    if (many) widest = Math.max(widest, width(formatAmount_(total), 'bold', 24));
    table.rows.forEach(function (r) {
      r.lines.forEach(function (t, i) { s.text(t, 53, 451.5 + r.y + i * table.step, 'normal', table.size); });
      s.text(r.amount, mid + widest / 2 - width(r.amount, 'normal', table.size), 451.5 + r.y, 'normal', table.size);
    });

    /* Total */
    s.text('Total Amount', 462 - width('Total Amount', 'bold', 24), 751.5, 'bold', 24);
    var sum = total ? formatAmount_(total) : '';
    s.text(sum, (many ? mid + widest / 2 : mid + width(sum, 'bold', 24) / 2) - width(sum, 'bold', 24), 751.5, 'bold', 24);
    var words = 'Invoice Amount in Words :  ' + amountInWords_(total), wordSize = 17.5;
    while (width(words, 'bold', wordSize) > R - PAD - 12) wordSize -= 0.5;
    s.text(words, PAD, 800, 'bold', wordSize);

    /* Bank details */
    s.text('Bank Details for Online Payment:', PAD, 860.5, 'bold', 22.5);
    [['Name', set.accountName, 'bold'], ['Bank Name', set.bankName], ['Account Number', set.accountNumber],
      ['IFSC CODE', set.ifsc], ['Branch Name', set.branch], ['Gpay Number', set.gpay]].forEach(function (r, i) {
      var y = 920.5 + i * 28.1;
      s.text(r[0], PAD, y, 'bold', 20.3);
      s.text(':', 205, y, 'normal', 20.3);
      s.text(clean(r[1]), 214.5, y, r[2] || 'normal', 20.3);
    });
    if (set.upiQr) qr(s, set.upiQr, 520.5, 854.5, 195);

    if (inv.status === 'Cancelled') s.stamp('CANCELLED');
  }

  function pair(s, label, value, x, y) {
    var size = 20.4, start = x + width(label, 'bold', size) + 1, room = 756 - start;
    var fitted = size;
    while (width(value, 'normal', fitted) > room && fitted > 9) fitted -= 0.5;
    s.text(label.trim(), x, y, 'bold', size);
    s.text(value, start, y, 'normal', fitted);
  }

  /* "2nd FLOOR" prints with a raised "nd", as on the original. */
  function centredWithOrdinals(s, text, cx, y, size, room) {
    var runs = [];
    text.split(/(\d(?:st|nd|rd|th)\b)/i).forEach(function (part) {
      if (/^\d(st|nd|rd|th)$/i.test(part)) { runs.push([part[0], false]); runs.push([part.slice(1), true]); }
      else if (part) runs.push([part, false]);
    });
    var measure = function (sz) { return runs.reduce(function (w, r) { return w + width(r[0], 'normal', r[1] ? sz * 0.6 : sz); }, 0); };
    while (measure(size) > room && size > 8) size -= 0.5;
    var x = cx - measure(size) / 2;
    runs.forEach(function (r) {
      var sz = r[1] ? size * 0.6 : size;
      s.text(r[0], x, r[1] ? y - size * 0.35 : y, 'normal', sz);
      x += width(r[0], 'normal', sz);
    });
  }

  var lastQr = {};
  function qr(s, text, x, y, size) {
    var code = lastQr.text === text ? lastQr.code : window.qrcode(0, 'M');
    if (lastQr.text !== text) {
      code.addData(text);
      code.make();
      lastQr = { text: text, code: code };
    }
    var n = code.getModuleCount(), m = size / n;
    for (var r = 0; r < n; r++) {
      for (var c = 0; c < n; c++) {
        if (!code.isDark(r, c)) continue;
        var run = 1;
        while (c + run < n && code.isDark(r, c + run)) run++;
        s.fill(x + c * m, y + r * m, run * m + 0.15, m + 0.15);
        c += run;
      }
    }
  }

  function svgSurface() {
    var out = [];
    var esc = function (t) { return t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
    var f = function (n) { return Math.round(n * 100) / 100; };
    return {
      rect: function (x, y, w, h, t) { out.push('<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="none" stroke="#000" stroke-width="' + t + '"/>'); },
      line: function (x1, y1, x2, y2, t) { out.push('<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="#000" stroke-width="' + t + '"/>'); },
      fill: function (x, y, w, h) { out.push('<rect x="' + f(x) + '" y="' + f(y) + '" width="' + f(w) + '" height="' + f(h) + '"/>'); },
      text: function (t, x, y, style, size, spacing) {
        if (!t) return;
        var fam = style === 'heading' ? 'font-family="League Spartan"' : 'font-family="Helvetica, Arial, Liberation Sans, sans-serif"' + (style === 'bold' ? ' font-weight="700"' : '');
        var fixed = t.length > 1 ? ' textLength="' + f(width(t, style, size, spacing)) + '"' : '';
        out.push('<text xml:space="preserve" x="' + f(x) + '" y="' + f(y) + '" font-size="' + f(size) + '" ' + fam + fixed + '>' + esc(t) + '</text>');
      },
      stamp: function (t) {
        out.push('<g transform="translate(262 640) rotate(-18)" opacity="0.75"><rect x="-190" y="-48" width="380" height="84" fill="none" stroke="#c4202f" stroke-width="6"/><text x="0" y="16" text-anchor="middle" font-family="League Spartan" font-size="56" fill="#c4202f">' + t + '</text></g>');
      },
      done: function (label) { return '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(label) + '" xmlns="http://www.w3.org/2000/svg">' + out.join('') + '</svg>'; }
    };
  }

  function pdfSurface(doc) {
    var k = 595.28 / W;
    return {
      rect: function (x, y, w, h, t) { doc.setLineWidth(t * k); doc.rect(x * k, y * k, w * k, h * k, 'S'); },
      line: function (x1, y1, x2, y2, t) { doc.setLineWidth(t * k); doc.line(x1 * k, y1 * k, x2 * k, y2 * k); },
      fill: function (x, y, w, h) { doc.setFillColor(0); doc.rect(x * k, y * k, w * k, h * k, 'F'); },
      text: function (t, x, y, style, size, spacing) {
        if (!t) return;
        setFont(doc, style, size * k);
        doc.text(t, x * k, y * k, { charSpace: (spacing || 0) * k });
      },
      stamp: function (t) {
        doc.setTextColor(196, 32, 47);
        doc.setFont('Heading', 'normal');
        doc.setFontSize(64 * k);
        doc.text(t, 110 * k, 700 * k, { angle: 18 });
        doc.setTextColor(0);
      }
    };
  }

  return {
    loadScreenFont: function () {
      var face = new FontFace('League Spartan', 'url(data:font/ttf;base64,' + HEADING_FONT + ')', { weight: '400 800' });
      document.fonts.add(face);
      return face.load();
    },
    ready: ready,
    clean: clean,
    unprintable: unprintable,
    svg: function (inv, set) {
      var s = svgSurface();
      draw(s, inv, set);
      return s.done('Invoice ' + inv.number + ' for ' + (inv.clientName || 'a client'));
    },
    /* False when the address or the lines are too long for one page even at the smallest size. */
    fits: function (inv, set) {
      var s = svgSurface();
      draw(s, inv, set);
      return !s.overflow;
    },
    pdf: function (inv, set) {
      var doc = newDoc();
      doc.setProperties({ title: 'Invoice ' + inv.number, author: set.businessName, subject: inv.clientName });
      draw(pdfSurface(doc), inv, set);
      return doc;
    },
    fileName: function (inv) {
      return (inv.number + ' - ' + inv.clientName).replace(/[\\\/:*?"<>|]/g, '-').slice(0, 120) + '.pdf';
    }
  };
})();
