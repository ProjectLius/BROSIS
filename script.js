/* ========================================
   SMART ASRAMA - FIREBASE FINAL
   Spinner di admin, Selesai hapus laundry
   ======================================== */

// ===== STATE =====
let adminLoggedIn = false;
let currentMeal = "sarapan";
let selectedLaundryTime = "";
let editingAnnId = null;
let editingEventId = null;

let allAnnouncements = [];
let allEvents = [];
let allLaundry = [];
let allReports = [];
let allDuty = {};
let allMenu = {
  sarapan: { items: [], time: "" },
  siang: { items: [], time: "" },
  malam: { items: [], time: "" },
};

// ===== LOADER =====
window.addEventListener("DOMContentLoaded", () => {
  setTimeout(() => {
    const loader = document.getElementById("loader");
    if (loader) loader.classList.add("hidden");
  }, 800);
  if (sessionStorage.getItem("sa_admin") === "1") adminLoggedIn = true;
  setGreeting();
  if (window.firestore) {
    initFirebaseListeners();
    loadMenuFromFirebase();
  } else {
    showToast("Firebase tidak terdeteksi! Periksa koneksi.", "error");
  }
});

function setGreeting() {
  const hour = new Date().getHours();
  let greeting = "Selamat Datang";
  if (hour < 12) greeting = "Selamat Pagi";
  else if (hour < 15) greeting = "Selamat Siang";
  else if (hour < 18) greeting = "Selamat Sore";
  else greeting = "Selamat Malam";
  const el = document.getElementById("greetingText");
  if (el) el.textContent = greeting;
}

// ===== HELPER SPINNER =====
function setButtonLoading(btn, loading = true) {
  if (!btn) return;
  if (loading) {
    btn.disabled = true;
    btn.classList.add("btn-loading");
    btn.innerHTML = `<span class="spinner"></span> Menyimpan...`;
  } else {
    btn.disabled = false;
    btn.classList.remove("btn-loading");
    const original = btn.getAttribute("data-original");
    btn.textContent = original || "Simpan";
  }
}

// ===== LOAD MENU =====
async function loadMenuFromFirebase() {
  try {
    const docRef = window.firestore.doc(window.firestore.db, "config", "menu");
    const docSnap = await window.firestore.getDoc(docRef);
    if (docSnap.exists()) {
      allMenu = docSnap.data();
    } else {
      await window.firestore.setDoc(docRef, {
        sarapan: { items: [], time: "" },
        siang: { items: [], time: "" },
        malam: { items: [], time: "" },
      });
    }
    renderPublicMenu();
    renderAdminMenuEditor();
  } catch (e) {
    console.error("Error loading menu:", e);
  }
}

// ===== FIREBASE LISTENERS =====
function initFirebaseListeners() {
  if (!window.firestore) return;
  const { db, collection, onSnapshot } = window.firestore;

  onSnapshot(collection(db, "announcements"), (snapshot) => {
    allAnnouncements = [];
    snapshot.forEach((doc) =>
      allAnnouncements.push({ id: doc.id, ...doc.data() }),
    );
    renderAllPublic();
    if (adminLoggedIn) renderAdminPanel();
  });

  onSnapshot(collection(db, "events"), (snapshot) => {
    allEvents = [];
    snapshot.forEach((doc) => allEvents.push({ id: doc.id, ...doc.data() }));
    renderAllPublic();
    if (adminLoggedIn) renderAdminPanel();
  });

  onSnapshot(collection(db, "laundry"), (snapshot) => {
    allLaundry = [];
    snapshot.forEach((doc) => allLaundry.push({ id: doc.id, ...doc.data() }));
    renderAllPublic();
    if (adminLoggedIn) renderAdminPanel();
  });

  onSnapshot(collection(db, "reports"), (snapshot) => {
    allReports = [];
    snapshot.forEach((doc) => allReports.push({ id: doc.id, ...doc.data() }));
    renderAllPublic();
    if (adminLoggedIn) renderAdminPanel();
  });

  onSnapshot(collection(db, "duty"), (snapshot) => {
    allDuty = {};
    snapshot.forEach((doc) => {
      allDuty[doc.id] = doc.data();
    });
    renderAllPublic();
    if (adminLoggedIn) renderAdminPanel();
  });
}

// ===== RENDER ALL =====
function renderAllPublic() {
  renderHomeWidgets();
  renderPublicAnnouncements();
  renderPublicMenu();
  renderPublicEvents();
  renderLaundryHistory();
  renderReportHistory();
  renderTimeSlots();
  renderDutySchedule();
  updateStats();
  updateMachineStatus();
}

function updateStats() {
  document.getElementById("statPengumuman").innerText = allAnnouncements.length;
  document.getElementById("statKegiatan").innerText = allEvents.length;
  document.getElementById("statLaundry").innerText = allLaundry.length;
  document.getElementById("statLaporan").innerText = allReports.length;
}

