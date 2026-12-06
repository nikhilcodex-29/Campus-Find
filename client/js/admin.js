const API_URL = 'https://campus-find-1-7y4r.onrender.com0/api';

const token =
  localStorage.getItem('campusFindToken') ||
  localStorage.getItem('token') ||
  localStorage.getItem('authToken') ||
  localStorage.getItem('accessToken');

const elements = {
  message: document.getElementById('adminMessage'),
  total: document.getElementById('totalCount'),
  pending: document.getElementById('pendingCount'),
  approved: document.getElementById('approvedCount'),
  resolved: document.getElementById('resolvedCount'),
  pendingItems: document.getElementById('pendingItems'),
  claimItems: document.getElementById('claimItems'),
  refresh: document.getElementById('refreshButton'),
  logout: document.getElementById('logoutButton')
};

function showMessage(message, type = 'info') {
  if (!elements.message) return;

  elements.message.textContent = message;
  elements.message.className = `admin-message ${type}`;
}

function escapeHTML(value = '') {
  return String(value).replace(/[&<>"']/g, character => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  })[character]);
}

async function apiRequest(endpoint, options = {}) {
  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...options.headers
    }
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || 'Request failed');
  }

  return result;
}

function getArray(result) {
  if (Array.isArray(result)) return result;
  if (Array.isArray(result.data)) return result.data;
  if (Array.isArray(result.items)) return result.items;
  return [];
}

function renderStats(items) {
  if (elements.total) {
    elements.total.textContent = items.length;
  }

  if (elements.pending) {
    elements.pending.textContent =
      items.filter(item => item.status === 'Pending').length;
  }

  if (elements.approved) {
    elements.approved.textContent =
      items.filter(item => item.status === 'Approved').length;
  }

  if (elements.resolved) {
    elements.resolved.textContent =
      items.filter(item => item.status === 'Resolved').length;
  }
}

function renderPendingItems(items) {
  if (!elements.pendingItems) return;

  if (!items.length) {
    elements.pendingItems.innerHTML =
      '<p class="empty-state">No pending reports.</p>';
    return;
  }

  elements.pendingItems.innerHTML = items.map(item => `
    <article class="admin-card">
      <div class="admin-card-content">
        <h3>${escapeHTML(item.title)}</h3>
        <p>${escapeHTML(item.description)}</p>
        <p><strong>Category:</strong> ${escapeHTML(item.category)}</p>
        <p><strong>Location:</strong> ${escapeHTML(item.location)}</p>
        <span class="status-badge">${escapeHTML(item.status)}</span>
      </div>

      <div class="admin-actions">
        <button class="approve-button"
          data-action="approve-item"
          data-id="${escapeHTML(item._id)}">
          Approve
        </button>

        <button class="reject-button"
          data-action="reject-item"
          data-id="${escapeHTML(item._id)}">
          Reject
        </button>
      </div>
    </article>
  `).join('');
}

function renderPendingClaims(claims) {
  if (!elements.claimItems) return;

  if (!claims.length) {
    elements.claimItems.innerHTML =
      '<p class="empty-state">No pending claim requests.</p>';
    return;
  }

  elements.claimItems.innerHTML = claims.map(item => `
    <article class="admin-card">
      <div class="admin-card-content">
        <h3>${escapeHTML(item.title)}</h3>

        <p><strong>Claimant:</strong>
          ${escapeHTML(item.claimedBy?.name || 'Unknown')}
        </p>

        <p><strong>Email:</strong>
          ${escapeHTML(item.claimedBy?.email || 'Not available')}
        </p>

        <p><strong>Claim message:</strong>
          ${escapeHTML(item.claimMessage || 'No message provided')}
        </p>

        <span class="status-badge">Claim Requested</span>
      </div>

      <div class="admin-actions">
        <button class="approve-button"
          data-action="approve-claim"
          data-id="${escapeHTML(item._id)}">
          Approve Claim
        </button>

        <button class="reject-button"
          data-action="reject-claim"
          data-id="${escapeHTML(item._id)}">
          Reject Claim
        </button>
      </div>
    </article>
  `).join('');
}

async function loadDashboard() {
  if (!token) {
    window.location.href = 'login.html';
    return;
  }

  try {
    showMessage('Loading admin dashboard...');

    const [pendingResult, allResult, claimsResult] =
      await Promise.all([
        apiRequest('/items/admin/pending'),
        apiRequest('/items?limit=50'),
        apiRequest('/items/admin/claims')
      ]);

    const pendingItems = getArray(pendingResult);
    const allItems = getArray(allResult);
    const pendingClaims = getArray(claimsResult);

    renderStats(allItems);
    renderPendingItems(pendingItems);
    renderPendingClaims(pendingClaims);

    showMessage('Dashboard updated successfully.', 'success');

  } catch (error) {
    console.error('Admin dashboard error:', error);
    showMessage(error.message, 'error');
  }
}

async function handleAdminAction(action, itemId) {
  try {
    let endpoint;
    let body;

    if (action === 'approve-item') {
      endpoint = `/items/admin/${itemId}/moderate`;
      body = { status: 'Approved' };
    } else if (action === 'reject-item') {
      endpoint = `/items/admin/${itemId}/moderate`;
      body = { status: 'Rejected' };
    } else if (action === 'approve-claim') {
      endpoint = `/items/admin/${itemId}/review-claim`;
      body = { decision: 'Approved' };
    } else if (action === 'reject-claim') {
      endpoint = `/items/admin/${itemId}/review-claim`;
      body = { decision: 'Rejected' };
    } else {
      return;
    }

    await apiRequest(endpoint, {
      method: 'PATCH',
      body: JSON.stringify(body)
    });

    showMessage('Action completed successfully.', 'success');
    await loadDashboard();

  } catch (error) {
    console.error('Admin action error:', error);
    showMessage(error.message, 'error');
  }
}

document.addEventListener('click', event => {
  const button = event.target.closest('[data-action]');

  if (!button) return;

  const action = button.dataset.action;
  const itemId = button.dataset.id;

  if (itemId) {
    handleAdminAction(action, itemId);
  }
});

if (elements.refresh) {
  elements.refresh.addEventListener('click', loadDashboard);
}

if (elements.logout) {
  elements.logout.addEventListener('click', () => {
    localStorage.removeItem('campusFindToken');
    localStorage.removeItem('campusFindUser');
    localStorage.removeItem('token');
    localStorage.removeItem('authToken');
    localStorage.removeItem('accessToken');

    window.location.href = 'login.html';
  });
}

loadDashboard();