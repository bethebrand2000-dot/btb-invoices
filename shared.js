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
 * Date style:   BTB 21/12/26, then BTB-2-21/12/26, BTB-3-21/12/26 for the same day.
 * Serial style: BTB-2026-1, BTB-2026-2 ... restarting each calendar year.
 */
function nextInvoiceNumber_(dateIso, usedNumbers, settings) {
  var prefix = settings.prefix || 'INV';
  var parts = dateIso.split('-');
  var key = function (s) { return String(s).replace(/\s+/g, ' ').trim().toUpperCase(); };
  var used = {};
  usedNumbers.forEach(function (n) { used[key(n)] = true; });
  var n;
  if (/^serial$/i.test(settings.numberStyle || '')) {
    var head = prefix + '-' + parts[0] + '-';
    n = Math.max(1, parseInt(settings.serialStart, 10) || 1);
    Object.keys(used).forEach(function (u) {
      if (u.indexOf(head.toUpperCase()) !== 0) return;
      var tail = u.slice(head.length);
      if (/^\d+$/.test(tail)) n = Math.max(n, Number(tail) + 1);
    });
    return head + n;
  }
  var day = parts[2] + '/' + parts[1] + '/' + parts[0].slice(2);
  var number = prefix + ' ' + day;
  for (n = 2; used[key(number)]; n++) number = prefix + '-' + n + '-' + day;
  return number;
}