function renderHomeWidgets() {
  const homeAnnDiv = document.getElementById("homeAnnouncements");
  const homeEventsDiv = document.getElementById("homeEvents");
  if (allAnnouncements.length === 0) {
    homeAnnDiv.innerHTML =
      '<div class="empty-state"><i class="fas fa-inbox"></i>Belum ada pengumuman</div>';
  } else {
    const sorted = [...allAnnouncements]
      .sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""))
      .slice(0, 3);
    homeAnnDiv.innerHTML = sorted
      .map(
        (a) =>
          `<div class="history-item"><strong>${escapeHtml(a.title)}</strong><div style="font-size:0.7rem;color:var(--text-muted);">${a.date || ""}</div></div>`,
      )
      .join("");
  }
  if (allEvents.length === 0) {
    homeEventsDiv.innerHTML =
      '<div class="empty-state"><i class="fas fa-calendar-times"></i>Belum ada kegiatan</div>';
  } else {
    const sorted = [...allEvents]
      .sort((a, b) => (a.date || "").localeCompare(b.date || ""))
      .slice(0, 3);
    homeEventsDiv.innerHTML = sorted
      .map(
        (e) =>
          `<div class="history-item"><strong>${escapeHtml(e.title)}</strong><div style="font-size:0.7rem;color:var(--text-muted);">${e.date || ""} · ${e.time || ""}</div></div>`,
      )
      .join("");
  }
}

function renderPublicAnnouncements() {
  const container = document.getElementById("publicAnnouncements");
  if (!container) return;
  if (allAnnouncements.length === 0) {
    container.innerHTML =
      '<div class="empty-state"><i class="fas fa-bullhorn"></i>Belum ada pengumuman.</div>';
    return;
  }
  const sorted = [...allAnnouncements].sort((a, b) =>
    (b.createdAt || "").localeCompare(a.createdAt || ""),
  );
  container.innerHTML = sorted
    .map(
      (a) => `
    <div class="announcement-item">
      <div style="display:flex;justify-content:space-between;align-items:start;margin-bottom:0.5rem;">
        <strong>${escapeHtml(a.title)}</strong>
        <span style="font-size:0.7rem;padding:2px 8px;background:var(--bg-tertiary);border-radius:99px;">${a.category || "Informasi"}</span>
      </div>
      <p style="font-size:0.85rem;color:var(--text-secondary);margin-bottom:0.5rem;">${escapeHtml(a.desc)}</p>
      <div style="font-size:0.7rem;color:var(--text-muted);"><i class="far fa-calendar-alt"></i> ${a.date || ""}</div>
    </div>
  `,
    )
    .join("");
}

function renderPublicMenu() {
  const meal = allMenu[currentMeal] || { items: [], time: "" };
  const container = document.getElementById("menuDisplay");
  if (!container) return;
  if (meal.items.length === 0) {
    container.innerHTML =
      '<div class="empty-state"><i class="fas fa-utensils"></i>Belum ada menu untuk sesi ini.</div>';
    return;
  }
  container.innerHTML = `
    <div style="margin-bottom:1rem;padding-bottom:0.5rem;border-bottom:1px solid var(--border);">
      <span style="font-weight:600;">Jam Makan:</span> ${meal.time || "Belum diatur"}
    </div>
    <div style="display:flex;flex-direction:column;gap:0.5rem;">
      ${meal.items.map((item) => `<div style="display:flex;align-items:center;gap:0.5rem;padding:0.5rem;background:var(--bg-tertiary);border-radius:12px;"><i class="fas fa-circle-check" style="color:var(--success);"></i><span>${escapeHtml(item)}</span></div>`).join("")}
    </div>
    ${meal.note ? `<div style="margin-top:1rem;padding:0.5rem;background:var(--bg-tertiary);border-radius:12px;font-size:0.75rem;"><i class="fas fa-info-circle"></i> ${escapeHtml(meal.note)}</div>` : ""}
  `;
}

function renderPublicEvents() {
  const container = document.getElementById("publicEvents");
  if (!container) return;
  if (allEvents.length === 0) {
    container.innerHTML =
      '<div class="empty-state"><i class="fas fa-calendar-times"></i>Belum ada jadwal kegiatan.</div>';
    return;
  }
  const sorted = [...allEvents].sort((a, b) =>
    (a.date || "").localeCompare(b.date || ""),
  );
  container.innerHTML = sorted
    .map(
      (e) => `
    <div class="event-item">
      <div style="display:flex;gap:1rem;align-items:start;">
        <div style="text-align:center;min-width:60px;"><div style="font-size:1.5rem;font-weight:700;color:var(--accent);">${new Date(e.date).getDate()}</div><div style="font-size:0.7rem;color:var(--text-muted);">${new Date(e.date).toLocaleDateString("id-ID", { month: "short" })}</div></div>
        <div style="flex:1;"><h4 style="font-size:1rem;margin-bottom:0.25rem;">${escapeHtml(e.title)}</h4><div style="font-size:0.75rem;color:var(--text-muted);margin-bottom:0.25rem;"><i class="far fa-clock"></i> ${e.time || ""} WIB &nbsp;|&nbsp;<i class="fas fa-map-marker-alt"></i> ${escapeHtml(e.location || "")}</div><span style="font-size:0.65rem;padding:2px 8px;background:var(--bg-tertiary);border-radius:99px;">${e.category || "Kegiatan"}</span></div>
      </div>
    </div>
  `,
    )
    .join("");
}

