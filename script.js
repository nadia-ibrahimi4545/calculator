
(function () {
  const display = document.getElementById('display');
  const historyEl = document.getElementById('history');
  const tagEl = document.getElementById('screen-tag');

  let current = '0';        // value currently shown / being typed
  let previous = null;      // stored left-hand operand
  let operator = null;      // pending operator
  let justEvaluated = false; // true right after pressing "="
  let overwrite = true;     // next digit replaces current display

  const MAX_DIGITS = 14;

  function formatNumber(numStr) {
    // numStr is a raw numeric string (may have leading '-', a single '.', trailing input)
    if (numStr === '' || numStr === '-') return numStr || '0';
    const neg = numStr.startsWith('-');
    let body = neg ? numStr.slice(1) : numStr;
    let [intPart, decPart] = body.split('.');
    intPart = intPart.replace(/^0+(?=\d)/, '') || '0';
    const withCommas = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    let result = withCommas;
    if (decPart !== undefined) result += '.' + decPart;
    return (neg ? '-' : '') + result;
  }

  function render() {
    display.textContent = formatNumber(current);
    // shrink font automatically if the string is long
    const len = display.textContent.length;
    if (len > 9) {
      const scale = Math.max(0.42, 9 / len);
      display.style.fontSize = (44 * scale).toFixed(0) + 'px';
    } else {
      display.style.fontSize = '';
    }
    if (operator && previous !== null) {
      historyEl.textContent = `${formatNumber(previous)} ${operator}`;
    } else {
      historyEl.textContent = '';
    }
    tagEl.textContent = justEvaluated ? 'RESULT' : (operator ? 'ENTRY' : 'READY');
  }

  function inputDigit(d) {
    if (justEvaluated) {
      current = d === '0' ? '0' : d;
      previous = null;
      operator = null;
      justEvaluated = false;
      overwrite = false;
      render();
      return;
    }
    if (overwrite) {
      current = d;
      overwrite = false;
    } else {
      if (current.replace('-', '').replace('.', '').length >= MAX_DIGITS) return;
      current = current === '0' ? d : current + d;
    }
    render();
  }

  function inputDecimal() {
    if (justEvaluated) {
      current = '0.';
      previous = null;
      operator = null;
      justEvaluated = false;
      overwrite = false;
      render();
      return;
    }
    if (overwrite) {
      current = '0.';
      overwrite = false;
      render();
      return;
    }
    if (!current.includes('.')) {
      current += '.';
      render();
    }
  }

  function setOperator(op) {
    if (operator && !overwrite) {
      compute();
    }
    previous = parseFloat(current);
    operator = op;
    overwrite = true;
    justEvaluated = false;
    render();
  }

  function compute() {
    if (operator === null || previous === null) return;
    const a = previous;
    const b = parseFloat(current);
    let result;
    switch (operator) {
      case '+': result = a + b; break;
      case '−': result = a - b; break;
      case '×': result = a * b; break;
      case '÷': result = b === 0 ? NaN : a / b; break;
      default: result = b;
    }
    if (isNaN(result) || !isFinite(result)) {
      current = 'Error';
      previous = null;
      operator = null;
      overwrite = true;
      justEvaluated = true;
      render();
      tagEl.textContent = 'ERROR';
      return;
    }
    // trim floating point noise
    result = Math.round(result * 1e10) / 1e10;
    current = String(result);
    operator = null;
    overwrite = true;
    justEvaluated = true;
    render();
  }

  function clearAll() {
    current = '0';
    previous = null;
    operator = null;
    justEvaluated = false;
    overwrite = true;
    render();
  }

  function negate() {
    if (current === '0' || current === 'Error') return;
    current = current.startsWith('-') ? current.slice(1) : '-' + current;
    render();
  }

  function percent() {
    if (current === 'Error') return;
    const val = parseFloat(current);
    current = String(val / 100);
    overwrite = true;
    render();
  }

  document.querySelectorAll('.key').forEach(btn => {
    btn.addEventListener('click', () => {
      const action = btn.dataset.action;
      const value = btn.dataset.value;
      if (current === 'Error' && action !== 'clear') { clearAll(); if (action === 'num') { /* fallthrough below */ } else { return; } }
      switch (action) {
        case 'num': inputDigit(value); break;
        case 'decimal': inputDecimal(); break;
        case 'op': setOperator(value); break;
        case 'equals': compute(); break;
        case 'clear': clearAll(); break;
        case 'negate': negate(); break;
        case 'percent': percent(); break;
      }
    });
  });

  // Keyboard support
  window.addEventListener('keydown', (e) => {
    if (e.key >= '0' && e.key <= '9') { inputDigit(e.key); return; }
    if (e.key === '.') { inputDecimal(); return; }
    if (e.key === '+') { setOperator('+'); return; }
    if (e.key === '-') { setOperator('−'); return; }
    if (e.key === '*') { setOperator('×'); return; }
    if (e.key === '/') { e.preventDefault(); setOperator('÷'); return; }
    if (e.key === 'Enter' || e.key === '=') { compute(); return; }
    if (e.key === 'Escape') { clearAll(); return; }
    if (e.key === 'Backspace') {
      if (current.length > 1 && !justEvaluated) {
        current = current.slice(0, -1);
        if (current === '' || current === '-') current = '0';
      } else {
        current = '0';
        overwrite = true;
      }
      render();
    }
  });

  render();
})();
