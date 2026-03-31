/* ============================================================
   NC Integration — Numerical Integration Calculator
   Trapezoidal, Simpson's 1/3, Simpson's 3/8 Rules
   ============================================================ */

(function () {
  'use strict';

  // ===== HELPERS =====
  var SUB = '\u2080\u2081\u2082\u2083\u2084\u2085\u2086\u2087\u2088\u2089';
  function sub(n) {
    return String(n).split('').map(function (c) { return SUB[c] || c; }).join('');
  }

  function fmt(v, dp) {
    if (dp === undefined) dp = 8;
    if (Number.isInteger(v)) return '' + v;
    var s = v.toFixed(dp);
    // Remove trailing zeros but keep at least 1 decimal
    s = s.replace(/(\.\d*?)0+$/, '$1');
    if (s.endsWith('.')) s += '0';
    return s;
  }

  function escapeHTML(str) {
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  // Safe math.js evaluate
  function safeEval(expr, x) {
    try {
      return math.evaluate(expr, { x: x });
    } catch (e) {
      return NaN;
    }
  }

  // ===== METHOD NAMES =====
  var METHOD_NAMES = {
    trapezoidal: 'Trapezoidal Rule',
    simpson13: "Simpson's 1/3 Rule",
    simpson38: "Simpson's 3/8 Rule"
  };

  // ===== INTEGRATION ALGORITHMS =====

  function trapezoidalRule(xVals, yVals, n) {
    var h = (xVals[n] - xVals[0]) / n;
    var steps = [];
    var sum = yVals[0] + yVals[n];

    steps.push({ type: 'info', html: '<p>The <strong>Trapezoidal Rule</strong> approximates the integral by connecting consecutive points with straight lines (trapezoids).</p>' });
    steps.push({ type: 'info', html: '<div class="formula-block">∫<sub>a</sub><sup>b</sup> f(x) dx ≈ (h/2) × [f(x₀) + 2·f(x₁) + 2·f(x₂) + ... + 2·f(x<sub>n-1</sub>) + f(x<sub>n</sub>)]</div>' });

    steps.push({ type: 'heading', text: 'Setup' });
    steps.push({ type: 'step', substeps: [
      'a = ' + fmt(xVals[0]) + ', b = ' + fmt(xVals[n]),
      'n = ' + n + ' subintervals',
      'h = (b − a) / n = (' + fmt(xVals[n]) + ' − ' + fmt(xVals[0]) + ') / ' + n + ' = <strong>' + fmt(h) + '</strong>'
    ]});

    steps.push({ type: 'heading', text: 'Function Values' });
    var tableLines = [];
    for (var i = 0; i <= n; i++) {
      var weight = (i === 0 || i === n) ? 1 : 2;
      tableLines.push('f(x' + sub(i) + ') = f(' + fmt(xVals[i]) + ') = ' + fmt(yVals[i]) + (weight === 2 ? '  (×2)' : ''));
    }
    steps.push({ type: 'step', substeps: tableLines });

    steps.push({ type: 'heading', text: 'Summation' });
    var innerSum = 0;
    var sumParts = ['f(x' + sub(0) + ')'];
    for (var i2 = 1; i2 < n; i2++) {
      innerSum += yVals[i2];
      sumParts.push('2·f(x' + sub(i2) + ')');
    }
    sumParts.push('f(x' + sub(n) + ')');

    var totalSum = sum + 2 * innerSum;
    steps.push({ type: 'step', substeps: [
      'Sum = ' + sumParts.join(' + '),
      'Sum = ' + fmt(yVals[0]) + ' + 2×(' + fmt(innerSum) + ') + ' + fmt(yVals[n]),
      'Sum = <strong>' + fmt(totalSum) + '</strong>'
    ]});

    var result = (h / 2) * totalSum;
    steps.push({ type: 'heading', text: 'Final Result' });
    steps.push({ type: 'step', substeps: [
      'I = (h/2) × Sum = (' + fmt(h) + '/2) × ' + fmt(totalSum),
      'I = ' + fmt(h / 2) + ' × ' + fmt(totalSum),
      '<strong>I ≈ ' + fmt(result) + '</strong>'
    ]});

    return { value: result, steps: steps, method: 'trapezoidal', h: h };
  }

  function simpson13Rule(xVals, yVals, n) {
    if (n % 2 !== 0) throw new Error("Simpson's 1/3 Rule requires an even number of subintervals (n=" + n + " is odd).");
    var h = (xVals[n] - xVals[0]) / n;
    var steps = [];

    steps.push({ type: 'info', html: '<p><strong>Simpson\'s 1/3 Rule</strong> approximates the integral using parabolic arcs through groups of three consecutive points.</p>' });
    steps.push({ type: 'info', html: '<div class="formula-block">∫<sub>a</sub><sup>b</sup> f(x) dx ≈ (h/3) × [f(x₀) + 4·f(x₁) + 2·f(x₂) + 4·f(x₃) + ... + 4·f(x<sub>n-1</sub>) + f(x<sub>n</sub>)]</div>' });

    steps.push({ type: 'heading', text: 'Setup' });
    steps.push({ type: 'step', substeps: [
      'a = ' + fmt(xVals[0]) + ', b = ' + fmt(xVals[n]),
      'n = ' + n + ' subintervals (even ✓)',
      'h = (b − a) / n = (' + fmt(xVals[n]) + ' − ' + fmt(xVals[0]) + ') / ' + n + ' = <strong>' + fmt(h) + '</strong>'
    ]});

    steps.push({ type: 'heading', text: 'Function Values & Weights' });
    var tableLines = [];
    var weights = [];
    for (var i = 0; i <= n; i++) {
      var w;
      if (i === 0 || i === n) w = 1;
      else if (i % 2 === 1) w = 4;
      else w = 2;
      weights.push(w);
      tableLines.push('f(x' + sub(i) + ') = f(' + fmt(xVals[i]) + ') = ' + fmt(yVals[i]) + '  (×' + w + ')');
    }
    steps.push({ type: 'step', substeps: tableLines });

    steps.push({ type: 'heading', text: 'Summation' });
    var totalSum = 0;
    var sumTerms = [];
    for (var i2 = 0; i2 <= n; i2++) {
      totalSum += weights[i2] * yVals[i2];
      sumTerms.push(weights[i2] + '·' + fmt(yVals[i2]));
    }
    steps.push({ type: 'step', substeps: [
      'Sum = ' + sumTerms.join(' + '),
      'Sum = <strong>' + fmt(totalSum) + '</strong>'
    ]});

    var result = (h / 3) * totalSum;
    steps.push({ type: 'heading', text: 'Final Result' });
    steps.push({ type: 'step', substeps: [
      'I = (h/3) × Sum = (' + fmt(h) + '/3) × ' + fmt(totalSum),
      'I = ' + fmt(h / 3) + ' × ' + fmt(totalSum),
      '<strong>I ≈ ' + fmt(result) + '</strong>'
    ]});

    return { value: result, steps: steps, method: 'simpson13', h: h };
  }

  function simpson38Rule(xVals, yVals, n) {
    if (n % 3 !== 0) throw new Error("Simpson's 3/8 Rule requires the number of subintervals to be divisible by 3 (n=" + n + ").");
    var h = (xVals[n] - xVals[0]) / n;
    var steps = [];

    steps.push({ type: 'info', html: '<p><strong>Simpson\'s 3/8 Rule</strong> approximates the integral using cubic polynomials through groups of four consecutive points.</p>' });
    steps.push({ type: 'info', html: '<div class="formula-block">∫<sub>a</sub><sup>b</sup> f(x) dx ≈ (3h/8) × [f(x₀) + 3·f(x₁) + 3·f(x₂) + 2·f(x₃) + 3·f(x₄) + 3·f(x₅) + 2·f(x₆) + ... + f(x<sub>n</sub>)]</div>' });

    steps.push({ type: 'heading', text: 'Setup' });
    steps.push({ type: 'step', substeps: [
      'a = ' + fmt(xVals[0]) + ', b = ' + fmt(xVals[n]),
      'n = ' + n + ' subintervals (divisible by 3 ✓)',
      'h = (b − a) / n = (' + fmt(xVals[n]) + ' − ' + fmt(xVals[0]) + ') / ' + n + ' = <strong>' + fmt(h) + '</strong>'
    ]});

    steps.push({ type: 'heading', text: 'Function Values & Weights' });
    var tableLines = [];
    var weights = [];
    for (var i = 0; i <= n; i++) {
      var w;
      if (i === 0 || i === n) w = 1;
      else if (i % 3 === 0) w = 2;
      else w = 3;
      weights.push(w);
      tableLines.push('f(x' + sub(i) + ') = f(' + fmt(xVals[i]) + ') = ' + fmt(yVals[i]) + '  (×' + w + ')');
    }
    steps.push({ type: 'step', substeps: tableLines });

    steps.push({ type: 'heading', text: 'Summation' });
    var totalSum = 0;
    var sumTerms = [];
    for (var i2 = 0; i2 <= n; i2++) {
      totalSum += weights[i2] * yVals[i2];
      sumTerms.push(weights[i2] + '·' + fmt(yVals[i2]));
    }
    steps.push({ type: 'step', substeps: [
      'Sum = ' + sumTerms.join(' + '),
      'Sum = <strong>' + fmt(totalSum) + '</strong>'
    ]});

    var result = (3 * h / 8) * totalSum;
    steps.push({ type: 'heading', text: 'Final Result' });
    steps.push({ type: 'step', substeps: [
      'I = (3h/8) × Sum = (3×' + fmt(h) + '/8) × ' + fmt(totalSum),
      'I = ' + fmt(3 * h / 8) + ' × ' + fmt(totalSum),
      '<strong>I ≈ ' + fmt(result) + '</strong>'
    ]});

    return { value: result, steps: steps, method: 'simpson38', h: h };
  }

  // ===== ERROR ESTIMATION =====
  function errorEstimation(method, a, b, n, h, funcExpr) {
    var lines = [];
    if (method === 'trapezoidal') {
      lines.push('<strong>Error bound (Trapezoidal):</strong>');
      lines.push('|E<sub>T</sub>| ≤ (b − a)³ / (12n²) × max|f″(x)|');
      lines.push('|E<sub>T</sub>| ≤ (' + fmt(b) + ' − ' + fmt(a) + ')³ / (12 × ' + n + '²) × max|f″(x)|');
      var range3 = Math.pow(b - a, 3);
      var denom = 12 * n * n;
      lines.push('|E<sub>T</sub>| ≤ ' + fmt(range3) + ' / ' + fmt(denom) + ' × max|f″(x)|');
      lines.push('|E<sub>T</sub>| ≤ ' + fmt(range3 / denom) + ' × max|f″(x)|');
      if (funcExpr) {
        try {
          var M2 = estimateMaxDerivative(funcExpr, a, b, 2);
          if (isFinite(M2)) {
            lines.push('Estimated max|f″(x)| ≈ ' + fmt(M2));
            lines.push('<strong>|E<sub>T</sub>| ≤ ' + fmt((range3 / denom) * M2) + '</strong>');
          }
        } catch (e) { /* skip */ }
      }
    } else if (method === 'simpson13') {
      lines.push('<strong>Error bound (Simpson\'s 1/3):</strong>');
      lines.push('|E<sub>S</sub>| ≤ (b − a)⁵ / (180n⁴) × max|f⁴(x)|');
      var range5 = Math.pow(b - a, 5);
      var denom4 = 180 * Math.pow(n, 4);
      lines.push('|E<sub>S</sub>| ≤ ' + fmt(range5) + ' / ' + fmt(denom4) + ' × max|f⁴(x)|');
      lines.push('|E<sub>S</sub>| ≤ ' + fmt(range5 / denom4) + ' × max|f⁴(x)|');
      if (funcExpr) {
        try {
          var M4 = estimateMaxDerivative(funcExpr, a, b, 4);
          if (isFinite(M4)) {
            lines.push('Estimated max|f⁴(x)| ≈ ' + fmt(M4));
            lines.push('<strong>|E<sub>S</sub>| ≤ ' + fmt((range5 / denom4) * M4) + '</strong>');
          }
        } catch (e) { /* skip */ }
      }
    } else if (method === 'simpson38') {
      lines.push('<strong>Error bound (Simpson\'s 3/8):</strong>');
      lines.push('|E<sub>S38</sub>| ≤ (b − a)⁵ / (80n⁴) × max|f⁴(x)|');
      var range5b = Math.pow(b - a, 5);
      var denom4b = 80 * Math.pow(n, 4);
      lines.push('|E<sub>S38</sub>| ≤ ' + fmt(range5b) + ' / ' + fmt(denom4b) + ' × max|f⁴(x)|');
      lines.push('|E<sub>S38</sub>| ≤ ' + fmt(range5b / denom4b) + ' × max|f⁴(x)|');
      if (funcExpr) {
        try {
          var M4b = estimateMaxDerivative(funcExpr, a, b, 4);
          if (isFinite(M4b)) {
            lines.push('Estimated max|f⁴(x)| ≈ ' + fmt(M4b));
            lines.push('<strong>|E<sub>S38</sub>| ≤ ' + fmt((range5b / denom4b) * M4b) + '</strong>');
          }
        } catch (e) { /* skip */ }
      }
    }
    return lines;
  }

  function estimateMaxDerivative(expr, a, b, order) {
    // Numerical approximation of max |f^(order)(x)| using finite differences
    var samples = 200;
    var hSample = (b - a) / samples;
    var hDiff = hSample * 0.01;
    var maxVal = 0;

    function nthDerivative(x, ord) {
      if (ord === 0) return safeEval(expr, x);
      // Central difference for first derivative, recurse
      var hp = hDiff;
      if (ord === 1) {
        return (safeEval(expr, x + hp) - safeEval(expr, x - hp)) / (2 * hp);
      }
      // Higher order: recurse
      return (nthDerivative(x + hp, ord - 1) - nthDerivative(x - hp, ord - 1)) / (2 * hp);
    }

    for (var i = 0; i <= samples; i++) {
      var x = a + i * hSample;
      var val = Math.abs(nthDerivative(x, order));
      if (isFinite(val) && val > maxVal) maxVal = val;
    }
    return maxVal;
  }

  // ===== RENDERING =====
  function renderStepsHTML(steps) {
    var html = '';
    for (var s = 0; s < steps.length; s++) {
      var step = steps[s];
      if (step.type === 'heading') html += '<h3 class="step-heading">' + step.text + '</h3>';
      else if (step.type === 'subheading') html += '<h4 class="step-subheading">' + step.text + '</h4>';
      else if (step.type === 'info') html += step.html;
      else if (step.type === 'step') {
        html += '<div class="step-block">';
        for (var ss = 0; ss < step.substeps.length; ss++) html += '<div class="step-line">' + step.substeps[ss] + '</div>';
        html += '</div>';
      }
    }
    return html;
  }

  function renderValueTable(xVals, yVals, n, method) {
    var html = '<table class="value-table"><thead><tr><th>i</th><th>x<sub>i</sub></th><th>f(x<sub>i</sub>)</th><th>Weight</th><th>Weighted Value</th></tr></thead><tbody>';
    for (var i = 0; i <= n; i++) {
      var w;
      if (method === 'trapezoidal') {
        w = (i === 0 || i === n) ? 1 : 2;
      } else if (method === 'simpson13') {
        if (i === 0 || i === n) w = 1;
        else if (i % 2 === 1) w = 4;
        else w = 2;
      } else { // simpson38
        if (i === 0 || i === n) w = 1;
        else if (i % 3 === 0) w = 2;
        else w = 3;
      }
      html += '<tr><td>' + i + '</td><td>' + fmt(xVals[i]) + '</td><td>' + fmt(yVals[i]) + '</td><td>' + w + '</td><td>' + fmt(w * yVals[i]) + '</td></tr>';
    }
    html += '</tbody></table>';
    return html;
  }

  // ===== LATEX EXPORT =====
  function generateLaTeX(result, xVals, yVals, n, funcExpr, a, b) {
    var tex = '';
    var name = METHOD_NAMES[result.method];
    tex += '% ' + name + '\n';

    if (funcExpr) {
      tex += '\\text{Function: } f(x) = ' + funcExpr + ' \\\\\n';
      tex += '\\text{Interval: } [' + a + ', ' + b + '], \\quad n = ' + n + ' \\\\\n';
    }
    tex += 'h = \\frac{b - a}{n} = \\frac{' + fmt(xVals[n]) + ' - ' + fmt(xVals[0]) + '}{' + n + '} = ' + fmt(result.h) + ' \\\\\n\n';

    if (result.method === 'trapezoidal') {
      tex += 'I \\approx \\frac{h}{2} \\left[ f(x_0) + 2\\sum_{i=1}^{n-1} f(x_i) + f(x_n) \\right] \\\\\n';
    } else if (result.method === 'simpson13') {
      tex += 'I \\approx \\frac{h}{3} \\left[ f(x_0) + 4f(x_1) + 2f(x_2) + 4f(x_3) + \\cdots + f(x_n) \\right] \\\\\n';
    } else {
      tex += 'I \\approx \\frac{3h}{8} \\left[ f(x_0) + 3f(x_1) + 3f(x_2) + 2f(x_3) + \\cdots + f(x_n) \\right] \\\\\n';
    }

    tex += '\n\\text{Values:} \\\\\n';
    tex += '\\begin{array}{|c|c|c|}\n\\hline\n';
    tex += 'i & x_i & f(x_i) \\\\\n\\hline\n';
    for (var i = 0; i <= n; i++) {
      tex += i + ' & ' + fmt(xVals[i]) + ' & ' + fmt(yVals[i]) + ' \\\\\n';
    }
    tex += '\\hline\n\\end{array} \\\\\n\n';

    tex += 'I \\approx ' + fmt(result.value) + '\n';

    return tex;
  }

  // ===== VISUALIZATION =====
  function drawPlot(xVals, yVals, n, method, funcExpr, canvas) {
    var ctx = canvas.getContext('2d');
    var dpr = window.devicePixelRatio || 1;
    var rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);
    var W = rect.width;
    var H = rect.height;

    var isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    var bgColor = isDark ? '#1c1f3a' : '#f8f9fb';
    var axisColor = isDark ? '#6b6f90' : '#999';
    var gridColor = isDark ? '#2e3158' : '#e2e4ea';
    var textColor = isDark ? '#a0a3c0' : '#555';
    var funcColor = isDark ? '#4cc9f0' : '#4361ee';
    var fillColor = isDark ? 'rgba(76, 201, 240, 0.2)' : 'rgba(67, 97, 238, 0.15)';
    var fillStroke = isDark ? 'rgba(76, 201, 240, 0.5)' : 'rgba(67, 97, 238, 0.4)';
    var pointColor = isDark ? '#f39c12' : '#e74c3c';

    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, W, H);

    var pad = { top: 30, right: 30, bottom: 45, left: 55 };
    var plotW = W - pad.left - pad.right;
    var plotH = H - pad.top - pad.bottom;

    var xMin = xVals[0];
    var xMax = xVals[n];
    var xRange = xMax - xMin;
    var xPad = xRange * 0.05;
    xMin -= xPad;
    xMax += xPad;

    // Find y range from function or data
    var yMin = Infinity, yMax = -Infinity;
    var plotPoints = [];
    if (funcExpr) {
      var numSamples = Math.max(200, plotW);
      for (var s = 0; s <= numSamples; s++) {
        var px = xMin + (xMax - xMin) * s / numSamples;
        var py = safeEval(funcExpr, px);
        if (isFinite(py)) {
          plotPoints.push({ x: px, y: py });
          if (py < yMin) yMin = py;
          if (py > yMax) yMax = py;
        }
      }
    }
    for (var i = 0; i <= n; i++) {
      if (yVals[i] < yMin) yMin = yVals[i];
      if (yVals[i] > yMax) yMax = yVals[i];
    }
    // Include 0 in y range
    if (yMin > 0) yMin = 0;
    if (yMax < 0) yMax = 0;
    var yRange = yMax - yMin;
    if (yRange === 0) yRange = 1;
    var yPadding = yRange * 0.1;
    yMin -= yPadding;
    yMax += yPadding;

    function toPixelX(x) { return pad.left + (x - xMin) / (xMax - xMin) * plotW; }
    function toPixelY(y) { return pad.top + (1 - (y - yMin) / (yMax - yMin)) * plotH; }

    // Grid lines
    ctx.strokeStyle = gridColor;
    ctx.lineWidth = 0.5;
    var numGridX = 8, numGridY = 6;
    for (var gx = 0; gx <= numGridX; gx++) {
      var gxVal = xMin + (xMax - xMin) * gx / numGridX;
      var gpx = toPixelX(gxVal);
      ctx.beginPath(); ctx.moveTo(gpx, pad.top); ctx.lineTo(gpx, pad.top + plotH); ctx.stroke();
    }
    for (var gy = 0; gy <= numGridY; gy++) {
      var gyVal = yMin + (yMax - yMin) * gy / numGridY;
      var gpy = toPixelY(gyVal);
      ctx.beginPath(); ctx.moveTo(pad.left, gpy); ctx.lineTo(pad.left + plotW, gpy); ctx.stroke();
    }

    // Axes
    ctx.strokeStyle = axisColor;
    ctx.lineWidth = 1;
    // X axis (at y=0 if visible)
    var zeroY = toPixelY(0);
    if (zeroY >= pad.top && zeroY <= pad.top + plotH) {
      ctx.beginPath(); ctx.moveTo(pad.left, zeroY); ctx.lineTo(pad.left + plotW, zeroY); ctx.stroke();
    }
    // Y axis (at x=0 if visible)
    var zeroX = toPixelX(0);
    if (zeroX >= pad.left && zeroX <= pad.left + plotW) {
      ctx.beginPath(); ctx.moveTo(zeroX, pad.top); ctx.lineTo(zeroX, pad.top + plotH); ctx.stroke();
    }

    // Axis labels
    ctx.fillStyle = textColor;
    ctx.font = '11px -apple-system, sans-serif';
    ctx.textAlign = 'center';
    for (var lx = 0; lx <= numGridX; lx++) {
      var lxVal = xMin + (xMax - xMin) * lx / numGridX;
      ctx.fillText(fmt(lxVal, 2), toPixelX(lxVal), pad.top + plotH + 18);
    }
    ctx.textAlign = 'right';
    for (var ly = 0; ly <= numGridY; ly++) {
      var lyVal = yMin + (yMax - yMin) * ly / numGridY;
      ctx.fillText(fmt(lyVal, 2), pad.left - 8, toPixelY(lyVal) + 4);
    }

    // Draw approximation areas
    ctx.fillStyle = fillColor;
    ctx.strokeStyle = fillStroke;
    ctx.lineWidth = 1;
    var baseY = toPixelY(0);
    baseY = Math.max(pad.top, Math.min(pad.top + plotH, baseY));

    if (method === 'trapezoidal') {
      // Draw trapezoids
      for (var t = 0; t < n; t++) {
        ctx.beginPath();
        ctx.moveTo(toPixelX(xVals[t]), baseY);
        ctx.lineTo(toPixelX(xVals[t]), toPixelY(yVals[t]));
        ctx.lineTo(toPixelX(xVals[t + 1]), toPixelY(yVals[t + 1]));
        ctx.lineTo(toPixelX(xVals[t + 1]), baseY);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    } else if (method === 'simpson13') {
      // Draw parabolic segments (approximate with many small lines)
      for (var seg = 0; seg < n; seg += 2) {
        ctx.beginPath();
        ctx.moveTo(toPixelX(xVals[seg]), baseY);
        // Draw parabola through 3 points using Lagrange
        var x0 = xVals[seg], x1 = xVals[seg + 1], x2 = xVals[seg + 2];
        var y0 = yVals[seg], y1 = yVals[seg + 1], y2 = yVals[seg + 2];
        var numPts = 30;
        for (var pp = 0; pp <= numPts; pp++) {
          var xx = x0 + (x2 - x0) * pp / numPts;
          // Lagrange interpolation
          var L0 = ((xx - x1) * (xx - x2)) / ((x0 - x1) * (x0 - x2));
          var L1 = ((xx - x0) * (xx - x2)) / ((x1 - x0) * (x1 - x2));
          var L2 = ((xx - x0) * (xx - x1)) / ((x2 - x0) * (x2 - x1));
          var yy = y0 * L0 + y1 * L1 + y2 * L2;
          ctx.lineTo(toPixelX(xx), toPixelY(yy));
        }
        ctx.lineTo(toPixelX(x2), baseY);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    } else if (method === 'simpson38') {
      // Draw cubic segments
      for (var seg2 = 0; seg2 < n; seg2 += 3) {
        ctx.beginPath();
        ctx.moveTo(toPixelX(xVals[seg2]), baseY);
        var p0 = xVals[seg2], p1 = xVals[seg2 + 1], p2 = xVals[seg2 + 2], p3 = xVals[seg2 + 3];
        var f0 = yVals[seg2], f1 = yVals[seg2 + 1], f2 = yVals[seg2 + 2], f3 = yVals[seg2 + 3];
        var numPts2 = 40;
        for (var pp2 = 0; pp2 <= numPts2; pp2++) {
          var xx2 = p0 + (p3 - p0) * pp2 / numPts2;
          // Lagrange interpolation 4 points
          var L30 = ((xx2 - p1) * (xx2 - p2) * (xx2 - p3)) / ((p0 - p1) * (p0 - p2) * (p0 - p3));
          var L31 = ((xx2 - p0) * (xx2 - p2) * (xx2 - p3)) / ((p1 - p0) * (p1 - p2) * (p1 - p3));
          var L32 = ((xx2 - p0) * (xx2 - p1) * (xx2 - p3)) / ((p2 - p0) * (p2 - p1) * (p2 - p3));
          var L33 = ((xx2 - p0) * (xx2 - p1) * (xx2 - p2)) / ((p3 - p0) * (p3 - p1) * (p3 - p2));
          var yy2 = f0 * L30 + f1 * L31 + f2 * L32 + f3 * L33;
          ctx.lineTo(toPixelX(xx2), toPixelY(yy2));
        }
        ctx.lineTo(toPixelX(p3), baseY);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }

    // Draw function curve if available
    if (plotPoints.length > 1) {
      ctx.strokeStyle = funcColor;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(toPixelX(plotPoints[0].x), toPixelY(plotPoints[0].y));
      for (var fp = 1; fp < plotPoints.length; fp++) {
        ctx.lineTo(toPixelX(plotPoints[fp].x), toPixelY(plotPoints[fp].y));
      }
      ctx.stroke();
    }

    // Draw data points
    ctx.fillStyle = pointColor;
    for (var dp = 0; dp <= n; dp++) {
      var dpx = toPixelX(xVals[dp]);
      var dpy = toPixelY(yVals[dp]);
      ctx.beginPath();
      ctx.arc(dpx, dpy, 4, 0, 2 * Math.PI);
      ctx.fill();
    }

    // Labels
    ctx.fillStyle = textColor;
    ctx.font = '10px ' + (isDark ? 'monospace' : 'monospace');
    ctx.textAlign = 'center';
    for (var lb = 0; lb <= n; lb++) {
      if (n <= 20 || lb % Math.ceil(n / 20) === 0 || lb === n) {
        ctx.fillText('x' + lb, toPixelX(xVals[lb]), toPixelY(yVals[lb]) - 10);
      }
    }

    // Title
    ctx.fillStyle = isDark ? '#e4e6f0' : '#1a1b2e';
    ctx.font = 'bold 13px -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(METHOD_NAMES[method], pad.left, 18);
  }

  // ===== HISTORY =====
  var HISTORY_KEY = 'nc_integration_history';

  function loadHistory() {
    try { return JSON.parse(localStorage.getItem(HISTORY_KEY)) || []; }
    catch (e) { return []; }
  }

  function saveToHistory(entry) {
    var history = loadHistory();
    history.unshift(entry);
    if (history.length > 50) history.length = 50;
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
  }

  function clearHistory() {
    localStorage.removeItem(HISTORY_KEY);
    renderHistoryPanel();
  }

  function renderHistoryPanel() {
    var list = document.getElementById('history-list');
    var history = loadHistory();
    if (history.length === 0) {
      list.innerHTML = '<p class="history-empty">No calculations yet</p>';
      return;
    }
    var html = '';
    for (var i = 0; i < history.length; i++) {
      var h = history[i];
      html += '<div class="history-item" data-index="' + i + '">' +
        '<div class="history-meta">' +
        '<span class="history-method">' + (METHOD_NAMES[h.method] || h.method) + '</span>' +
        '<span class="history-size">n=' + h.n + '</span>' +
        '<span class="history-date">' + new Date(h.date).toLocaleDateString() + '</span>' +
        '</div>' +
        '<div class="history-preview">' + escapeHTML(h.preview || '') + '</div>' +
        '</div>';
    }
    list.innerHTML = html;

    list.addEventListener('click', function (e) {
      var item = e.target.closest('.history-item');
      if (!item) return;
      var idx = parseInt(item.getAttribute('data-index'));
      if (!isNaN(idx) && history[idx]) {
        loadFromHistory(history[idx]);
        document.getElementById('history-panel').classList.remove('open');
      }
    });
  }

  function loadFromHistory(h) {
    if (h.inputMode === 'function') {
      setInputMode('function');
      document.getElementById('function-input').value = h.funcExpr || '';
      document.getElementById('lower-bound').value = h.a;
      document.getElementById('upper-bound').value = h.b;
      document.getElementById('num-subintervals').value = h.n;
    } else {
      setInputMode('tabular');
      var numPts = (h.xVals || []).length;
      document.getElementById('num-points').value = numPts;
      generateDataTable(numPts);
      for (var i = 0; i < numPts; i++) {
        document.getElementById('tx-' + i).value = h.xVals[i];
        document.getElementById('ty-' + i).value = h.yVals[i];
      }
    }
    document.getElementById('method-select').value = h.method;
    updateMethodNote();
  }

  // ===== URL SHARING =====
  function encodeToURL(params) {
    var p = new URLSearchParams();
    p.set('mode', params.mode);
    p.set('method', params.method);
    if (params.mode === 'function') {
      p.set('f', params.funcExpr);
      p.set('a', params.a);
      p.set('b', params.b);
      p.set('n', params.n);
    } else {
      p.set('x', params.xVals.join(','));
      p.set('y', params.yVals.join(','));
    }
    if (params.compare) p.set('compare', '1');
    return window.location.origin + window.location.pathname + '?' + p.toString();
  }

  function decodeFromURL() {
    var p = new URLSearchParams(window.location.search);
    if (!p.has('mode')) return null;
    var mode = p.get('mode');
    var method = p.get('method') || 'trapezoidal';
    var compare = p.has('compare');
    if (mode === 'function') {
      return {
        mode: 'function',
        method: method,
        funcExpr: p.get('f') || 'x^2',
        a: parseFloat(p.get('a')) || 0,
        b: parseFloat(p.get('b')) || 1,
        n: parseInt(p.get('n')) || 4,
        compare: compare
      };
    } else {
      var xVals = (p.get('x') || '').split(',').map(Number);
      var yVals = (p.get('y') || '').split(',').map(Number);
      if (xVals.length < 2 || xVals.some(isNaN) || yVals.some(isNaN)) return null;
      return {
        mode: 'tabular',
        method: method,
        xVals: xVals,
        yVals: yVals,
        compare: compare
      };
    }
  }

  // ===== THEME =====
  function initTheme() {
    var saved = localStorage.getItem('nc_theme') || 'light';
    document.documentElement.setAttribute('data-theme', saved);
    updateThemeIcon(saved);
  }

  function toggleTheme() {
    var current = document.documentElement.getAttribute('data-theme');
    var next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('nc_theme', next);
    updateThemeIcon(next);
  }

  function updateThemeIcon(theme) {
    var btn = document.getElementById('theme-toggle');
    if (btn) btn.textContent = theme === 'dark' ? '\u2600\ufe0f' : '\ud83c\udf19';
  }

  // ===== INPUT MODE =====
  var currentInputMode = 'function';

  function setInputMode(mode) {
    currentInputMode = mode;
    document.getElementById('function-input-section').style.display = mode === 'function' ? 'block' : 'none';
    document.getElementById('tabular-input-section').style.display = mode === 'tabular' ? 'block' : 'none';
    document.getElementById('mode-function').classList.toggle('active', mode === 'function');
    document.getElementById('mode-tabular').classList.toggle('active', mode === 'tabular');
  }

  // ===== DATA TABLE =====
  function generateDataTable(numPoints) {
    var body = document.getElementById('data-table-body');
    var html = '';
    for (var i = 0; i < numPoints; i++) {
      html += '<tr><td>' + i + '</td>' +
        '<td><input type="number" id="tx-' + i + '" step="any" value="' + i + '" aria-label="x value ' + i + '"></td>' +
        '<td><input type="number" id="ty-' + i + '" step="any" value="0" aria-label="f(x) value ' + i + '"></td></tr>';
    }
    body.innerHTML = html;
  }

  // ===== METHOD NOTE =====
  function updateMethodNote() {
    var m = document.getElementById('method-select').value;
    document.getElementById('method-note-trap').style.display = m === 'trapezoidal' ? 'block' : 'none';
    document.getElementById('method-note-s13').style.display = m === 'simpson13' ? 'block' : 'none';
    document.getElementById('method-note-s38').style.display = m === 'simpson38' ? 'block' : 'none';
  }

  // ===== SHOW ERROR =====
  function showError(msg) {
    var output = document.getElementById('output');
    output.innerHTML = '<div class="error-message"><strong>Error:</strong> ' + msg + '</div>';
  }

  // ===== MAIN CALCULATION =====
  function calculate() {
    var output = document.getElementById('output');
    output.innerHTML = '';

    var method = document.getElementById('method-select').value;
    var compareMode = document.getElementById('compare-toggle').checked;
    var funcExpr = null;
    var a, b, n, xVals, yVals;

    try {
      if (currentInputMode === 'function') {
        funcExpr = document.getElementById('function-input').value.trim();
        if (!funcExpr) throw new Error('Please enter a function f(x).');
        a = parseFloat(document.getElementById('lower-bound').value);
        b = parseFloat(document.getElementById('upper-bound').value);
        n = parseInt(document.getElementById('num-subintervals').value);
        if (isNaN(a) || isNaN(b)) throw new Error('Invalid bounds.');
        if (isNaN(n) || n < 1) throw new Error('Number of subintervals must be at least 1.');
        if (a >= b) throw new Error('Lower bound must be less than upper bound.');

        // Test the function
        var testVal = safeEval(funcExpr, (a + b) / 2);
        if (!isFinite(testVal)) throw new Error('Could not evaluate f(x) = ' + funcExpr + '. Check your expression.');

        var h = (b - a) / n;
        xVals = [];
        yVals = [];
        for (var i = 0; i <= n; i++) {
          var x = a + i * h;
          xVals.push(x);
          var y = safeEval(funcExpr, x);
          if (!isFinite(y)) throw new Error('f(' + fmt(x) + ') is undefined or infinite.');
          yVals.push(y);
        }
      } else {
        // Tabular data
        var numPts = parseInt(document.getElementById('num-points').value);
        xVals = [];
        yVals = [];
        for (var i2 = 0; i2 < numPts; i2++) {
          var xEl = document.getElementById('tx-' + i2);
          var yEl = document.getElementById('ty-' + i2);
          var xv = parseFloat(xEl.value);
          var yv = parseFloat(yEl.value);
          if (isNaN(xv)) { xEl.classList.add('input-error'); throw new Error('Invalid x value at row ' + i2); }
          if (isNaN(yv)) { yEl.classList.add('input-error'); throw new Error('Invalid f(x) value at row ' + i2); }
          xEl.classList.remove('input-error');
          yEl.classList.remove('input-error');
          xVals.push(xv);
          yVals.push(yv);
        }
        n = numPts - 1;
        a = xVals[0];
        b = xVals[n];

        // Check equally spaced
        var expectedH = (b - a) / n;
        for (var ch = 1; ch <= n; ch++) {
          if (Math.abs(xVals[ch] - xVals[ch - 1] - expectedH) > 1e-8) {
            throw new Error('Points must be equally spaced. Expected spacing h=' + fmt(expectedH) + ' but gap between x' + sub(ch - 1) + ' and x' + sub(ch) + ' is ' + fmt(xVals[ch] - xVals[ch - 1]));
          }
        }
      }
    } catch (err) {
      showError(err.message);
      return;
    }

    var methods = compareMode ? ['trapezoidal', 'simpson13', 'simpson38'] : [method];
    var results = [];
    var errors = [];

    for (var mi = 0; mi < methods.length; mi++) {
      try {
        var res;
        switch (methods[mi]) {
          case 'trapezoidal': res = trapezoidalRule(xVals, yVals, n); break;
          case 'simpson13': res = simpson13Rule(xVals, yVals, n); break;
          case 'simpson38': res = simpson38Rule(xVals, yVals, n); break;
        }
        results.push(res);
      } catch (err) {
        errors.push({ method: methods[mi], error: err.message });
      }
    }

    if (results.length === 0 && errors.length > 0) {
      showError(errors.map(function (e) { return METHOD_NAMES[e.method] + ': ' + e.error; }).join('<br>'));
      return;
    }

    // Draw visualization for first successful result
    var vizSection = document.getElementById('visualization-section');
    var canvas = document.getElementById('plot-canvas');
    if (results.length > 0) {
      vizSection.style.display = 'block';
      drawPlot(xVals, yVals, n, results[0].method, funcExpr, canvas);
    }

    var html = '';

    // Compare table
    if (compareMode && results.length > 1) {
      html += '<div class="result-panel">';
      html += '<h2 class="result-title">Comparison — All Methods</h2>';
      html += '<table class="compare-table"><thead><tr><th>Method</th><th>Result</th></tr></thead><tbody>';
      // Find "best" (highest order method that succeeded)
      var bestIdx = results.length - 1;
      for (var ci = 0; ci < results.length; ci++) {
        var isBest = ci === bestIdx;
        html += '<tr' + (isBest ? ' class="compare-best"' : '') + '><td>' + METHOD_NAMES[results[ci].method] + '</td><td>' + fmt(results[ci].value) + (isBest ? ' ⭐' : '') + '</td></tr>';
      }
      html += '</tbody></table>';
      if (errors.length > 0) {
        html += '<div class="result-info" style="border-left: 3px solid var(--warning);">';
        for (var ei = 0; ei < errors.length; ei++) {
          html += '<strong>' + METHOD_NAMES[errors[ei].method] + ':</strong> ' + errors[ei].error + '<br>';
        }
        html += '</div>';
      }
      html += '</div>';
    }

    // Individual results
    for (var ri = 0; ri < results.length; ri++) {
      var result = results[ri];
      html += '<div class="result-panel">';
      html += '<h2 class="result-title">' + METHOD_NAMES[result.method] + '</h2>';

      html += '<div class="result-value">∫ ≈ ' + fmt(result.value) + '</div>';

      // Value table
      html += '<details class="steps-details"><summary>Value Table</summary>';
      html += renderValueTable(xVals, yVals, n, result.method);
      html += '</details>';

      // Step-by-step
      html += '<details class="steps-details"><summary>Step-by-Step Solution</summary>';
      html += '<div class="steps-content">' + renderStepsHTML(result.steps) + '</div>';
      html += '</details>';

      // Error estimation
      var errLines = errorEstimation(result.method, a, b, n, result.h, funcExpr);
      if (errLines.length > 0) {
        html += '<details class="error-details"><summary>Error Estimation</summary>';
        html += '<div class="steps-content">';
        for (var el = 0; el < errLines.length; el++) {
          html += '<div class="step-line">' + errLines[el] + '</div>';
        }
        html += '</div></details>';
      }

      // LaTeX
      var latex = generateLaTeX(result, xVals, yVals, n, funcExpr, a, b);
      html += '<details class="latex-details"><summary>LaTeX Export</summary>';
      html += '<div class="latex-content"><pre class="latex-code">' + escapeHTML(latex) + '</pre>';
      html += '<button class="btn btn-small btn-copy" onclick="navigator.clipboard.writeText(this.previousElementSibling.textContent).then(function(){var b=event.target;b.textContent=\'Copied!\';setTimeout(function(){b.textContent=\'Copy LaTeX\'},1500)})">Copy LaTeX</button>';
      html += '</div></details>';

      html += '</div>';
    }

    // Share section
    var shareParams = {
      mode: currentInputMode,
      method: method,
      compare: compareMode
    };
    if (currentInputMode === 'function') {
      shareParams.funcExpr = funcExpr;
      shareParams.a = a;
      shareParams.b = b;
      shareParams.n = n;
    } else {
      shareParams.xVals = xVals;
      shareParams.yVals = yVals;
    }
    var shareURL = encodeToURL(shareParams);

    html += '<div class="share-section">';
    html += '<button class="btn btn-small btn-share" id="share-btn">Share Link</button>';
    html += '<button class="btn btn-small" id="print-btn">🖨 Print</button>';
    html += '<input type="text" class="share-url" id="share-url" value="' + escapeHTML(shareURL) + '" readonly>';
    html += '</div>';

    output.innerHTML = html;

    document.getElementById('share-btn').addEventListener('click', function () {
      var urlInput = document.getElementById('share-url');
      navigator.clipboard.writeText(urlInput.value).then(function () {
        var btn = document.getElementById('share-btn');
        btn.textContent = 'Copied!';
        setTimeout(function () { btn.textContent = 'Share Link'; }, 1500);
      }).catch(function () {
        document.getElementById('share-url').select();
      });
    });

    document.getElementById('print-btn').addEventListener('click', function () {
      window.print();
    });

    // Save history
    saveToHistory({
      date: Date.now(),
      inputMode: currentInputMode,
      method: method,
      n: n,
      funcExpr: funcExpr,
      a: a,
      b: b,
      xVals: xVals,
      yVals: yVals,
      preview: currentInputMode === 'function'
        ? 'f(x)=' + funcExpr + ', [' + fmt(a, 2) + ',' + fmt(b, 2) + '], n=' + n
        : n + ' intervals, ' + fmt(xVals[0], 2) + '→' + fmt(xVals[n], 2)
    });
    renderHistoryPanel();
  }

  // ===== INITIALIZATION =====
  function init() {
    initTheme();

    document.getElementById('theme-toggle').addEventListener('click', toggleTheme);

    document.getElementById('mode-function').addEventListener('click', function () { setInputMode('function'); });
    document.getElementById('mode-tabular').addEventListener('click', function () { setInputMode('tabular'); });

    document.getElementById('method-select').addEventListener('change', updateMethodNote);
    updateMethodNote();

    document.getElementById('num-points').addEventListener('change', function () {
      generateDataTable(parseInt(this.value));
    });
    generateDataTable(4);

    document.getElementById('calculate-btn').addEventListener('click', calculate);

    document.getElementById('clear-btn').addEventListener('click', function () {
      document.getElementById('output').innerHTML = '';
      document.getElementById('visualization-section').style.display = 'none';
    });

    document.getElementById('clear-history-btn').addEventListener('click', clearHistory);

    document.getElementById('history-toggle-btn').addEventListener('click', function () {
      document.getElementById('history-panel').classList.toggle('open');
    });

    renderHistoryPanel();

    // Load from URL
    var urlData = decodeFromURL();
    if (urlData) {
      setInputMode(urlData.mode);
      document.getElementById('method-select').value = urlData.method;
      document.getElementById('compare-toggle').checked = urlData.compare || false;
      updateMethodNote();

      if (urlData.mode === 'function') {
        document.getElementById('function-input').value = urlData.funcExpr;
        document.getElementById('lower-bound').value = urlData.a;
        document.getElementById('upper-bound').value = urlData.b;
        document.getElementById('num-subintervals').value = urlData.n;
      } else {
        var numPts = urlData.xVals.length;
        document.getElementById('num-points').value = numPts;
        generateDataTable(numPts);
        for (var i = 0; i < numPts; i++) {
          document.getElementById('tx-' + i).value = urlData.xVals[i];
          document.getElementById('ty-' + i).value = urlData.yVals[i];
        }
      }
      setTimeout(calculate, 100);
    }

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && e.ctrlKey) calculate();
    });
  }

  document.addEventListener('DOMContentLoaded', init);
})();