// ===== DUTY =====
function renderDutySchedule() {
  const days = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"];
  const todayIndex = new Date().getDay();
  const dayNames = [
    "Minggu",
    "Senin",
    "Selasa",
    "Rabu",
    "Kamis",
    "Jumat",
    "Sabtu",
  ];
  const todayName = dayNames[todayIndex];
  const container = document.getElementById("dutyScheduleDisplay");
  if (!container) return;
  const hasData = days.some(
    (day) => allDuty[day] && allDuty[day].name && allDuty[day].phone,
  );
  if (!hasData) {
    container.innerHTML =
      '<div class="empty-state"><i class="fas fa-users-slash"></i>Belum ada jadwal piket.</div>';
    return;
  }
  const sortedDays = [...days];
  const todayIdx = sortedDays.indexOf(todayName);
  if (todayIdx !== -1) {
    const rearranged = [
      ...sortedDays.slice(todayIdx),
      ...sortedDays.slice(0, todayIdx),
    ];
    sortedDays.length = 0;
    sortedDays.push(...rearranged);
  }
  container.innerHTML = sortedDays
    .map((day) => {
      const duty = allDuty[day] || { name: "", phone: "" };
      const isToday = day === todayName;
      if (!duty.name || !duty.phone) {
        return `<div class="duty-card ${isToday ? "today" : ""}"><div class="duty-day">${day}</div><div class="duty-person">- Belum diatur -</div></div>`;
      }
      let phoneNumber = duty.phone.replace(/\D/g, "");
      if (phoneNumber.startsWith("0"))
        phoneNumber = "62" + phoneNumber.substring(1);
      if (!phoneNumber.startsWith("62")) phoneNumber = "62" + phoneNumber;
      const waMessage = encodeURIComponent(
        `Halo ${duty.name}, makanan untuk hari ${day} sudah tersedia. Silakan ambil di dapur umum.`,
      );
      const waLink = `https://wa.me/${phoneNumber}?text=${waMessage}`;
      return `<div class="duty-card ${isToday ? "today" : ""}">
      <div class="duty-day">${day} ${isToday ? "🔥 Hari Ini" : ""}</div>
      <div class="duty-person"><i class="fas fa-user-check"></i> ${escapeHtml(duty.name)}</div>
      <a href="${waLink}" target="_blank" class="duty-phone" onclick="event.stopPropagation()"><i class="fab fa-whatsapp duty-wa-icon"></i> ${escapeHtml(duty.phone)} (Kirim WA)</a>
    </div>`;
    })
    .join("");
}

function renderAdminDuty() {
  const days = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"];
  const container = document.getElementById("adminDutyList");
  if (!container) return;
  container.innerHTML = days
    .map((day) => {
      const duty = allDuty[day] || { name: "", phone: "" };
      return `<div class="admin-list-item"><div style="flex:1;"><strong>${day}</strong><br><span style="font-size:0.7rem;">${duty.name ? duty.name : "Belum diisi"} | ${duty.phone ? duty.phone : "-"}</span></div><div class="admin-list-item-actions"><button class="btn-icon edit" onclick="openDutyModal('${day}')"><i class="fas fa-edit"></i></button></div></div>`;
    })
    .join("");
}

let editingDutyDay = null;
function openDutyModal(day = null) {
  editingDutyDay = day;
  const modal = document.getElementById("dutyModal");
  const title = document.getElementById("dutyModalTitle");
  if (day) {
    const duty = allDuty[day] || { name: "", phone: "" };
    document.getElementById("dutyDay").value = day;
    document.getElementById("dutyName").value = duty.name;
    document.getElementById("dutyPhone").value = duty.phone;
    title.innerText = `Edit Piket - ${day}`;
  } else {
    document.getElementById("dutyDay").value = "Senin";
    document.getElementById("dutyName").value = "";
    document.getElementById("dutyPhone").value = "";
    title.innerText = "Tambah / Edit Piket Makan";
  }
  modal.style.display = "flex";
}
function closeDutyModal() {
  document.getElementById("dutyModal").style.display = "none";
  editingDutyDay = null;
}

async function saveDuty() {
  const btn = document.querySelector("#dutyModal .btn-glass.primary");
  if (btn) {
    btn.setAttribute("data-original", btn.textContent);
    setButtonLoading(btn, true);
  }
  const day = document.getElementById("dutyDay").value;
  const name = document.getElementById("dutyName").value.trim();
  let phone = document.getElementById("dutyPhone").value.trim();
  if (!name || !phone) {
    showToast("Nama dan nomor WhatsApp harus diisi", "error");
    if (btn) setButtonLoading(btn, false);
    return;
  }
  let cleanPhone = phone.replace(/\D/g, "");
  if (cleanPhone.startsWith("0")) cleanPhone = "62" + cleanPhone.substring(1);
  if (!cleanPhone.startsWith("62")) cleanPhone = "62" + cleanPhone;
  try {
    await window.firestore.setDoc(
      window.firestore.doc(window.firestore.db, "duty", day),
      { name, phone: cleanPhone },
    );
    showToast(
      `✅ Jadwal piket untuk hari ${day} berhasil disimpan!`,
      "success",
    );
    closeDutyModal();
  } catch (error) {
    showToast("❌ Gagal simpan: " + error.message, "error");
  } finally {
    if (btn) setButtonLoading(btn, false);
  }
}

