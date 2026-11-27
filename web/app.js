const byId = id => document.getElementById(id);
const forms = ['guest-report-form', 'guest-follow-up-form', 'login', 'ticket-form', 'category-form', 'account-form', 'status-form', 'reply-form', 'customer-follow-up-form', 'customer-phone-form'];
let token = '';
let role = '';
let activeTicket = null;
let busy = false;

function syncGuestAction() {
  const followUp = byId('guest-action').value === 'follow-up';
  byId('guest-report-form').hidden = followUp;
  byId('guest-follow-up-form').hidden = !followUp;
}

function notice(message, error = false) {
  const box = byId('notice');
  box.textContent = message;
  box.dataset.error = String(error);
  box.hidden = !message;
}

function setSession(data) {
  token = data?.accessToken ?? '';
  role = data?.role ?? '';
  activeTicket = null;
  byId('session').hidden = !token;
  byId('role').textContent = role;
  byId('login-view').hidden = Boolean(token);
  byId('workspace').hidden = !token;
  byId('detail').hidden = true;
  byId('ticket-list').replaceChildren();
  byId('directory').hidden = role !== 'Admin' && role !== 'Staff';
  byId('staff-directory-section').hidden = role !== 'Admin';
  for (const id of ['guest-directory', 'customer-directory', 'staff-directory']) byId(id).replaceChildren();
  byId('replies').replaceChildren();
  forms.forEach(id => byId(id).reset());
  byId('guest-reference').hidden = true;
  byId('guest-action').value = 'report';
  syncGuestAction();
  byId('actions').hidden = role !== 'Admin' && role !== 'Customer';
  byId('ticket-form').hidden = role !== 'Customer';
  byId('customer-phone-form').hidden = role !== 'Customer';
  byId('category-form').hidden = role !== 'Admin';
  byId('account-form').hidden = role !== 'Admin';
  byId('status-form').hidden = role !== 'Admin' && role !== 'Staff';
  byId('reply-form').hidden = byId('status-form').hidden;
  byId('customer-follow-up-form').hidden = role !== 'Customer';
  if (!token) byId('login').elements.identifier.focus();
}

async function api(path, method = 'GET', data) {
  const headers = {};
  if (token) headers.Authorization = 'Bearer ' + token;
  if (data) headers['Content-Type'] = 'application/json';
  const response = await fetch('/api/v1' + path, {
    method, headers, body: data ? JSON.stringify(data) : undefined,
  });
  if (response.status === 204) return;
  const result = await response.json();
  if (!response.ok) {
    if (response.status === 401 && token) {
      setSession(null);
      throw new Error('Your session expired. Sign in again.');
    }
    throw new Error(Array.isArray(result.message) ? result.message.join('. ') : result.message || 'Request failed.');
  }
  return result;
}

function action(handler) {
  return async event => {
    event.preventDefault();
    if (busy) return;
    busy = true;
    const button = event.submitter ?? event.currentTarget;
    button.disabled = true;
    byId('logout').disabled = true;
    notice('');
    try {
      await handler(event.currentTarget);
    } catch (error) {
      notice(error.message, true);
    } finally {
      button.disabled = false;
      byId('logout').disabled = false;
      busy = false;
    }
  };
}

function renderDirectoryList(id, rows, emptyMessage) {
  const list = byId(id);
  list.replaceChildren();
  for (const [name, detail, deletion] of rows.length ? rows : [[emptyMessage, '']]) {
    const item = document.createElement('li');
    const text = document.createElement('div');
    text.textContent = name;
    item.append(text);
    if (detail) {
      const secondary = document.createElement('small');
      secondary.textContent = detail;
      text.append(secondary);
    }
    if (deletion) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'directory-delete';
      button.textContent = 'Delete';
      button.setAttribute('aria-label', deletion.label);
      button.onclick = action(async () => {
        if (!window.confirm(deletion.confirm)) return;
        await api(deletion.path, 'DELETE', deletion.body);
        await deletion.refresh();
        notice(deletion.success);
      });
      item.append(button);
    }
    list.append(item);
  }
}

