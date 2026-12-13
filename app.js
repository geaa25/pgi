const MEM_KEY = 'kenangan_kerja_crud_v1';
const MSG_KEY = 'kenangan_kerja_msgs_v1';

// --- PENGATURAN ADMIN ---
const ADMIN_PIN = '232425'; // Ganti dengan PIN rahasiamu sendiri
const SESSION_KEY = 'is_admin_logged_in';

let activeCategory = 'all';
let searchQuery = '';

const isAdmin = () => sessionStorage.getItem(SESSION_KEY) === 'true';

const getMemories = () => JSON.parse(localStorage.getItem(MEM_KEY) || '[]');
const saveMemories = (data) => localStorage.setItem(MEM_KEY, JSON.stringify(data));
const getMessages = () => JSON.parse(localStorage.getItem(MSG_KEY) || '[]');
const saveMessages = (data) => localStorage.setItem(MSG_KEY, JSON.stringify(data));

// --- UI MODE ADMIN ---
function updateAdminUI() {
    const loggedIn = isAdmin();
    const btnLogin = document.getElementById('btnAdminLogin');
    const adminControls = document.getElementById('adminControls');

    if (btnLogin) btnLogin.style.display = loggedIn ? 'none' : 'inline-block';
    if (adminControls) adminControls.style.display = loggedIn ? 'flex' : 'none';

    renderMemories();
    renderMessages();
}

const btnAdminLogin = document.getElementById('btnAdminLogin');
if (btnAdminLogin) {
    btnAdminLogin.addEventListener('click', () => {
        const inputPin = prompt('Masukkan PIN Admin:');
        if (inputPin === null) return;

        if (inputPin === ADMIN_PIN) {
            sessionStorage.setItem(SESSION_KEY, 'true');
            alert('Berhasil masuk sebagai Admin.');
            updateAdminUI();
        } else {
            alert('PIN salah.');
        }
    });
}

const btnAdminLogout = document.getElementById('btnAdminLogout');
if (btnAdminLogout) {
    btnAdminLogout.addEventListener('click', () => {
        sessionStorage.removeItem(SESSION_KEY);
        updateAdminUI();
    });
}

// --- READ: Render Kenangan ---
function renderMemories() {
    const grid = document.getElementById('memoryGrid');
    const admin = isAdmin();
    const items = getMemories()
        .filter(m => activeCategory === 'all' || m.kategori === activeCategory)
        .filter(m => m.judul.toLowerCase().includes(searchQuery) || m.cerita.toLowerCase().includes(searchQuery))
        .sort((a, b) => new Date(b.tanggal) - new Date(a.tanggal));

    if (!items.length) {
        grid.innerHTML = '<p style="grid-column:1/-1;text-align:center;color:#777;">Belum ada kenangan yang cocok. Klik "+ Tambah Kenangan" untuk menambahkan.</p>';
        return;
    }

    grid.innerHTML = items.map(m => `
        <article class="card">
            <img src="${m.foto}" alt="${m.judul}" onclick="openDetail('${m.id}')">
            <div class="card-meta">
                <span>${m.kategori}</span>
                <span>${m.tanggal}</span>
            </div>
            <h3 onclick="openDetail('${m.id}')">${m.judul}</h3>
            ${m.cabang ? `<div class="card-location">📍 ${m.cabang}</div>` : ''}
            <p>${m.cerita}</p>
            <div class="card-actions">
                <button class="btn btn-sm" onclick="openDetail('${m.id}')">Detail</button>
                ${admin ? `
                    <button class="btn btn-sm btn-edit" onclick="startEdit('${m.id}')">Edit</button>
                    <button class="btn btn-sm btn-danger" onclick="deleteMemory('${m.id}')">Hapus</button>
                ` : ''}
            </div>
        </article>
    `).join('');
}

// --- CREATE (PUBLIK) & UPDATE (KHUSUS ADMIN): Form Handler ---
const formSection = document.getElementById('formSection');
const memoryForm = document.getElementById('memoryForm');

function openCreateForm() {
    memoryForm.reset();
    document.getElementById('editId').value = '';
    document.getElementById('formTitle').textContent = 'Tambah Kenangan Baru';
    document.getElementById('btnSubmitForm').textContent = 'Simpan Kenangan';
    document.getElementById('fotoHint').textContent = '(Wajib untuk data baru)';
    formSection.style.display = 'block';
    formSection.scrollIntoView({ behavior: 'smooth' });
}

window.startEdit = function(id) {
    if (!isAdmin()) return alert('Akses edit khusus Admin.');
    const item = getMemories().find(m => m.id === id);
    if (!item) return;

    document.getElementById('editId').value = item.id;
    document.getElementById('judul').value = item.judul;
    document.getElementById('cabang').value = item.cabang || '';
    document.getElementById('tanggal').value = item.tanggal;
    document.getElementById('kategori').value = item.kategori;
    document.getElementById('cerita').value = item.cerita;
    document.getElementById('foto').value = '';

    document.getElementById('formTitle').textContent = 'Edit Kenangan';
    document.getElementById('btnSubmitForm').textContent = 'Update Kenangan';
    document.getElementById('fotoHint').textContent = '(Kosongkan jika tidak ingin mengganti foto)';
    formSection.style.display = 'block';
    formSection.scrollIntoView({ behavior: 'smooth' });
};

memoryForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const editId = document.getElementById('editId').value;
    if (editId && !isAdmin()) return alert('Akses edit khusus Admin.');

    const file = document.getElementById('foto').files[0];

    const payload = {
        judul: document.getElementById('judul').value.trim(),
        cabang: document.getElementById('cabang').value.trim(),
        tanggal: document.getElementById('tanggal').value,
        kategori: document.getElementById('kategori').value,
        cerita: document.getElementById('cerita').value.trim()
    };

    const finishSave = (fotoBase64) => {
        const list = getMemories();
        if (editId) {
            const idx = list.findIndex(m => m.id === editId);
            if (idx !== -1) {
                list[idx] = { ...list[idx], ...payload, foto: fotoBase64 || list[idx].foto };
            }
        } else {
            list.unshift({ id: String(Date.now()), ...payload, foto: fotoBase64 });
        }
        saveMemories(list);
        memoryForm.reset();
        formSection.style.display = 'none';
        renderMemories();
    };

    if (file) {
        const reader = new FileReader();
        reader.onload = () => finishSave(reader.result);
        reader.readAsDataURL(file);
    } else {
        if (!editId) {
            alert('Silakan pilih foto terlebih dahulu.');
            return;
        }
        finishSave(null);
    }
});

// --- DELETE (KHUSUS ADMIN) ---
window.deleteMemory = function(id) {
    if (!isAdmin()) return alert('Akses hapus khusus Admin.');
    if (!confirm('Yakin ingin menghapus kenangan ini?')) return;
    saveMemories(getMemories().filter(m => m.id !== id));
    renderMemories();
};

// --- MODAL DETAIL ---
window.openDetail = function(id) {
    const m = getMemories().find(x => x.id === id);
    if (!m) return;
    document.getElementById('modalImg').src = m.foto;
    document.getElementById('modalMeta').textContent = `${m.kategori} • ${m.tanggal}${m.cabang ? ' • 📍 ' + m.cabang : ''}`;
    document.getElementById('modalTitle').textContent = m.judul;
    document.getElementById('modalStory').textContent = m.cerita;
    document.getElementById('detailModal').style.display = 'flex';
};

// --- GUESTBOOK CRUD ---
function renderMessages() {
    const list = document.getElementById('msgList');
    const admin = isAdmin();
    const msgs = getMessages();

    if (!msgs.length) {
        list.innerHTML = '<p style="color:#666;">Belum ada pesan masuk.</p>';
        return;
    }

    list.innerHTML = msgs.map(x => `
        <div class="msg-item">
            <div>
                <strong>${x.pengirim}</strong>
                <small>${x.jabatan || 'Rekan Kerja'} • ${x.waktu}</small>
                <p>${x.pesan}</p>
            </div>
            ${admin ? `<button class="btn btn-sm btn-danger" onclick="deleteMessage('${x.id}')">Hapus</button>` : ''}
        </div>
    `).join('');
}

window.deleteMessage = function(id) {
    if (!isAdmin()) return alert('Akses hapus khusus Admin.');
    if (!confirm('Hapus pesan ini?')) return;
    saveMessages(getMessages().filter(m => m.id !== id));
    renderMessages();
};

document.getElementById('msgForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const msgs = getMessages();
    msgs.unshift({
        id: String(Date.now()),
        pengirim: document.getElementById('pengirim').value.trim(),
        jabatan: document.getElementById('jabatan').value.trim(),
        pesan: document.getElementById('pesan').value.trim(),
        waktu: new Date().toLocaleDateString('id-ID')
    });
    saveMessages(msgs);
    e.target.reset();
    renderMessages();
});

// --- EVENT LISTENERS ---
document.getElementById('btnOpenCreate').addEventListener('click', openCreateForm);
document.getElementById('btnCloseForm').addEventListener('click', () => formSection.style.display = 'none');
document.getElementById('btnCancelForm').addEventListener('click', () => formSection.style.display = 'none');
document.getElementById('btnCloseModal').addEventListener('click', () => document.getElementById('detailModal').style.display = 'none');

document.getElementById('filterBar').addEventListener('click', (e) => {
    const btn = e.target.closest('.filter-btn');
    if (!btn) return;
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    activeCategory = btn.dataset.cat;
    renderMemories();
});

document.getElementById('searchInput').addEventListener('input', (e) => {
    searchQuery = e.target.value.toLowerCase();
    renderMemories();
});

// --- EXPORT & IMPORT BACKUP (KHUSUS ADMIN) ---
document.getElementById('btnExport').addEventListener('click', () => {
    if (!isAdmin()) return alert('Akses khusus Admin.');
    const backup = {
        exportedAt: new Date().toISOString(),
        memories: getMemories(),
        messages: getMessages()
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'backup-kenangan-kerja.json';
    a.click();
});

const inputImport = document.getElementById('inputImport');
if (inputImport) {
    inputImport.addEventListener('change', (e) => {
        if (!isAdmin()) return alert('Akses khusus Admin.');
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (event) => {
            try {
                const data = JSON.parse(event.target.result);
                if (Array.isArray(data.memories)) saveMemories(data.memories);
                if (Array.isArray(data.messages)) saveMessages(data.messages);

                alert('Data backup berhasil dipulihkan!');
                renderMemories();
                renderMessages();
            } catch (err) {
                alert('File backup tidak valid atau rusak.');
            }
        };
        reader.readAsText(file);
        e.target.value = '';
    });
}

updateAdminUI();