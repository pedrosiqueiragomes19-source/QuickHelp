// QuickHelp client-side store & page handlers (replaces PHP + MySQL for static hosting)
(function () {
  const STORAGE_KEYS = {
    users: 'qh_users',
    session: 'qh_session',
    messages: 'qh_messages',
    contacts: 'qh_contacts',
    addresses: 'qh_addresses',
    sos: 'qh_sos',
    seeded: 'qh_seeded_v1'
  };

  function readJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function writeJSON(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  function seedIfNeeded() {
    if (localStorage.getItem(STORAGE_KEYS.seeded)) return;

    const demoUsers = [
      { id: 1, name: 'Ana Silva', email: 'cliente@quickhelp.com', password: '123456', rule: 'user' },
      { id: 2, name: 'Pedro Siqueira', email: 'admin@quickhelp.com', password: '123456', rule: 'backoffice' },
      { id: 3, name: 'Carlos Souza', email: 'carlos@quickhelp.com', password: '123456', rule: 'user' }
    ];

    const demoMessages = [
      { id: 1, name: 'Mariana Costa', email: 'mariana@email.com', message: 'Gostaria de saber mais sobre o atendimento 24h.', date: '2026-12-10T14:30:00' },
      { id: 2, name: 'Lucas Oliveira', email: 'lucas@email.com', message: 'Ótimo serviço, entrega super rápida!', date: '2026-12-11T09:15:00' }
    ];

    const demoContacts = [
      { id: 1, userId: 1, name: 'Maria Silva', phone: '(11) 98888-7777' }
    ];

    const demoAddresses = [
      { id: 1, userId: 1, state: 'SP', city: 'São Paulo', neighborhood: 'Aurora', street: 'Av. das Acácias', number: '742', complement: '12º andar' },
      { id: 2, userId: 1, state: 'SP', city: 'São Paulo', neighborhood: 'Centro', street: 'Rua Direita', number: '100', complement: '' },
      { id: 3, userId: 3, state: 'SP', city: 'Santo André', neighborhood: 'Jardim', street: 'Rua das Figueiras', number: '45', complement: '' },
      { id: 4, userId: 3, state: 'SP', city: 'Mauá', neighborhood: 'Vila Bocaina', street: 'Av. Barão de Mauá', number: '320', complement: '' }
    ];

    const demoSos = [
      { id: 1, userId: 1, date: '10/12/2026 18:40' },
      { id: 2, userId: 1, date: '11/12/2026 21:10' },
      { id: 3, userId: 3, date: '12/12/2026 08:05' }
    ];

    writeJSON(STORAGE_KEYS.users, demoUsers);
    writeJSON(STORAGE_KEYS.messages, demoMessages);
    writeJSON(STORAGE_KEYS.contacts, demoContacts);
    writeJSON(STORAGE_KEYS.addresses, demoAddresses);
    writeJSON(STORAGE_KEYS.sos, demoSos);
    localStorage.setItem(STORAGE_KEYS.seeded, '1');
  }

  seedIfNeeded();

  function getSession() {
    return readJSON(STORAGE_KEYS.session, null);
  }

  function setSession(user) {
    writeJSON(STORAGE_KEYS.session, user);
  }

  function clearSession() {
    localStorage.removeItem(STORAGE_KEYS.session);
  }

  function requireAuth() {
    const session = getSession();
    if (!session) {
      window.location.href = 'login.html';
      return null;
    }
    return session;
  }

  function populateUserHeader(session) {
    if (!session) return;
    const avatarEl = document.getElementById('user-avatar');
    const nameEl = document.getElementById('user-name');
    if (avatarEl) avatarEl.textContent = (session.name || 'U').charAt(0).toUpperCase();
    if (nameEl) nameEl.textContent = session.name || 'Usuário';

    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', function () {
        clearSession();
      });
    }
  }

  function escapeHTML(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatDateBR(iso) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    const pad = (n) => String(n).padStart(2, '0');
    return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function initHome() {
    const form = document.getElementById('contact-form');
    const feedback = document.getElementById('contact-feedback');
    if (!form) return;

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      const name = document.getElementById('name').value.trim();
      const email = document.getElementById('email').value.trim();
      const message = document.getElementById('message').value.trim();

      if (!name || !email || !message) {
        feedback.innerHTML = "<p style='color: var(--main-color)'>Preencha todos os campos!</p>";
        return;
      }

      const messages = readJSON(STORAGE_KEYS.messages, []);
      messages.push({
        id: Date.now(),
        name,
        email,
        message,
        date: new Date().toISOString()
      });
      writeJSON(STORAGE_KEYS.messages, messages);
      form.reset();
      feedback.innerHTML = "<p style='color: #16a34a'>Mensagem enviada com sucesso!</p>";
    });
  }

  function initLogin() {
    const form = document.getElementById('login-form');
    const feedback = document.getElementById('login-feedback');
    if (!form) return;

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      const email = document.getElementById('email').value.trim();
      const password = document.getElementById('password').value;

      if (!email || !password) {
        feedback.innerHTML = "<p style='color: var(--main-color)'>Preencha todos os campos!</p>";
        return;
      }

      const users = readJSON(STORAGE_KEYS.users, []);
      const user = users.find((u) => u.email.toLowerCase() === email.toLowerCase() && u.password === password);

      if (!user) {
        feedback.innerHTML = "<p style='color: var(--main-color)'>Email ou senha incorretos!</p>";
        return;
      }

      setSession({ id: user.id, name: user.name, email: user.email, rule: user.rule });
      if (user.rule === 'backoffice') {
        window.location.href = 'dashboard.html';
      } else {
        window.location.href = 'usuario.html';
      }
    });
  }

  function initRegister(rule) {
    const form = document.getElementById('register-form');
    const feedback = document.getElementById('register-feedback');
    if (!form) return;

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      const name = document.getElementById('name').value.trim();
      const email = document.getElementById('email').value.trim();
      const password = document.getElementById('password').value;
      const cpassword = document.getElementById('cpassword').value;

      if (!name || !email || !password || !cpassword) {
        feedback.innerHTML = "<p style='color: var(--main-color)'>Preencha todos os campos!</p>";
        return;
      }
      if (password !== cpassword) {
        feedback.innerHTML = "<p style='color: var(--main-color)'>As senhas não coincidem!</p>";
        return;
      }

      const users = readJSON(STORAGE_KEYS.users, []);
      if (users.some((u) => u.email.toLowerCase() === email.toLowerCase())) {
        feedback.innerHTML = "<p style='color: var(--main-color)'>Este e-mail já está cadastrado!</p>";
        return;
      }

      users.push({ id: Date.now(), name, email, password, rule });
      writeJSON(STORAGE_KEYS.users, users);
      alert('Cadastro realizado com sucesso!');
      window.location.href = 'login.html';
    });
  }

  function initUsuario() {
    const session = requireAuth();
    if (!session) return;
    populateUserHeader(session);

    const sosListEl = document.getElementById('sos-list');
    const sosForm = document.getElementById('sos-form');

    function renderSos() {
      const allSos = readJSON(STORAGE_KEYS.sos, []);
      const userSos = allSos.filter((s) => s.userId === session.id);
      if (userSos.length > 0) {
        const items = userSos.map((s) => `<li>SOS acionado em: ${escapeHTML(s.date)}</li>`).join('');
        sosListEl.innerHTML = `<div style='display:flex; gap:10px; flex-direction:column'><p class='subtitle'>Contatos de Emergência Acionados</p><ul>${items}</ul></div>`;
      } else {
        sosListEl.innerHTML = '<p>Nenhum SOS acionado recentemente.</p>';
      }
    }

    renderSos();

    if (sosForm) {
      sosForm.addEventListener('submit', function (e) {
        e.preventDefault();
        const allSos = readJSON(STORAGE_KEYS.sos, []);
        allSos.push({
          id: Date.now(),
          userId: session.id,
          date: formatDateBR(new Date().toISOString())
        });
        writeJSON(STORAGE_KEYS.sos, allSos);
        alert('Emergência acionada! A ajuda está a caminho.');
        renderSos();
      });
    }
  }

  function initInformacoes() {
    const session = requireAuth();
    if (!session) return;
    populateUserHeader(session);

    const contactsEl = document.getElementById('contacts-list');
    const addressesEl = document.getElementById('addresses-list');

    const contacts = readJSON(STORAGE_KEYS.contacts, []).filter((c) => c.userId === session.id);
    if (contactsEl) {
      contactsEl.innerHTML = contacts.map((c) => `
        <div class='contact-item'>
          <p><b>Nome:</b> ${escapeHTML(c.name)}</p>
          <p><b>Telefone:</b> ${escapeHTML(c.phone)}</p>
        </div>
      `).join('');
    }

    const addresses = readJSON(STORAGE_KEYS.addresses, []).filter((a) => a.userId === session.id);
    if (addressesEl) {
      addressesEl.innerHTML = addresses.map((a) => `
        <div class='contact-item'>
          <p><b>Estado:</b> ${escapeHTML(a.state)}</p>
          <p><b>Cidade:</b> ${escapeHTML(a.city)}</p>
          <p><b>Bairro:</b> ${escapeHTML(a.neighborhood)}</p>
          <p><b>Rua:</b> ${escapeHTML(a.street)}</p>
          <p><b>Número:</b> ${escapeHTML(a.number)}</p>
          <p><b>Complemento:</b> ${escapeHTML(a.complement)}</p>
        </div>
      `).join('');
    }
  }

  function initAdicionarContato() {
    const session = requireAuth();
    if (!session) return;
    populateUserHeader(session);

    const form = document.getElementById('contact-add-form');
    const feedback = document.getElementById('contact-add-feedback');
    if (!form) return;

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      const name = document.getElementById('name').value.trim();
      const phone = document.getElementById('phone').value.trim();

      if (!name || !phone) {
        feedback.innerHTML = "<p style='color: var(--main-color)'>Preencha todos os campos!</p>";
        return;
      }

      const contacts = readJSON(STORAGE_KEYS.contacts, []);
      contacts.push({ id: Date.now(), userId: session.id, name, phone });
      writeJSON(STORAGE_KEYS.contacts, contacts);
      window.location.href = 'informacoes.html';
    });
  }

  function initAdicionarEndereco() {
    const session = requireAuth();
    if (!session) return;
    populateUserHeader(session);

    const form = document.getElementById('address-add-form');
    const feedback = document.getElementById('address-add-feedback');
    if (!form) return;

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      const state = document.getElementById('state').value.trim();
      const city = document.getElementById('city').value.trim();
      const neighborhood = document.getElementById('neighborhood').value.trim();
      const street = document.getElementById('street').value.trim();
      const number = document.getElementById('number').value.trim();
      const complement = document.getElementById('complement').value.trim();

      if (!city || !state || !number || !street || !neighborhood) {
        feedback.innerHTML = "<p style='color: var(--main-color)'>Preencha todos os campos!</p>";
        return;
      }

      const addresses = readJSON(STORAGE_KEYS.addresses, []);
      addresses.push({ id: Date.now(), userId: session.id, state, city, neighborhood, street, number, complement });
      writeJSON(STORAGE_KEYS.addresses, addresses);
      window.location.href = 'informacoes.html';
    });
  }

  function initDashboard() {
    const session = requireAuth();
    if (!session) return;
    populateUserHeader(session);

    // Messages
    const messagesEl = document.getElementById('messages-list');
    function renderMessages() {
      const messages = readJSON(STORAGE_KEYS.messages, []).slice().reverse().slice(0, 5);
      if (messages.length === 0) {
        messagesEl.innerHTML = 'Nenhuma mensagem recente.';
        return;
      }
      messagesEl.innerHTML = messages.map((m) => `
        <div class="mensagem-item">
          <div class="mensagem-user">${escapeHTML(m.name)}</div>
          <div class="mensagem-text">${escapeHTML(m.message)}</div>
          <div class="mensagem-date">${escapeHTML(formatDateBR(m.date))}</div>
          <button type="button" class="delete-btn" data-id="${m.id}">Excluir</button>
        </div>
      `).join('');

      messagesEl.querySelectorAll('.delete-btn').forEach((btn) => {
        btn.addEventListener('click', function () {
          const id = Number(btn.getAttribute('data-id'));
          const updated = readJSON(STORAGE_KEYS.messages, []).filter((m) => m.id !== id);
          writeJSON(STORAGE_KEYS.messages, updated);
          alert('Mensagem excluída com sucesso!');
          renderMessages();
        });
      });
    }
    if (messagesEl) renderMessages();

    // Location chart
    const locationCanvas = document.getElementById('locationChart');
    if (locationCanvas && typeof Chart !== 'undefined') {
      const addresses = readJSON(STORAGE_KEYS.addresses, []);
      const cityCounts = {};
      addresses.forEach((a) => {
        if (a.city) cityCounts[a.city] = (cityCounts[a.city] || 0) + 1;
      });

      const cores = [
        'rgba(124,58,237,0.8)',
        'rgba(168,85,247,0.8)',
        'rgba(196,181,253,0.8)',
        'rgba(59,130,246,0.8)'
      ];
      const positions = [
        { x: 50, y: 50 },
        { x: 25, y: 75 },
        { x: 75, y: 25 },
        { x: 35, y: 30 }
      ];

      const datasets = Object.entries(cityCounts).map(([city, total], index) => {
        const pos = positions[index % positions.length];
        return {
          label: city,
          data: [{ x: pos.x, y: pos.y, r: Math.max(10, total * 20) }],
          backgroundColor: cores[index % cores.length]
        };
      });

      new Chart(locationCanvas.getContext('2d'), {
        type: 'bubble',
        data: { datasets },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          scales: { x: { display: false, min: 0, max: 100 }, y: { display: false, min: 0, max: 100 } },
          plugins: {
            legend: {
              display: true,
              position: 'bottom',
              labels: { usePointStyle: true, padding: 15, color: '#64748b' }
            },
            tooltip: {
              callbacks: {
                label: (context) => `${context.dataset.label}: ${Math.round(context.raw.r / 20)} registros`
              }
            }
          }
        }
      });
    }

    // Reincidencia
    const reincidenciaEl = document.getElementById('reincidencia-list');
    if (reincidenciaEl) {
      const users = readJSON(STORAGE_KEYS.users, []);
      const sos = readJSON(STORAGE_KEYS.sos, []);
      const counts = users.map((u) => ({
        name: u.name,
        total: sos.filter((s) => s.userId === u.id).length
      }))
        .filter((item) => item.total > 0)
        .sort((a, b) => b.total - a.total)
        .slice(0, 5);

      reincidenciaEl.innerHTML = counts.map((item) => `
        <div class="user-item">
          <div class="user-avatar">${escapeHTML(item.name.charAt(0).toUpperCase())}</div>
          <div class="user-name">${escapeHTML(item.name)}</div>
          <div class="user-count">${item.total}</div>
        </div>
      `).join('');
    }
  }

  window.QuickHelpApp = {
    initHome,
    initLogin,
    initRegister,
    initUsuario,
    initInformacoes,
    initAdicionarContato,
    initAdicionarEndereco,
    initDashboard
  };
})();