// ===== LAUNDRY =====
function renderTimeSlots() {
  const date = document.getElementById("laundryDate")?.value || "";
  if (!date) return;
  const allSlots = [
    "07:00",
    "08:00",
    "09:00",
    "10:00",
    "11:00",
    "13:00",
    "14:00",
    "15:00",
    "16:00",
    "17:00",
    "19:00",
    "20:00",
  ];
  const isSlotTaken = (time) =>
    allLaundry.some(
      (b) =>
        b.date === date && b.time === time && b.status === "Sedang Dipakai",
    );
  const container = document.getElementById("laundryTimeSlots");
  if (!container) return;
  container.innerHTML = allSlots
    .map((time) => {
      const taken = isSlotTaken(time);
      return `<div class="time-slot ${taken ? "booked" : ""}" onclick="${taken ? "" : `selectTimeSlot('${time}')`}">${time} ${taken ? "(dipesan)" : ""}</div>`;
    })
    .join("");
}

function selectTimeSlot(time) {
  selectedLaundryTime = time;
  renderTimeSlots();
  showToast(`Waktu ${time} dipilih`, "success");
}

async function submitLaundry() {
  const name = document.getElementById("laundryName").value.trim();
  let phone = document.getElementById("laundryPhone").value.trim();
  const date = document.getElementById("laundryDate").value;
  const time = selectedLaundryTime;
  if (!name || !phone || !date || !time) {
    showToast("Lengkapi semua data", "error");
    return;
  }
  let cleanPhone = phone.replace(/\D/g, "");
  if (cleanPhone.startsWith("0")) cleanPhone = "62" + cleanPhone.substring(1);
  if (!cleanPhone.startsWith("62")) cleanPhone = "62" + cleanPhone;
  const existing = allLaundry.find(
    (b) => b.date === date && b.time === time && b.status === "Sedang Dipakai",
  );
  if (existing) {
    showToast("Slot ini sudah dipesan orang lain!", "error");
    return;
  }
  try {
    await window.firestore.addDoc(
      window.firestore.collection(window.firestore.db, "laundry"),
      {
        name,
        phone: cleanPhone,
        date,
        time,
        status: "Sedang Dipakai",
        createdAt: new Date().toISOString(),
      },
    );
    showToast(`Booking berhasil! Mesin dipakai oleh ${name}.`, "success");
    document.getElementById("laundryName").value = "";
    document.getElementById("laundryPhone").value = "";
    document.getElementById("laundryDate").value = "";
    selectedLaundryTime = "";
  } catch (e) {
    showToast("Gagal booking: " + e.message, "error");
  }
}

function renderLaundryHistory() {
  const container = document.getElementById("laundryHistory");
  if (!container) return;
  if (allLaundry.length === 0) {
    container.innerHTML =
      '<div class="empty-state"><i class="fas fa-tshirt"></i>Belum ada riwayat booking.</div>';
    return;
  }
  const sorted = [...allLaundry].reverse();
  container.innerHTML = sorted
    .map((b) => {
      const isActive = b.status === "Sedang Dipakai";
      return `
      <div class="history-item">
        <strong>${escapeHtml(b.name)}</strong> <span style="font-size:0.7rem;">(${b.phone})</span><br>
        <div>${b.date || ""} · ${b.time || ""}</div>
        <div style="font-size:0.75rem; color: ${isActive ? "var(--warning)" : "var(--success)"};">Status: ${b.status}</div>
        ${
          isActive
            ? `
          <div style="display:flex; gap:0.5rem; margin-top:0.5rem; flex-wrap:wrap;">
            <button class="btn-finish" onclick="finishLaundry('${b.id}')">✅ Selesai</button>
            <button class="btn-edit" onclick="editLaundry('${b.id}')">✏️ Edit</button>
            <button class="btn-delete" onclick="deleteLaundry('${b.id}')">🗑️ Hapus</button>
          </div>
        `
            : ""
        }
      </div>
    `;
    })
    .join("");
}

async function finishLaundry(id) {
  if (!confirm("Konfirmasi selesai laundry? Data akan dihapus dari riwayat."))
    return;
  try {
    await window.firestore.deleteDoc(
      window.firestore.doc(window.firestore.db, "laundry", id),
    );
    showToast("✅ Laundry selesai! Booking dihapus.", "success");
  } catch (e) {
    showToast("❌ Gagal: " + e.message, "error");
  }
}

async function editLaundry(id) {
  const booking = allLaundry.find((b) => b.id === id);
  if (!booking || booking.status !== "Sedang Dipakai") {
    showToast("Booking tidak bisa diedit.", "error");
    return;
  }
  const newDate = prompt("Tanggal baru (YYYY-MM-DD):", booking.date);
  if (newDate === null) return;
  if (!newDate) {
    showToast("Tanggal wajib diisi", "error");
    return;
  }
  const newTime = prompt("Jam baru (HH:MM):", booking.time);
  if (newTime === null) return;
  if (!newTime) {
    showToast("Jam wajib diisi", "error");
    return;
  }
  const existing = allLaundry.find(
    (b) =>
      b.id !== id &&
      b.date === newDate &&
      b.time === newTime &&
      b.status === "Sedang Dipakai",
  );
  if (existing) {
    showToast("Slot baru sudah dipakai!", "error");
    return;
  }
  try {
    await window.firestore.updateDoc(
      window.firestore.doc(window.firestore.db, "laundry", id),
      { date: newDate, time: newTime },
    );
    showToast("Booking berhasil diubah!", "success");
  } catch (e) {
    showToast("Gagal edit: " + e.message, "error");
  }
}

