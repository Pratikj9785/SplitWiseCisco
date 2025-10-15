(() => {
  const els = {
    baseUrl: document.getElementById('baseUrl'),
    groupId: document.getElementById('groupId'),
    userId: document.getElementById('userId'),
    outGroup: document.getElementById('outGroup'),
    outExpenses: document.getElementById('outExpenses'),
    outBalances: document.getElementById('outBalances'),
    outSettlements: document.getElementById('outSettlements'),
    console: document.getElementById('console'),
    // buttons
    btnLoadSample: document.getElementById('btnLoadSample'),
    btnGetGroup: document.getElementById('btnGetGroup'),
    btnListExpenses: document.getElementById('btnListExpenses'),
    btnAddExpense: document.getElementById('btnAddExpense'),
    btnGetBalances: document.getElementById('btnGetBalances'),
    btnGetSettlements: document.getElementById('btnGetSettlements'),
    btnPostSettlements: document.getElementById('btnPostSettlements'),
    // expense inputs
    payerId: document.getElementById('payerId'),
    amount: document.getElementById('amount'),
    currency: document.getElementById('currency'),
    note: document.getElementById('note'),
    splitType: document.getElementById('splitType'),
    participants: document.getElementById('participants'),
    // settlements
    payments: document.getElementById('payments')
  };
  els.epAddExpense = document.getElementById('epAddExpense');
  els.epGroupId = document.getElementById('epGroupId');
  els.epSetGroupId = document.getElementById('epSetGroupId');

  function log(message) {
    const ts = new Date().toISOString();
    els.console.textContent += `[${ts}] ${message}\n`;
    els.console.scrollTop = els.console.scrollHeight;
  }

  function url(path) {
    return `${els.baseUrl.value}${path}`;
  }

  function getGroupId() {
    const params = new URLSearchParams(window.location.search);
    // No visible groupId input anymore; rely purely on URL param, default to 'g1'
    return params.get('groupId') || 'g1';
  }

  function setQueryParam(key, value) {
    const urlObj = new URL(window.location.href);
    if (value && value.trim()) {
      urlObj.searchParams.set(key, value.trim());
    } else {
      urlObj.searchParams.delete(key);
    }
    window.history.replaceState({}, '', urlObj.toString());
  }

  function updateEndpointPreviews() {
    const gid = getGroupId();
    if (els.epAddExpense) els.epAddExpense.textContent = `/api/groups/${gid}/expenses`;
    if (els.epGroupId && els.epGroupId.value !== gid) els.epGroupId.value = gid;
    if (els.epSetGroupId && els.epSetGroupId.value !== gid) els.epSetGroupId.value = gid;
  }

  function headers(includeUser = false) {
    const h = { 'Content-Type': 'application/json' };
    // Hide X-User-Id from UI; still allow sending none or default
    return h;
  }

  async function handleResponse(res) {
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`HTTP ${res.status}: ${text}`);
    }
    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json')) return res.json();
    return res.text();
  }

  // Actions
  async function loadSample() {
    const res = await fetch(url('/api/dev/load-sample'), { method: 'POST' });
    const data = await handleResponse(res);
    log('Loaded sample data');
    return data;
  }

  async function getGroup() {
    const gid = getGroupId();
    const res = await fetch(url(`/api/groups/${encodeURIComponent(gid)}`));
    const data = await handleResponse(res);
    els.outGroup.textContent = JSON.stringify(data, null, 2);
    log('Fetched group');
  }

  async function listExpenses() {
    const gid = getGroupId();
    const res = await fetch(url(`/api/groups/${encodeURIComponent(gid)}/expenses`));
    const data = await handleResponse(res);
    els.outExpenses.textContent = JSON.stringify(data, null, 2);
    log('Fetched expenses');
  }

  async function addExpense() {
    const gid = getGroupId();
    const amountCents = Math.round(parseFloat(els.amount.value || '0') * 100);
    const payload = {
      payerId: els.payerId.value,
      amountCents,
      currency: els.currency.value,
      note: els.note.value,
      splitType: els.splitType.value,
      participants: JSON.parse(els.participants.value || '[]')
    };
    const res = await fetch(url(`/api/groups/${encodeURIComponent(gid)}/expenses`), {
      method: 'POST',
      headers: headers(true),
      body: JSON.stringify(payload)
    });
    const data = await handleResponse(res);
    els.outExpenses.textContent = JSON.stringify(data, null, 2);
    log('Added expense');
  }

  async function getBalances() {
    const gid = getGroupId();
    const res = await fetch(url(`/api/groups/${encodeURIComponent(gid)}/balances`));
    const data = await handleResponse(res);
    els.outBalances.textContent = JSON.stringify(data, null, 2);
    log('Fetched balances');
  }

  async function getSettlements() {
    const gid = getGroupId();
    const res = await fetch(url(`/api/groups/${encodeURIComponent(gid)}/settlements`));
    const data = await handleResponse(res);
    els.outSettlements.textContent = JSON.stringify(data, null, 2);
    log('Fetched settlements');
  }

  async function postSettlements() {
    const gid = getGroupId();
    const payments = JSON.parse(els.payments.value || '[]').map(p => ({ ...p, amount: p.amount != null ? p.amount : (p.amountCents ? (p.amountCents/100) : 0) }));
    const payload = { payments };
    const res = await fetch(url(`/api/groups/${encodeURIComponent(gid)}/settlements`), {
      method: 'POST',
      headers: headers(true),
      body: JSON.stringify(payload)
    });
    const data = await handleResponse(res);
    els.outSettlements.textContent = JSON.stringify(data, null, 2);
    log('Applied settlements');
  }

  function wire() {
    // on load, ensure URL has a groupId default if missing
    const gidFromUrl = new URLSearchParams(window.location.search).get('groupId');
    if (!gidFromUrl) setQueryParam('groupId', 'g1');
    updateEndpointPreviews();

    // inline endpoint editor sync
    if (els.epGroupId) {
      els.epGroupId.addEventListener('input', () => {
        setQueryParam('groupId', els.epGroupId.value);
        updateEndpointPreviews();
      });
    }

    if (els.epSetGroupId) {
      els.epSetGroupId.addEventListener('input', () => {
        setQueryParam('groupId', els.epSetGroupId.value);
        updateEndpointPreviews();
      });
    }

    els.btnLoadSample.addEventListener('click', () => wrap(loadSample));
    els.btnGetGroup.addEventListener('click', () => wrap(getGroup));
    els.btnListExpenses.addEventListener('click', () => wrap(listExpenses));
    els.btnAddExpense.addEventListener('click', () => wrap(addExpense));
    els.btnGetBalances.addEventListener('click', () => wrap(getBalances));
    els.btnGetSettlements.addEventListener('click', () => wrap(getSettlements));
    els.btnPostSettlements.addEventListener('click', () => wrap(postSettlements));
  }

  async function wrap(fn) {
    try {
      await fn();
    } catch (err) {
      log(`Error: ${err.message}`);
    }
  }

  // init
  wire();
})();