async function loadAccountDirectory() {
  const users = await api(role === 'Admin' ? '/users' : '/users/customers');
  const customers = role === 'Admin' ? users.filter(user => user.role === 'Customer') : users;
  const accountRows = accounts => accounts.map(user => [user.fullName, user.email, {
    label: 'Delete account for ' + user.fullName,
    confirm: 'Permanently delete the account for ' + user.fullName + ' (' + user.email + ')?',
    path: '/users/' + user.userId,
    refresh: loadAccountDirectory,
    success: 'Account deleted.',
  }]);
  renderDirectoryList('customer-directory', accountRows(customers), 'No registered customers yet.');
  if (role === 'Admin') {
    renderDirectoryList('staff-directory', accountRows(users.filter(user => user.role === 'Staff')), 'No staff accounts yet.');
  }
}

async function loadDashboard() {
  await loadTickets();
  if (role === 'Admin' || role === 'Staff') await loadAccountDirectory();
}

async function loadTickets() {
  const tickets = await api('/support-tickets');
  const list = byId('ticket-list');
  list.replaceChildren();
  if (activeTicket !== null && !tickets.some(ticket => ticket.ticketId === activeTicket)) {
    activeTicket = null;
    byId('detail').hidden = true;
  }
  if (!tickets.length) list.textContent = 'No tickets yet.';
  if (role === 'Admin' || role === 'Staff') {
    const reports = new Map();
    for (const { guestPhone, userId } of tickets) {
      if (userId === null && guestPhone) reports.set(guestPhone, (reports.get(guestPhone) ?? 0) + 1);
    }
    const rows = [...reports].map(([phone, count]) => [phone, count + (count === 1 ? ' report' : ' reports'), {
      label: 'Delete guest reports for ' + phone,
      confirm: 'Permanently delete all reports for ' + phone + ', including their follow-ups and staff replies?',
      path: '/guest-reports/by-phone',
      body: { phoneNumber: phone },
      refresh: loadTickets,
      success: 'Guest reports deleted.',
    }]);
    renderDirectoryList('guest-directory', rows, 'No guest reports yet.');
  }
  for (const ticket of tickets) {
    const button = document.createElement('button');
    button.className = 'ticket-row';
    button.setAttribute('aria-pressed', String(activeTicket === ticket.ticketId));
    const title = document.createElement('span');
    title.textContent = '#' + ticket.ticketId + ' ' + ticket.subject;
    const status = document.createElement('span');
    status.className = 'badge';
    status.textContent = ticket.status;
    button.append(title, status);
    button.onclick = action(async () => {
      await openTicket(ticket.ticketId);
      for (const row of list.querySelectorAll('button')) row.setAttribute('aria-pressed', String(row === button));
    });
    list.append(button);
  }
}

async function loadCategories() {
  const categories = await api('/issue-categories');
  for (const id of ['categories', 'guest-categories']) {
    const menu = byId(id);
    const selected = menu.value;
    menu.replaceChildren(new Option(categories.length ? 'Choose a category' : 'No categories available', ''));
    for (const category of categories) menu.add(new Option(category.categoryName, category.categoryId));
    if (categories.some(category => String(category.categoryId) === selected)) menu.value = selected;
  }
}

async function openTicket(id) {
  const [ticket, replies, followUps] = await Promise.all([
    api('/support-tickets/' + id),
    api('/staff-responses?ticketId=' + id),
    api('/support-tickets/' + id + '/follow-ups'),
  ]);
  activeTicket = id;
  byId('ticket-title').textContent = ticket.subject;
  byId('ticket-reference').textContent = 'Ticket reference number: #' + ticket.ticketId;
  byId('ticket-status').textContent = ticket.status;
  byId('ticket-contact').textContent = ticket.guestPhone ? 'Guest phone: ' + ticket.guestPhone : '';
  byId('ticket-contact').hidden = !ticket.guestPhone;
  byId('ticket-description').textContent = ticket.description;
  const followUpList = byId('guest-follow-ups');
  followUpList.replaceChildren();
  for (const followUp of followUps) {
    const item = document.createElement('li');
    item.textContent = followUp.message;
    followUpList.append(item);
  }
  const hasFollowUps = followUps.length > 0;
  byId('guest-follow-ups-heading').hidden = !hasFollowUps;
  followUpList.hidden = !hasFollowUps;
  byId('status-form').elements.status.value = ticket.status;
  byId('reply-form').reset();
  byId('customer-follow-up-form').reset();
  byId('replies').replaceChildren();
  for (const reply of replies) {
    const item = document.createElement('li');
    item.textContent = reply.message;
    byId('replies').append(item);
  }
  if (!replies.length) {
    const item = document.createElement('li');
    item.textContent = 'No replies yet.';
    byId('replies').append(item);
  }
  byId('detail').hidden = false;
}