async function deleteLaundry(id) {
  if (!confirm("Yakin hapus booking ini?")) return;
  try {
    await window.firestore.deleteDoc(
      window.firestore.doc(window.firestore.db, "laundry", id),
    );
    showToast("Booking dihapus.", "success");
  } catch (e) {
    showToast("Gagal hapus: " + e.message, "error");
  }
}

function updateMachineStatus() {
  const active = allLaundry.find((b) => b.status === "Sedang Dipakai");
  const el = document.getElementById("machineStatusText");
  if (!el) return;
  if (active) {
    el.innerHTML = `Sedang Dipakai oleh ${escapeHtml(active.name)}<br><small>${active.date || ""} pukul ${active.time || ""}</small>`;
    el.style.fontSize = "1rem";
  } else {
    el.innerHTML = "Tersedia";
    el.style.fontSize = "1.4rem";
  }
}

document.addEventListener("change", (e) => {
  if (e.target.id === "laundryDate") {
    selectedLaundryTime = "";
    renderTimeSlots();
  }
});

// ===== REPORT =====
async function submitReport() {
  const name = document.getElementById("reportName").value.trim();
  const room = document.getElementById("reportRoom").value.trim();
  const location = document.getElementById("reportLocation").value;
  const type = document.getElementById("reportType").value;
  const desc = document.getElementById("reportDesc").value.trim();
  if (!name || !room || !location || !type || !desc) {
    showToast("Lengkapi semua kolom", "error");
    return;
  }
  try {
    await window.firestore.addDoc(
      window.firestore.collection(window.firestore.db, "reports"),
      {
        name,
        room,
        location,
        type,
        desc,
        status: "Menunggu Ditinjau",
        date: new Date().toLocaleDateString("id-ID"),
        createdAt: new Date().toISOString(),
      },
    );
    showToast("Laporan berhasil dikirim!", "success");
    document.getElementById("reportName").value = "";
    document.getElementById("reportRoom").value = "";
    document.getElementById("reportLocation").value = "";
    document.getElementById("reportType").value = "";
    document.getElementById("reportDesc").value = "";
  } catch (e) {
    showToast("Gagal kirim: " + e.message, "error");
  }
}

function renderReportHistory() {
  const container = document.getElementById("reportHistory");
  if (!container) return;
  if (allReports.length === 0) {
    container.innerHTML =
      '<div class="empty-state"><i class="fas fa-tools"></i>Belum ada laporan.</div>';
    return;
  }
  container.innerHTML = allReports
    .map(
      (r) => `
    <div class="history-item">
      <strong>${escapeHtml(r.type)} - ${escapeHtml(r.location)}</strong><div>${r.date || ""}</div>
      <div style="font-size:0.7rem;color:var(--text-muted);">${escapeHtml(r.desc.substring(0, 60))}${r.desc.length > 60 ? "..." : ""}</div>
      <div style="font-size:0.7rem;color:var(--warning);margin-top:4px;">${r.status}</div>
    </div>
  `,
    )
    .join("");
}

// ===== ADMIN PANEL =====
function showAdminPanel() {
  if (!adminLoggedIn) showAdminLogin();
  else {
    showPage("admin");
    renderAdminPanel();
  }
}
function showAdminLogin() {
  document.getElementById("adminModal").style.display = "flex";
  document.getElementById("adminPassword").value = "";
}
function closeAdminModal() {
  document.getElementById("adminModal").style.display = "none";
}
function verifyAdmin() {
  const password = document.getElementById("adminPassword").value;
  if (password === "admin123") {
    adminLoggedIn = true;
    sessionStorage.setItem("sa_admin", "1");
    closeAdminModal();
    showPage("admin");
    renderAdminPanel();
    showToast("Login berhasil!", "success");
  } else showToast("Password salah!", "error");
}
function adminLogout() {
  adminLoggedIn = false;
  sessionStorage.removeItem("sa_admin");
  showPage("home");
  showToast("Keluar dari mode Admin", "info");
}

function renderAdminPanel() {
  renderAdminAnnouncements();
  renderAdminMenuEditor();
  renderAdminEvents();
  renderAdminReports();
  renderAdminDuty();
}

function renderAdminAnnouncements() {
  const container = document.getElementById("adminAnnouncements");
  if (!container) return;
  if (allAnnouncements.length === 0) {
    container.innerHTML =
      '<div class="empty-state"><i class="fas fa-inbox"></i>Belum ada pengumuman</div>';
    return;
  }
  const sorted = [...allAnnouncements].sort((a, b) =>
    (b.createdAt || "").localeCompare(a.createdAt || ""),
  );
  container.innerHTML = sorted
    .map(
      (a) => `
    <div class="admin-list-item">
      <div style="flex:1;">
        <strong>${escapeHtml(a.title)}</strong>
        <div style="font-size:0.7rem;color:var(--text-muted);">${a.date || ""} · ${a.category || "Informasi"}</div>
      </div>
      <div class="admin-list-item-actions">
        <button class="btn-icon edit" onclick="editAnnouncement('${a.id}')"><i class="fas fa-edit"></i></button>
        <button class="btn-icon del" onclick="deleteAnnouncement('${a.id}')"><i class="fas fa-trash"></i></button>
      </div>
    </div>
  `,
    )
    .join("");
}

