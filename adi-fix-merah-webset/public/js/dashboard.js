// Modal helpers
function showModal(id) {
  const m = document.getElementById(id);
  if (m) m.classList.add('open');
}
function closeModal(id) {
  const m = document.getElementById(id);
  if (m) m.classList.remove('open');
}

// QR loader
function loadQR(sessionId) {
  showModal('modal-qr');
  const display = document.getElementById('qr-display');
  display.innerHTML = '<div class="qr-loading"><i class="fas fa-spinner fa-spin fa-2x"></i><p>Memuat QR...</p></div>';

  fetch(`/whatsapp/${sessionId}/qr`)
    .then(r => r.json())
    .then(data => {
      if (data.qr) {
        display.innerHTML = `<img src="${data.qr}" class="qr-display-img" alt="QR Code">`;
      } else if (data.status === 'connected') {
        display.innerHTML = '<div class="qr-loading"><i class="fas fa-check-circle fa-2x" style="color:var(--green)"></i><p>Session sudah terhubung!</p></div>';
      } else {
        display.innerHTML = '<div class="qr-loading"><i class="fas fa-clock fa-2x"></i><p>QR belum tersedia. Tunggu sebentar...</p></div>';
        setTimeout(() => loadQR(sessionId), 3000);
      }
    })
    .catch(() => {
      display.innerHTML = '<div class="qr-loading"><i class="fas fa-times-circle fa-2x" style="color:var(--red)"></i><p>Gagal memuat QR</p></div>';
    });
}

// Socket.IO real-time status
if (typeof io !== 'undefined') {
  const socket = io();
  socket.on('checker:progress', (data) => {
    console.log('Progress:', data);
  });
  socket.on('connect', () => {
    const dot = document.querySelector('.status-dot');
    if (dot) dot.className = 'status-dot connected';
  });
}

// Settings save via API
function saveSettings() {
  const settings = {
    check_delay: parseInt(document.getElementById('check_delay')?.value || 1000),
    cooldown_duration: parseInt(document.getElementById('cooldown_duration')?.value || 60000),
    max_reconnect_attempts: parseInt(document.getElementById('max_reconnect')?.value || 5),
    auto_backup: document.getElementById('auto_backup')?.checked || false
  };
  fetch('/api/settings', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(settings)
  })
  .then(r => r.json())
  .then(d => {
    if (d.success) showToast('Settings berhasil disimpan!', 'success');
    else showToast('Gagal menyimpan settings', 'error');
  })
  .catch(() => showToast('Error', 'error'));
}

// Template management
function addTemplate() {
  const name = document.getElementById('tpl-name')?.value;
  const content = document.getElementById('tpl-content')?.value;
  if (!name || !content) return showToast('Isi semua field!', 'error');
  fetch('/api/templates', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, content })
  })
  .then(r => r.json())
  .then(d => { if (d.success) location.reload(); })
  .catch(() => showToast('Gagal menambah template', 'error'));
}

function deleteTemplate(id) {
  if (!confirm('Hapus template ini?')) return;
  fetch(`/api/templates/${id}`, { method: 'DELETE' })
    .then(r => r.json())
    .then(d => { if (d.success) location.reload(); });
}

// Simple toast
function showToast(msg, type) {
  const t = document.createElement('div');
  t.className = `alert alert-${type === 'success' ? 'success' : 'error'}`;
  t.style.cssText = 'position:fixed;top:1rem;right:1rem;z-index:9999;min-width:240px;';
  t.innerHTML = `<i class="fas fa-${type === 'success' ? 'check-circle' : 'exclamation-circle'}"></i> ${msg}`;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 3000);
}

// Loading state on form submit
document.querySelectorAll('#check-form').forEach(form => {
  form.addEventListener('submit', () => {
    const btn = document.getElementById('submit-btn');
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Memproses...';
    }
  });
});
