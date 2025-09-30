       (function(){
      // --- Storage & account ---
      const STORAGE_KEY = 'atm_account_v3';
      const defaultAccount = { id: 'ACCT-0001', holder: 'Guest', balance: 5000, pin: '1234', tx: [] };

      function safeParse(json){ try{ return JSON.parse(json); }catch(e){ return null; } }
      function loadAccount(){ try{ const raw = localStorage.getItem(STORAGE_KEY); return raw ? (safeParse(raw) || structuredClone(defaultAccount)) : structuredClone(defaultAccount); }catch(e){ console.error(e); return structuredClone(defaultAccount);} }
      function saveAccount(acc){ try{ localStorage.setItem(STORAGE_KEY, JSON.stringify(acc)); }catch(e){ console.error('Save failed', e); } }

      let account = loadAccount();
      let loggedIn = false;

      // --- UI refs ---
      const holderEl = document.getElementById('holder');
      const acctIdEl = document.getElementById('acctId');
      const balanceEl = document.getElementById('balance');
      const statusEl = document.getElementById('status');
      const logEl = document.getElementById('log');

      const insertCardBtn = document.getElementById('insertCard');
      const btnLogout = document.getElementById('btnLogout');
      const btnChangePin = document.getElementById('btnChangePin');
      const btnCheckBalance = document.getElementById('btnCheckBalance');
      const btnToken = document.getElementById('btnToken');
      const downloadLogBtn = document.getElementById('downloadLog');
      const resetBtn = document.getElementById('resetBtn');

      const confirmWithdraw = document.getElementById('confirmWithdraw');
      const confirmDeposit = document.getElementById('confirmDeposit');
      const quick100 = document.getElementById('quick100');
      const quick500 = document.getElementById('quick500');
      const quick1000 = document.getElementById('quick1000');

      const amountDisplay = document.getElementById('amountDisplay');
      const numpad = document.getElementById('numpad');

      // Modals
      const loginModal = document.getElementById('loginModal');
      const btnLogin = document.getElementById('btnLogin');
      const btnUseGuest = document.getElementById('btnUseGuest');
      const btnCloseLogin = document.getElementById('btnCloseLogin');
      const loginPin = document.getElementById('loginPin');
      const loginAcct = document.getElementById('loginAcct');

      const denomModal = document.getElementById('denomModal');
      const denomContent = document.getElementById('denomContent');
      const denomClose = document.getElementById('denomClose');

      const tokenModal = document.getElementById('tokenModal');
      const tokenContent = document.getElementById('tokenContent');
      const printToken = document.getElementById('printToken');
      const closeToken = document.getElementById('closeToken');

      const changePinModal = document.getElementById('changePinModal');
      const curPin = document.getElementById('curPin');
      const newPin = document.getElementById('newPin');
      const confirmNewPin = document.getElementById('confirmNewPin');
      const savePinBtn = document.getElementById('savePinBtn');
      const cancelPinBtn = document.getElementById('cancelPinBtn');

      // --- Helpers ---
      function fmt(n){ return '৳ ' + Number(n).toLocaleString(); }
      function formatNumberForDisplay(n){ return Number(n).toLocaleString(); }

      function refreshUI(){ holderEl.textContent = account.holder; acctIdEl.textContent = account.id; balanceEl.textContent = fmt(account.balance); renderLog(); saveAccount(account); }
      function renderLog(){ if(!account.tx || account.tx.length===0){ logEl.innerHTML = '<div class="muted">No transactions yet.</div>'; return; } logEl.innerHTML = account.tx.slice().reverse().map(t => `<div class="txn"><div>${t.type} — ${t.when}</div><div>${fmt(t.amount)}</div></div>`).join(''); }

      function recordTx(type, amount){ const when = new Date().toLocaleString(); account.tx.push({type, amount, when}); saveAccount(account); refreshUI(); }

      // Denominations
      const DENOMS = [1000,500,100,50,20,10,5,1];
      function makeDenominations(amount){ let r = amount; const out = {}; for(const d of DENOMS){ if(r>=d){ out[d] = Math.floor(r/d); r -= out[d]*d; } } return out; }

      // Modal helpers
      function openModal(el){ el.style.display = 'flex'; }
      function closeModal(el){ el.style.display = 'none'; }

      // Login / access control
      function setAccess(enabled){ loggedIn = !!enabled; const list = [confirmWithdraw, confirmDeposit, quick100, quick500, quick1000, btnCheckBalance, btnToken, btnChangePin, downloadLogBtn]; list.forEach(b=> b.disabled = !enabled); if(enabled){ statusEl.textContent = 'Ready'; } else { statusEl.textContent = 'Locked — insert card / login'; } }

      // Start with login modal closed but controls disabled
      setAccess(false);
      refreshUI();

      // Insert Guest Card — auto-login
      insertCardBtn.addEventListener('click', ()=>{
        // ensure account exists
        account = loadAccount();
        // default guest login
        openModal(loginModal);
        loginPin.value = '';
        loginAcct.value = account.id || '';
      });

      btnUseGuest.addEventListener('click', ()=>{
        account = loadAccount();
        // auto-login as stored account (or default)
        closeModal(loginModal);
        setAccess(true);
        statusEl.textContent = 'Logged in as ' + account.holder;
        refreshUI();
      });

      btnLogin.addEventListener('click', ()=>{
        const pin = String(loginPin.value || '').trim();
        const acct = (loginAcct.value || '').trim();
        if(!/^\d{4}$/.test(pin)){ alert('PIN must be 4 digits'); return; }
        // load account and check PIN
        const stored = loadAccount();
        if(acct && acct !== stored.id){ alert('Account ID not found in this demo (only local storage single account supported). Use Guest or leave blank.'); return; }
        if(pin !== String(stored.pin)){ alert('Incorrect PIN'); return; }
        account = stored; closeModal(loginModal); setAccess(true); statusEl.textContent = 'Logged in as ' + account.holder; refreshUI();
      });

      btnCloseLogin.addEventListener('click', ()=>{ closeModal(loginModal); });

      // Logout
      btnLogout.addEventListener('click', ()=>{
        if(!loggedIn){ alert('Not logged in'); return; }
        if(!confirm('Eject card and logout?')) return;
        setAccess(false); closeModal(loginModal); refreshUI();
      });

      // Numpad behavior
      let amountStr = '0';
      function updateAmountDisplay(){ const n = Number(amountStr || 0); amountDisplay.textContent = fmt(n); }
      function setAmountTo(val){ amountStr = String(Math.max(0, Math.floor(Number(val) || 0))); updateAmountDisplay(); }
      function addDigit(d){ if(amountStr === '0') amountStr = d; else amountStr += d; if(amountStr.length>12) amountStr = amountStr.slice(0,12); updateAmountDisplay(); }
      function delDigit(){ amountStr = amountStr.slice(0,-1) || '0'; updateAmountDisplay(); }
      function clearAmount(){ amountStr = '0'; updateAmountDisplay(); }

      numpad.addEventListener('click', e=>{ if(!e.target.classList.contains('key')) return; const v = e.target.textContent.trim(); if(v === 'CLR') clearAmount(); else if(v === 'DEL') delDigit(); else addDigit(v); });

      quick100.addEventListener('click', ()=> setAmountTo(100));
      quick500.addEventListener('click', ()=> setAmountTo(500));
      quick1000.addEventListener('click', ()=> setAmountTo(1000));

      // Withdraw
      confirmWithdraw.addEventListener('click', ()=>{
        if(!loggedIn){ alert('Please insert card / login first'); return; }
        const amt = Math.max(0, Math.floor(Number(amountStr) || 0));
        if(amt <= 0){ alert('Enter an amount greater than 0'); return; }
        if(amt > account.balance){ alert('Insufficient funds'); return; }
        // perform
        account.balance = Math.max(0, account.balance - amt);
        recordTx('Withdrawal', amt);
        // show denominations
        const denom = makeDenominations(amt);
        let text = `You withdrew ${fmt(amt)}\n\nDenominations:\n`;
        for(const d of Object.keys(denom)) text += `${d} x ${denom[d]}\n`;
        denomContent.textContent = text;
        openModal(denomModal);
        clearAmount();
      });

      denomClose.addEventListener('click', ()=> closeModal(denomModal));

      // Deposit
      confirmDeposit.addEventListener('click', ()=>{
        if(!loggedIn){ alert('Please insert card / login first'); return; }
        const amt = Math.max(0, Math.floor(Number(amountStr) || 0));
        if(amt <= 0){ alert('Enter an amount greater than 0'); return; }
        account.balance += amt;
        recordTx('Deposit', amt);
        alert('Deposit successful');
        clearAmount();
      });

      // Check Balance
      btnCheckBalance.addEventListener('click', ()=>{
        if(!loggedIn){ alert('Please login first'); return; }
        alert(`Available balance: ${fmt(account.balance)}`);
      });

      // Balance Token
      btnToken.addEventListener('click', ()=>{
        if(!loggedIn){ alert('Please login first'); return; }
        const token = Math.floor(1000 + Math.random()*9000);
        const when = new Date().toLocaleString();
        tokenContent.innerHTML = `<div><strong>Token:</strong> ${token}</div><div><strong>Account:</strong> ${account.holder} (${account.id})</div><div><strong>Balance:</strong> ${fmt(account.balance)}</div><div class="muted">Issued: ${when}</div>`;
        openModal(tokenModal);

        // optionally record token issuance as transaction-like entry
        account.tx.push({type:'Token', amount:0, when}); saveAccount(account); refreshUI();
      });

      printToken.addEventListener('click', ()=>{
        // open printable window with token content
        const w = window.open('', '_blank');
        if(!w) { alert('Popup blocked. Please allow popups to print/save token.'); return; }
        w.document.write(`<pre style="font-size:16px">${tokenContent.innerText}</pre>`);
        w.document.close();
        w.print();
      });
      closeToken.addEventListener('click', ()=> closeModal(tokenModal));

      // Change PIN
      btnChangePin.addEventListener('click', ()=>{
        if(!loggedIn){ alert('Please login first'); return; }
        curPin.value = ''; newPin.value = ''; confirmNewPin.value = ''; openModal(changePinModal);
      });
      cancelPinBtn.addEventListener('click', ()=> closeModal(changePinModal));
      savePinBtn.addEventListener('click', ()=>{
        const a = String(curPin.value||'').trim(); const b = String(newPin.value||'').trim(); const c = String(confirmNewPin.value||'').trim();
        if(!/^\d{4}$/.test(a) || !/^\d{4}$/.test(b)){ alert('PINs must be 4 digits'); return; }
        if(a !== String(account.pin)){ alert('Current PIN incorrect'); return; }
        if(b !== c){ alert('New PIN and confirmation do not match'); return; }
        account.pin = b; saveAccount(account); closeModal(changePinModal); alert('PIN changed successfully');
      });

      // Download log
      downloadLogBtn.addEventListener('click', ()=>{
        if(!loggedIn){ alert('Please login first'); return; }
        const blob = new Blob([JSON.stringify(account.tx, null, 2)], {type:'application/json'});
        const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href=url; a.download = `${account.id}_transactions.json`; a.click(); URL.revokeObjectURL(url);
      });

      // Reset account
      resetBtn.addEventListener('click', ()=>{
        if(!confirm('Reset account to default state? This will clear history and reset PIN to 1234.')) return;
        account = structuredClone(defaultAccount);
        saveAccount(account); setAccess(false); refreshUI(); alert('Account reset. You can now insert card (guest) to login.');
      });

      // Disable/enable action buttons depending on loggedIn state updated when login occurs
      // For convenience, when logged in show controls enabled
      const enableWhenReady = () => { const list = [confirmWithdraw, confirmDeposit, quick100, quick500, quick1000, btnCheckBalance, btnToken, btnChangePin, downloadLogBtn]; list.forEach(b => b.disabled = !loggedIn); };

      // Ensure UI updates when access changes
      const origSetAccess = setAccess;
      setAccess = function(enabled){ origSetAccess(enabled); enableWhenReady(); };

      // Final initialization
      updateAmountDisplay();
      // If an account was already in storage and you want to auto-login, uncomment the next lines (disabled by default)
      // account = loadAccount(); setAccess(true); refreshUI();

      // expose error to console if something fails
      window.addEventListener('error', e => { console.error('Runtime error', e); });

    })();