function renderAdminMenuEditor() {
  const container = document.getElementById("adminMenuEditor");
  if (!container) return;
  container.innerHTML = `
    <div style="margin-bottom:1rem;">
      <label>🍳 Sarapan</label>
      <input type="text" id="sarapanTime" class="input-modern" placeholder="Jam" value="${allMenu.sarapan.time || ""}">
      <textarea id="sarapanItems" class="input-modern" rows="2" placeholder="Menu (pisah koma)">${allMenu.sarapan.items.join(", ")}</textarea>
      <button class="btn-primary" style="margin-top:0.5rem;" onclick="saveMenuToFirebaseFromEditor('sarapan')">Simpan Sarapan</button>
    </div>
    <div style="margin-bottom:1rem;">
      <label>☀️ Makan Siang</label>
      <input type="text" id="siangTime" class="input-modern" placeholder="Jam" value="${allMenu.siang.time || ""}">
      <textarea id="siangItems" class="input-modern" rows="2" placeholder="Menu (pisah koma)">${allMenu.siang.items.join(", ")}</textarea>
      <button class="btn-primary" style="margin-top:0.5rem;" onclick="saveMenuToFirebaseFromEditor('siang')">Simpan Siang</button>
    </div>
    <div>
      <label>🌙 Makan Malam</label>
      <input type="text" id="malamTime" class="input-modern" placeholder="Jam" value="${allMenu.malam.time || ""}">
      <textarea id="malamItems" class="input-modern" rows="2" placeholder="Menu (pisah koma)">${allMenu.malam.items.join(", ")}</textarea>
      <button class="btn-primary" style="margin-top:0.5rem;" onclick="saveMenuToFirebaseFromEditor('malam')">Simpan Malam</button>
    </div>
  `;
}

async function saveMenuToFirebaseFromEditor(meal) {
  const btn = document.querySelector(
    `#adminMenuEditor .btn-primary[onclick*="${meal}"]`,
  );
  if (btn) {
    btn.setAttribute("data-original", btn.textContent);
    setButtonLoading(btn, true);
  }
  const time = document.getElementById(`${meal}Time`).value;
  const itemsRaw = document.getElementById(`${meal}Items`).value;
  const items = itemsRaw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  allMenu[meal] = { time, items, note: "" };
  try {
    await window.firestore.setDoc(
      window.firestore.doc(window.firestore.db, "config", "menu"),
      allMenu,
    );
    showToast(`✅ Menu ${meal} berhasil disimpan!`, "success");
    renderPublicMenu();
  } catch (e) {
    showToast("❌ Gagal simpan: " + e.message, "error");
  } finally {
    if (btn) setButtonLoading(btn, false);
  }
}

function renderAdminEvents() {
  const container = document.getElementById("adminEvents");
  if (!container) return;
  if (allEvents.length === 0) {
    container.innerHTML =
      '<div class="empty-state"><i class="fas fa-calendar-times"></i>Belum ada kegiatan</div>';
    return;
  }
  container.innerHTML = allEvents
    .map(
      (e) => `
    <div class="admin-list-item">
      <div style="flex:1;">
        <strong>${escapeHtml(e.title)}</strong>
        <div style="font-size:0.7rem;color:var(--text-muted);">${e.date || ""} · ${e.time || ""} · ${e.location || ""}</div>
      </div>
      <div class="admin-list-item-actions">
        <button class="btn-icon edit" onclick="editEvent('${e.id}')"><i class="fas fa-edit"></i></button>
        <button class="btn-icon del" onclick="deleteEvent('${e.id}')"><i class="fas fa-trash"></i></button>
      </div>
    </div>
  `,
    )
    .join("");
}

function renderAdminReports() {
  const container = document.getElementById("adminReportsList");
  if (!container) return;
  if (allReports.length === 0) {
    container.innerHTML =
      '<div class="empty-state"><i class="fas fa-tools"></i>Belum ada laporan</div>';
    return;
  }
  container.innerHTML = allReports
    .map(
      (r) => `
    <div class="admin-list-item">
      <div style="flex:1;">
        <strong>${escapeHtml(r.name)} - Kamar ${escapeHtml(r.room)}</strong>
        <div>${r.type} · ${r.location}</div>
        <div style="font-size:0.7rem;">${escapeHtml(r.desc.substring(0, 50))}...</div>
        <select onchange="updateReportStatus('${r.id}', this.value)" style="margin-top:4px;padding:2px 8px;border-radius:8px;background:var(--bg-tertiary);border:1px solid var(--border);">
          <option value="Menunggu Ditinjau" ${r.status === "Menunggu Ditinjau" ? "selected" : ""}>⏳ Menunggu</option>
          <option value="Sedang Diproses" ${r.status === "Sedang Diproses" ? "selected" : ""}>🔧 Diproses</option>
          <option value="Selesai" ${r.status === "Selesai" ? "selected" : ""}>✅ Selesai</option>
        </select>
      </div>
      <button class="btn-icon del" onclick="deleteReport('${r.id}')"><i class="fas fa-trash"></i></button>
    </div>
  `,
    )
    .join("");
}

// ===== CRUD ANNOUNCEMENTS & EVENTS =====
function openAnnModal(ann = null) {
  editingAnnId = ann?.id || null;
  document.getElementById("annModalTitle").innerText = ann
    ? "Edit Pengumuman"
    : "Tambah Pengumuman";
  if (ann) {
    document.getElementById("annTitle").value = ann.title || "";
    document.getElementById("annDate").value = ann.date || "";
    document.getElementById("annCategory").value = ann.category || "Penting";
    document.getElementById("annDesc").value = ann.desc || "";
  } else {
    document.getElementById("annTitle").value = "";
    document.getElementById("annDate").value = new Date()
      .toISOString()
      .split("T")[0];
    document.getElementById("annCategory").value = "Penting";
    document.getElementById("annDesc").value = "";
  }
  document.getElementById("annModal").style.display = "flex";
}
function closeAnnModal() {
  document.getElementById("annModal").style.display = "none";
  editingAnnId = null;
}

