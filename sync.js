// Login + sincronização do Planner 2027 com o Supabase.
// O app original (script#app) fala com window.claude.use('artifact').publish(doc);
// aqui imitamos essa interface e guardamos o estado (JSON) na tabela public.planner.
(function () {
  'use strict';
  const CFG = window.PLANNER_CONFIG || {};
  const gate = document.getElementById('gate');
  const stateEl = document.getElementById('state');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let version = null, synced = 0, started = false, online = false, email = '';
  const localUpdated = () => { try { return (JSON.parse(localStorage.getItem('planner27')) || {}).updated || 0 } catch (_) { return 0 } };

  if (!CFG.url || !CFG.key || !window.supabase) { stateEl.textContent = '{}'; window.claude = undefined; startApp(); return; }
  const sb = window.supabase.createClient(CFG.url, CFG.key, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'p27auth', detectSessionInUrl: true } });


  function extract(doc) {
    const a = doc.indexOf('id="state">') + 11, b = doc.indexOf('</script>', a);
    return JSON.parse(doc.slice(a, b));
  }
  const art = {
    publish: async doc => {
      const data = extract(doc);
      const { data: v, error } = await sb.rpc('save_planner', { p_data: data, p_version: version || 0 });
      if (error) { if (/conflict/i.test(error.message || '')) throw { code: 'conflict' }; throw error; }
      version = v; synced = data.updated || 0;
    }
  };

  function startApp() {
    if (started) return; started = true;
    const s = document.createElement('script');
    s.textContent = document.getElementById('app').textContent;
    document.body.appendChild(s);
  }

  async function boot(session) {
    gate.hidden = true; email = session?.user?.email || '';
    try {
      const { data, error } = await sb.from('planner').select('data,version').maybeSingle();
      if (error) throw error;
      if (data) { stateEl.textContent = JSON.stringify(data.data).replace(/</g, '\\u003c'); version = data.version; synced = data.data.updated || 0; }
      else { stateEl.textContent = '{}'; version = 0; }
      online = true;
      window.claude = { use: n => Promise.resolve(n === 'artifact' ? art : null) };
    } catch (e) {
      // sem internet: abre com o que está salvo no aparelho
      stateEl.textContent = '{}'; online = false; window.claude = undefined;
    }
    startApp();
  }

  // ao voltar para o app: se o banco tem coisa nova (outro aparelho ou o Claude), recarrega
  document.addEventListener('visibilitychange', async () => {
    if (document.hidden || !started) return;
    const a = document.activeElement; if (a && a.matches && a.matches('textarea,input')) return;
    if (!online) { if (navigator.onLine) location.reload(); return; }
    try {
      const { data } = await sb.from('planner').select('version').maybeSingle();
      if (data && data.version > (version || 0) && localUpdated() <= synced) location.reload();
    } catch (_) {}
  });

  // tocar no "salvo ✓" mostra a conta e o botão sair
  document.addEventListener('click', e => {
    const old = document.querySelector('.acct');
    if (old && !e.target.closest('.acct')) old.remove();
    if (!e.target.closest('#st') || old) return;
    const d = document.createElement('div'); d.className = 'acct';
    d.innerHTML = `${online ? 'Sincronizando com a conta' : 'Sem internet: salvando só neste aparelho'}<br><b>${esc(email)}</b><br><button type="button">Sair</button>`;
    d.querySelector('button').onclick = async () => { await sb.auth.signOut(); try { localStorage.removeItem('planner27') } catch (_) {} location.reload(); };
    document.body.appendChild(d);
  });

  function showGate(mode) {
    const novo = mode === 'signup';
    gate.innerHTML = `<form class="gcard" novalidate>
      <h1>Planner <em>2027</em></h1>
      <p>${novo ? 'Crie sua conta. Ela guarda o planner e deixa celular e computador iguaizinhos.' : 'Entre na sua conta para abrir o planner.'}</p>
      <label><span>E-mail</span><input name="e" type="email" autocomplete="email" inputmode="email" required></label>
      <label><span>Senha${novo ? ' (mínimo 6 letras ou números)' : ''}</span><input name="p" type="password" autocomplete="${novo ? 'new-password' : 'current-password'}" required minlength="6"></label>
      <button class="btn" type="submit">${novo ? 'Criar conta' : 'Entrar'}</button>
      <p class="err" role="alert"></p>
      <button class="sw" type="button">${novo ? 'Já tenho conta: entrar' : 'Primeira vez? Criar conta'}</button>
      <div class="checker"></div></form>`;
    gate.hidden = false;
    const f = gate.querySelector('form'), err = f.querySelector('.err'), btn = f.querySelector('.btn');
    f.querySelector('.sw').onclick = () => showGate(novo ? 'login' : 'signup');
    f.onsubmit = async ev => {
      ev.preventDefault(); err.textContent = '';
      const em = f.e.value.trim(), pw = f.p.value;
      if (!em || pw.length < 6) { err.textContent = 'Preencha o e-mail e uma senha com pelo menos 6 caracteres.'; return; }
      btn.disabled = true; btn.textContent = 'um segundinho…';
      const r = novo ? await sb.auth.signUp({ email: em, password: pw, options: { emailRedirectTo: location.origin + location.pathname } })
                     : await sb.auth.signInWithPassword({ email: em, password: pw });
      btn.disabled = false; btn.textContent = novo ? 'Criar conta' : 'Entrar';
      if (r.error) {
        const m = r.error.message || '';
        err.textContent = /invalid login/i.test(m) ? 'E-mail ou senha errados.' : /registered|exists/i.test(m) ? 'Esse e-mail já tem conta. Toque em "entrar".' : /not confirmed/i.test(m) ? 'Falta confirmar o e-mail: abra o link que chegou na sua caixa de entrada.' : /signups? not allowed|disabled/i.test(m) ? 'Novas contas estão fechadas.' : 'Não deu certo: ' + m;
        return;
      }
      if (r.data.session) boot(r.data.session);
      else err.textContent = 'Conta criada! Abra o e-mail de confirmação que chegou e depois volte aqui para entrar.';
    };
  }

  sb.auth.getSession().then(({ data: { session } }) => {
    if (session) boot(session);
    else {
      // sem conta conectada: se nunca entrou neste aparelho, mostra o login
      showGate('login');
    }
  });

  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
