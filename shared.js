/**
 * Pure functions used by the server AND by the page (Index.html prints their
 * source into the browser), so the preview and the saved invoice always agree.
 * Keep each one self-contained: no calls to other functions in this project.
 */

/** 100000 -> "1,00,000", 1250.5 -> "1,250.50" */
function formatAmount_(amount) {
  var paise = Math.round(Number(amount) * 100);
  var rupees = String(Math.floor(paise / 100));
  var rest = paise % 100;
  var last3 = rupees.slice(-3);
  var head = rupees.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return (head ? head + ',' : '') + last3 + (rest ? '.' + ('0' + rest).slice(-2) : '');
}

/** 50000 -> "Fifty Thousand Rupees Only" (lakh / crore system) */
function amountInWords_(amount) {
  var ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
    'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  var tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  function words(n) {
    if (n < 20) return ones[n];
    if (n < 100) return (tens[Math.floor(n / 10)] + ' ' + ones[n % 10]).trim();
    var steps = [[10000000, 'Crore'], [100000, 'Lakh'], [1000, 'Thousand'], [100, 'Hundred']];
    for (var i = 0; i < steps.length; i++) {
      if (n >= steps[i][0]) {
        return (words(Math.floor(n / steps[i][0])) + ' ' + steps[i][1] + ' ' + words(n % steps[i][0])).trim();
      }
    }
  }
  var paise = Math.round(Number(amount) * 100);
  var rupees = Math.floor(paise / 100);
  var rest = paise % 100;
  if (!paise) return '';
  var out = rupees ? words(rupees) + (rupees === 1 ? ' Rupee' : ' Rupees') : '';
  if (rest) out += (out ? ' and ' : '') + words(rest) + ' Paise';
  return out + ' Only';
}

/**
 * The next free invoice number.
 * Serial style: BTB/26-27/001, 002, 003 ... one count for all clients. 26-27 is the financial year of the
 *               invoice date, and the count restarts at 001 each 1 April.
 * Date style:   BTB 21/12/26, then BTB-2-21/12/26, BTB-3-21/12/26 for the same day.
 */
function nextInvoiceNumber_(dateIso, usedNumbers, settings) {
  var key = function (s) { return String(s).replace(/\s+/g, ' ').trim().toUpperCase(); };
  var prefix = settings.prefix || 'INV';
  var parts = dateIso.split('-');
  var used = {};
  usedNumbers.forEach(function (n) { used[key(n)] = true; });
  var n;
  if (!/^date$/i.test(settings.numberStyle || '')) {
    var two = function (y) { return ('0' + (y % 100)).slice(-2); };
    var from = Number(parts[0]) - (Number(parts[1]) < 4 ? 1 : 0);
    var year = two(from) + '-' + two(from + 1);
    var last = 0, otherYears = false;
    Object.keys(used).forEach(function (u) {
      if (u.indexOf(key(prefix) + '/') !== 0) return;
      var m = /^(\d\d-\d\d)\/(\d+)$/.exec(u.slice(key(prefix).length + 1));
      if (m && m[1] === year) last = Math.max(last, Number(m[2]));
      else if (m) otherYears = true;
    });
    // "Serial starts at" carries on from older invoices, so it counts only in the first year.
    n = Math.max(last + 1, otherYears ? 1 : parseInt(settings.serialStart, 10) || 1);
    return prefix + '/' + year + '/' + (n < 1000 ? ('00' + n).slice(-3) : n);
  }
  var day = parts[2] + '/' + parts[1] + '/' + parts[0].slice(2);
  var number = prefix + ' ' + day;
  for (n = 2; used[key(number)]; n++) number = prefix + '-' + n + '-' + day;
  return number;
}