const fields = form => Object.fromEntries(new FormData(form));

byId('guest-action').onchange = syncGuestAction;
byId('guest-report-form').onsubmit = action(async form => {
  const data = fields(form);
  const report = await api('/guest-reports', 'POST', { ...data, categoryId: Number(data.categoryId) });
  form.reset();
  byId('guest-reference-number').textContent = '#' + report.ticketId;
  byId('guest-follow-up-form').elements.ticketId.value = report.ticketId;
  const confirmation = byId('guest-reference');
  confirmation.hidden = false;
  confirmation.focus();
});
byId('guest-follow-up-form').onsubmit = action(async form => {
  const data = fields(form);
  const report = await api('/guest-reports/' + Number(data.ticketId) + '/follow-ups', 'POST', {
    phoneNumber: data.phoneNumber,
    message: data.message,
  });
  form.reset();
  notice('Follow-up sent for report #' + report.ticketId + '. Current status: ' + report.status + '.');
});
byId('login').onsubmit = action(async form => {
  const { identifier, password } = fields(form);
  const value = identifier.trim();
  const credentials = value.includes('@') ? { email: value } : { phoneNumber: value };
  setSession(await api('/auth/login', 'POST', { ...credentials, password }));
  await loadDashboard();
  if (role === 'Customer') await loadCategories();
});
byId('logout').onclick = () => {
  setSession(null);
  notice('Signed out.');
  loadCategories().catch(error => notice(error.message, true));
};
byId('refresh').onclick = action(async () => {
  await loadDashboard();
  if (role === 'Customer') await loadCategories();
  if (activeTicket !== null) await openTicket(activeTicket);
});
byId('ticket-form').onsubmit = action(async form => {
  const data = fields(form);
  const ticket = await api('/support-tickets', 'POST', { ...data, categoryId: Number(data.categoryId) });
  form.reset();
  await openTicket(ticket.ticketId);
  await loadTickets();
  notice('Ticket submitted.');
});
byId('customer-phone-form').onsubmit = action(async form => {
  const saved = await api('/users/me/phone', 'PATCH', fields(form));
  form.elements.phoneNumber.value = saved.phoneNumber;
  notice('Mobile number saved. You can now sign in with it and your password.');
});
byId('category-form').onsubmit = action(async form => {
  await api('/issue-categories', 'POST', fields(form));
  form.reset();
  notice('Issue category added.');
});
byId('account-form').onsubmit = action(async form => {
  await api('/users', 'POST', fields(form));
  form.reset();
  await loadAccountDirectory();
  notice('Account created.');
});
byId('status-form').onsubmit = action(async form => {
  await api('/support-tickets/' + activeTicket, 'PATCH', fields(form));
  await openTicket(activeTicket);
  await loadTickets();
  notice('Ticket status updated.');
});
byId('customer-follow-up-form').onsubmit = action(async form => {
  await api('/support-tickets/' + activeTicket + '/follow-ups', 'POST', fields(form));
  await openTicket(activeTicket);
  notice('Follow-up sent.');
});
byId('reply-form').onsubmit = action(async form => {
  await api('/staff-responses', 'POST', { ...fields(form), ticketId: activeTicket });
  await openTicket(activeTicket);
  notice('Reply sent.');
});

loadCategories().catch(error => notice(error.message, true));