async function saveAnnouncement() {
  const btn = document.querySelector("#annModal .btn-glass.primary");
  if (btn) {
    btn.setAttribute("data-original", btn.textContent);
    setButtonLoading(btn, true);
  }
  const title = document.getElementById("annTitle").value.trim();
  const date = document.getElementById("annDate").value;
  const category = document.getElementById("annCategory").value;
  const desc = document.getElementById("annDesc").value.trim();
  if (!title || !desc) {
    showToast("Judul dan deskripsi wajib diisi", "error");
    if (btn) setButtonLoading(btn, false);
    return;
  }
  try {
    if (editingAnnId) {
      await window.firestore.updateDoc(
        window.firestore.doc(
          window.firestore.db,
          "announcements",
          editingAnnId,
        ),
        { title, date, category, desc },
      );
      showToast("✅ Pengumuman diperbarui", "success");
    } else {
      await window.firestore.addDoc(
        window.firestore.collection(window.firestore.db, "announcements"),
        { title, date, category, desc, createdAt: new Date().toISOString() },
      );
      showToast("✅ Pengumuman ditambahkan", "success");
    }
    closeAnnModal();
  } catch (e) {
    showToast("❌ Gagal: " + e.message, "error");
  } finally {
    if (btn) setButtonLoading(btn, false);
  }
}
function editAnnouncement(id) {
  const ann = allAnnouncements.find((a) => a.id === id);
  if (ann) openAnnModal(ann);
}
async function deleteAnnouncement(id) {
  if (confirm("Hapus pengumuman?")) {
    try {
      await window.firestore.deleteDoc(
        window.firestore.doc(window.firestore.db, "announcements", id),
      );
      showToast("Pengumuman dihapus", "info");
    } catch (e) {
      showToast("Gagal: " + e.message, "error");
    }
  }
}

function openEventModal(ev = null) {
  editingEventId = ev?.id || null;
  document.getElementById("eventModalTitle").innerText = ev
    ? "Edit Kegiatan"
    : "Tambah Kegiatan";
  if (ev) {
    document.getElementById("eventTitle").value = ev.title || "";
    document.getElementById("eventDate").value = ev.date || "";
    document.getElementById("eventTime").value = ev.time || "";
    document.getElementById("eventLocation").value = ev.location || "";
    document.getElementById("eventCategory").value =
      ev.category || "Organisasi";
  } else {
    document.getElementById("eventTitle").value = "";
    document.getElementById("eventDate").value = "";
    document.getElementById("eventTime").value = "";
    document.getElementById("eventLocation").value = "";
    document.getElementById("eventCategory").value = "Organisasi";
  }
  document.getElementById("eventModal").style.display = "flex";
}
function closeEventModal() {
  document.getElementById("eventModal").style.display = "none";
  editingEventId = null;
}

async function saveEvent() {
  const btn = document.querySelector("#eventModal .btn-glass.primary");
  if (btn) {
    btn.setAttribute("data-original", btn.textContent);
    setButtonLoading(btn, true);
  }
  const title = document.getElementById("eventTitle").value.trim();
  const date = document.getElementById("eventDate").value;
  const time = document.getElementById("eventTime").value;
  const location = document.getElementById("eventLocation").value.trim();
  const category = document.getElementById("eventCategory").value;
  if (!title || !date || !time || !location) {
    showToast("Lengkapi semua kolom", "error");
    if (btn) setButtonLoading(btn, false);
    return;
  }
  try {
    if (editingEventId) {
      await window.firestore.updateDoc(
        window.firestore.doc(window.firestore.db, "events", editingEventId),
        { title, date, time, location, category },
      );
      showToast("✅ Kegiatan diperbarui", "success");
    } else {
      await window.firestore.addDoc(
        window.firestore.collection(window.firestore.db, "events"),
        {
          title,
          date,
          time,
          location,
          category,
          createdAt: new Date().toISOString(),
        },
      );
      showToast("✅ Kegiatan ditambahkan", "success");
    }
    closeEventModal();
  } catch (e) {
    showToast("❌ Gagal: " + e.message, "error");
  } finally {
    if (btn) setButtonLoading(btn, false);
  }
}
function editEvent(id) {
  const ev = allEvents.find((e) => e.id === id);
  if (ev) openEventModal(ev);
}
async function deleteEvent(id) {
  if (confirm("Hapus kegiatan?")) {
    try {
      await window.firestore.deleteDoc(
        window.firestore.doc(window.firestore.db, "events", id),
      );
      showToast("Kegiatan dihapus", "info");
    } catch (e) {
      showToast("Gagal: " + e.message, "error");
    }
  }
}

async function updateReportStatus(id, status) {
  try {
    await window.firestore.updateDoc(
      window.firestore.doc(window.firestore.db, "reports", id),
      { status },
    );
    showToast("Status laporan diperbarui", "success");
  } catch (e) {
    showToast("Gagal: " + e.message, "error");
  }
}
async function deleteReport(id) {
  if (confirm("Hapus laporan?")) {
    try {
      await window.firestore.deleteDoc(
        window.firestore.doc(window.firestore.db, "reports", id),
      );
      showToast("Laporan dihapus", "info");
    } catch (e) {
      showToast("Gagal: " + e.message, "error");
    }
  }
}

async function resetAllData() {
  if (confirm("⚠️ Hapus SEMUA data?")) {
    try {
      const collections = ["announcements", "events", "laundry", "reports"];
      for (const col of collections) {
        const snapshot = await window.firestore.getDocs(
          window.firestore.collection(window.firestore.db, col),
        );
        for (const doc of snapshot.docs) {
          await window.firestore.deleteDoc(
            window.firestore.doc(window.firestore.db, col, doc.id),
          );
        }
      }
      const dutySnapshot = await window.firestore.getDocs(
        window.firestore.collection(window.firestore.db, "duty"),
      );
      for (const doc of dutySnapshot.docs) {
        await window.firestore.deleteDoc(
          window.firestore.doc(window.firestore.db, "duty", doc.id),
        );
      }
      await window.firestore.setDoc(
        window.firestore.doc(window.firestore.db, "config", "menu"),
        {
          sarapan: { items: [], time: "" },
          siang: { items: [], time: "" },
          malam: { items: [], time: "" },
        },
      );
      allMenu = {
        sarapan: { items: [], time: "" },
        siang: { items: [], time: "" },
        malam: { items: [], time: "" },
      };
      showToast("Semua data direset", "success");
      renderAllPublic();
      if (adminLoggedIn) renderAdminPanel();
    } catch (e) {
      showToast("Gagal reset: " + e.message, "error");
    }
  }
}

// ===== NAVIGASI =====
function showPage(page) {
  document
    .querySelectorAll(".page")
    .forEach((p) => p.classList.remove("active"));
  const target = document.getElementById(`page-${page}`);
  if (target) target.classList.add("active");
  const titles = {
    home: "Beranda",
    pengumuman: "Pengumuman",
    menu: "Menu Makan",
    jadwal: "Jadwal",
    laundry: "Laundry",
    laporan: "Laporan",
    profil: "Profil",
    admin: "Admin Panel",
  };
  document.getElementById("pageIndicator").innerText = titles[page] || page;
  if (window.innerWidth < 992) toggleSidebar();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function toggleSidebar() {
  document.getElementById("sidebar").classList.toggle("open");
  document.getElementById("sidebarOverlay").classList.toggle("active");
}

function toggleTheme() {
  const html = document.documentElement;
  const isDark = html.getAttribute("data-theme") === "dark";
  html.setAttribute("data-theme", isDark ? "light" : "dark");
  const themeIcon = document.getElementById("themeIcon");
  const themeLabel = document.getElementById("themeLabel");
  if (isDark) {
    themeIcon.className = "fas fa-moon";
    themeLabel.innerText = "Mode Gelap";
  } else {
    themeIcon.className = "fas fa-sun";
    themeLabel.innerText = "Mode Terang";
  }
}

function switchMeal(meal) {
  currentMeal = meal;
  document
    .querySelectorAll(".meal-tab")
    .forEach((tab) => tab.classList.remove("active"));
  event.target.classList.add("active");
  renderPublicMenu();
}

// ===== TOAST =====
function showToast(message, type = "info") {
  const container = document.getElementById("toastContainer");
  const toast = document.createElement("div");
  toast.className = "toast";
  const icons = { success: "✅", error: "❌", warning: "⚠️", info: "ℹ️" };
  toast.innerHTML = `${icons[type] || "ℹ️"} ${escapeHtml(message)}`;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 3000);
}

function escapeHtml(str) {
  if (!str) return "";
  return String(str).replace(/[&<>]/g, function (m) {
    if (m === "&") return "&amp;";
    if (m === "<") return "&lt;";
    if (m === ">") return "&gt;";
    return m;
  });
}

// ===== GLOBAL =====
window.showPage = showPage;
window.toggleSidebar = toggleSidebar;
window.toggleTheme = toggleTheme;
window.showAdminPanel = showAdminPanel;
window.closeAdminModal = closeAdminModal;
window.verifyAdmin = verifyAdmin;
window.adminLogout = adminLogout;
window.openAnnModal = openAnnModal;
window.closeAnnModal = closeAnnModal;
window.saveAnnouncement = saveAnnouncement;
window.editAnnouncement = editAnnouncement;
window.deleteAnnouncement = deleteAnnouncement;
window.openEventModal = openEventModal;
window.closeEventModal = closeEventModal;
window.saveEvent = saveEvent;
window.editEvent = editEvent;
window.deleteEvent = deleteEvent;
window.submitLaundry = submitLaundry;
window.selectTimeSlot = selectTimeSlot;
window.finishLaundry = finishLaundry;
window.editLaundry = editLaundry;
window.deleteLaundry = deleteLaundry;
window.submitReport = submitReport;
window.updateReportStatus = updateReportStatus;
window.deleteReport = deleteReport;
window.resetAllData = resetAllData;
window.openDutyModal = openDutyModal;
window.closeDutyModal = closeDutyModal;
window.saveDuty = saveDuty;
window.saveMenuToFirebaseFromEditor = saveMenuToFirebaseFromEditor;
window.switchMeal = switchMeal;
