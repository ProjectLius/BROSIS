/* ========================================
   SMART ASRAMA - Script.js (FINAL STABLE)
   FULLY LOCALSTORAGE - TIDAK PERLU FIREBASE
   ======================================== */

// ===== STORAGE KEYS =====
const STORAGE = {
  ANNOUNCEMENTS: "smart_asrama_announcements",
  EVENTS: "smart_asrama_events",
  MENU: "smart_asrama_menu",
  LAUNDRY: "smart_asrama_laundry",
  REPORTS: "smart_asrama_reports",
  DUTY: "smart_asrama_duty",
};

// ===== DATA HELPERS =====
function getData(key, defaultValue = []) {
  const data = localStorage.getItem(key);
  if (!data) return defaultValue;
  try {
    return JSON.parse(data);
  } catch {
    return defaultValue;
  }
}

function setData(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

// Inisialisasi data kosong jika belum ada
if (!localStorage.getItem(STORAGE.ANNOUNCEMENTS))
  setData(STORAGE.ANNOUNCEMENTS, []);
if (!localStorage.getItem(STORAGE.EVENTS)) setData(STORAGE.EVENTS, []);
if (!localStorage.getItem(STORAGE.MENU)) {
  setData(STORAGE.MENU, {
    sarapan: { items: [], time: "" },
    siang: { items: [], time: "" },
    malam: { items: [], time: "" },
  });
}
if (!localStorage.getItem(STORAGE.LAUNDRY)) setData(STORAGE.LAUNDRY, []);
if (!localStorage.getItem(STORAGE.REPORTS)) setData(STORAGE.REPORTS, []);
if (!localStorage.getItem(STORAGE.DUTY)) {
  setData(STORAGE.DUTY, {
    Senin: { name: "", phone: "" },
    Selasa: { name: "", phone: "" },
    Rabu: { name: "", phone: "" },
    Kamis: { name: "", phone: "" },
    Jumat: { name: "", phone: "" },
    Sabtu: { name: "", phone: "" },
    Minggu: { name: "", phone: "" },
  });
}

// ===== STATE =====
let adminLoggedIn = false;
let currentMeal = "sarapan";
let selectedLaundryTime = "";
let editingAnnId = null;
let editingEventId = null;

// ===== LOADER =====
window.addEventListener("DOMContentLoaded", () => {
  setTimeout(() => {
    const loader = document.getElementById("loader");
    if (loader) loader.classList.add("hidden");
  }, 800);

  renderAllPublic();
  updateStats();
  if (sessionStorage.getItem("sa_admin") === "1") adminLoggedIn = true;
  setGreeting();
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

// ===== RENDER ALL PUBLIC =====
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
  document.getElementById("statPengumuman").innerText = getData(
    STORAGE.ANNOUNCEMENTS,
  ).length;
  document.getElementById("statKegiatan").innerText = getData(
    STORAGE.EVENTS,
  ).length;
  document.getElementById("statLaundry").innerText = getData(
    STORAGE.LAUNDRY,
  ).length;
  document.getElementById("statLaporan").innerText = getData(
    STORAGE.REPORTS,
  ).length;
}

function renderHomeWidgets() {
  const announcements = getData(STORAGE.ANNOUNCEMENTS);
  const events = getData(STORAGE.EVENTS);
  const homeAnnDiv = document.getElementById("homeAnnouncements");
  const homeEventsDiv = document.getElementById("homeEvents");

  if (announcements.length === 0) {
    homeAnnDiv.innerHTML =
      '<div class="empty-state"><i class="fas fa-inbox"></i>Belum ada pengumuman</div>';
  } else {
    homeAnnDiv.innerHTML = announcements
      .slice(0, 3)
      .map(
        (a) => `
      <div class="history-item"><strong>${escapeHtml(a.title)}</strong><div style="font-size:0.7rem;color:var(--text-muted);">${a.date}</div></div>
    `,
      )
      .join("");
  }

  if (events.length === 0) {
    homeEventsDiv.innerHTML =
      '<div class="empty-state"><i class="fas fa-calendar-times"></i>Belum ada kegiatan</div>';
  } else {
    const upcoming = events
      .sort((a, b) => new Date(a.date) - new Date(b.date))
      .slice(0, 3);
    homeEventsDiv.innerHTML = upcoming
      .map(
        (e) => `
      <div class="history-item"><strong>${escapeHtml(e.title)}</strong><div style="font-size:0.7rem;color:var(--text-muted);">${e.date} · ${e.time}</div></div>
    `,
      )
      .join("");
  }
}

function renderPublicAnnouncements() {
  const announcements = getData(STORAGE.ANNOUNCEMENTS);
  const container = document.getElementById("publicAnnouncements");
  if (!container) return;
  if (announcements.length === 0) {
    container.innerHTML =
      '<div class="empty-state"><i class="fas fa-bullhorn"></i>Belum ada pengumuman. Admin dapat menambahkan dari Dashboard Admin.</div>';
    return;
  }
  container.innerHTML = announcements
    .map(
      (a) => `
    <div class="announcement-item">
      <div style="display:flex;justify-content:space-between;align-items:start;margin-bottom:0.5rem;">
        <strong>${escapeHtml(a.title)}</strong>
        <span style="font-size:0.7rem;padding:2px 8px;background:var(--bg-tertiary);border-radius:99px;">${a.category || "Informasi"}</span>
      </div>
      <p style="font-size:0.85rem;color:var(--text-secondary);margin-bottom:0.5rem;">${escapeHtml(a.desc)}</p>
      <div style="font-size:0.7rem;color:var(--text-muted);"><i class="far fa-calendar-alt"></i> ${a.date}</div>
    </div>
  `,
    )
    .join("");
}

function renderPublicMenu() {
  const menuData = getData(STORAGE.MENU);
  const meal = menuData[currentMeal] || { items: [], time: "" };
  const container = document.getElementById("menuDisplay");
  if (!container) return;
  if (meal.items.length === 0) {
    container.innerHTML =
      '<div class="empty-state"><i class="fas fa-utensils"></i>Belum ada menu untuk sesi ini. Silakan admin mengisi menu.</div>';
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
  const events = getData(STORAGE.EVENTS);
  const container = document.getElementById("publicEvents");
  if (!container) return;
  if (events.length === 0) {
    container.innerHTML =
      '<div class="empty-state"><i class="fas fa-calendar-times"></i>Belum ada jadwal kegiatan. Tambahkan melalui admin panel.</div>';
    return;
  }
  const sorted = [...events].sort(
    (a, b) => new Date(a.date) - new Date(b.date),
  );
  container.innerHTML = sorted
    .map(
      (e) => `
    <div class="event-item">
      <div style="display:flex;gap:1rem;align-items:start;">
        <div style="text-align:center;min-width:60px;"><div style="font-size:1.5rem;font-weight:700;color:var(--accent);">${new Date(e.date).getDate()}</div><div style="font-size:0.7rem;color:var(--text-muted);">${new Date(e.date).toLocaleDateString("id-ID", { month: "short" })}</div></div>
        <div style="flex:1;"><h4 style="font-size:1rem;margin-bottom:0.25rem;">${escapeHtml(e.title)}</h4><div style="font-size:0.75rem;color:var(--text-muted);margin-bottom:0.25rem;"><i class="far fa-clock"></i> ${e.time} WIB &nbsp;|&nbsp;<i class="fas fa-map-marker-alt"></i> ${escapeHtml(e.location)}</div><span style="font-size:0.65rem;padding:2px 8px;background:var(--bg-tertiary);border-radius:99px;">${e.category || "Kegiatan"}</span></div>
      </div>
    </div>
  `,
    )
    .join("");
}

// ===== DUTY (PIKET MAKAN) =====
function getDutyData() {
  return getData(STORAGE.DUTY, {});
}
function setDutyData(data) {
  setData(STORAGE.DUTY, data);
}

function renderDutySchedule() {
  const dutyData = getDutyData();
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
    (day) => dutyData[day] && dutyData[day].name && dutyData[day].phone,
  );
  if (!hasData) {
    container.innerHTML =
      '<div class="empty-state"><i class="fas fa-users-slash"></i>Belum ada jadwal piket. Admin dapat mengisinya di Dashboard Admin.</div>';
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
      const duty = dutyData[day] || { name: "", phone: "" };
      const isToday = day === todayName;
      if (!duty.name || !duty.phone) {
        return `<div class="duty-card ${isToday ? "today" : ""}"><div class="duty-day">${day}</div><div class="duty-person">- Belum diatur -</div></div>`;
      }
      let phoneNumber = duty.phone.replace(/\D/g, "");
      if (phoneNumber.startsWith("0"))
        phoneNumber = "62" + phoneNumber.substring(1);
      if (!phoneNumber.startsWith("62")) phoneNumber = "62" + phoneNumber;
      const waMessage = encodeURIComponent(
        `Halo ${duty.name}, makanan untuk hari ${day} sudah tersedia. Silakan ambil di dapur umum. Terima kasih.`,
      );
      const waLink = `https://wa.me/${phoneNumber}?text=${waMessage}`;
      return `<div class="duty-card ${isToday ? "today" : ""}">
      <div class="duty-day">${day} ${isToday ? "🔥 Hari Ini" : ""}</div>
      <div class="duty-person"><i class="fas fa-user-check"></i> ${escapeHtml(duty.name)}</div>
      <a href="${waLink}" target="_blank" class="duty-phone" onclick="event.stopPropagation()"><i class="fab fa-whatsapp duty-wa-icon"></i> ${escapeHtml(duty.phone)} (Kirim Notifikasi)</a>
    </div>`;
    })
    .join("");
}

function renderAdminDuty() {
  const dutyData = getDutyData();
  const days = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"];
  const container = document.getElementById("adminDutyList");
  if (!container) return;
  container.innerHTML = days
    .map((day) => {
      const duty = dutyData[day] || { name: "", phone: "" };
      return `<div class="admin-list-item"><div style="flex:1;"><strong>${day}</strong><br><span style="font-size:0.7rem;">${duty.name ? duty.name : "Belum diisi"} | ${duty.phone ? duty.phone : "-"}</span></div><div class="admin-list-item-actions"><button class="btn-icon edit" onclick="openDutyModal('${day}')"><i class="fas fa-edit"></i></button></div></div>`;
    })
    .join("");
}

let editingDutyDay = null;
function openDutyModal(day = null) {
  editingDutyDay = day;
  const dutyData = getDutyData();
  const modal = document.getElementById("dutyModal");
  const title = document.getElementById("dutyModalTitle");
  if (day) {
    const duty = dutyData[day] || { name: "", phone: "" };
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
function saveDuty() {
  const day = document.getElementById("dutyDay").value;
  const name = document.getElementById("dutyName").value.trim();
  let phone = document.getElementById("dutyPhone").value.trim();
  if (!name || !phone) {
    showToast("Nama dan nomor WhatsApp harus diisi", "error");
    return;
  }
  const dutyData = getDutyData();
  dutyData[day] = { name, phone };
  setDutyData(dutyData);
  showToast(`Jadwal piket untuk hari ${day} berhasil disimpan`, "success");
  closeDutyModal();
  renderDutySchedule();
  renderAdminDuty();
}

// ==================== LAUNDRY (1 MESIN) ====================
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
  const bookings = getData(STORAGE.LAUNDRY);
  const isSlotTaken = (time) =>
    bookings.some(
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

function submitLaundry() {
  const name = document.getElementById("laundryName").value.trim();
  let phone = document.getElementById("laundryPhone").value.trim();
  const date = document.getElementById("laundryDate").value;
  const time = selectedLaundryTime;
  if (!name || !phone || !date || !time) {
    showToast("Lengkapi semua data (nama, nomor WA, tanggal, jam)", "error");
    return;
  }
  let cleanPhone = phone.replace(/\D/g, "");
  if (cleanPhone.startsWith("0")) cleanPhone = "62" + cleanPhone.substring(1);
  if (!cleanPhone.startsWith("62")) cleanPhone = "62" + cleanPhone;
  const bookings = getData(STORAGE.LAUNDRY);
  const existing = bookings.find(
    (b) => b.date === date && b.time === time && b.status === "Sedang Dipakai",
  );
  if (existing) {
    showToast("Slot waktu ini sudah dipesan oleh orang lain!", "error");
    return;
  }
  const newBooking = {
    id: Date.now(),
    name,
    phone: cleanPhone,
    date,
    time,
    status: "Sedang Dipakai",
    bookedAt: new Date().toISOString(),
  };
  bookings.push(newBooking);
  setData(STORAGE.LAUNDRY, bookings);
  showToast(
    `Booking berhasil! Mesin cuci untuk ${date} pukul ${time} dipakai oleh ${name}.`,
    "success",
  );
  document.getElementById("laundryName").value = "";
  document.getElementById("laundryPhone").value = "";
  document.getElementById("laundryDate").value = "";
  selectedLaundryTime = "";
  renderTimeSlots();
  renderLaundryHistory();
  updateMachineStatus();
  updateStats();
}

function renderLaundryHistory() {
  const bookings = getData(STORAGE.LAUNDRY);
  const container = document.getElementById("laundryHistory");
  if (!container) return;
  if (bookings.length === 0) {
    container.innerHTML =
      '<div class="empty-state"><i class="fas fa-tshirt"></i>Belum ada riwayat booking.</div>';
    return;
  }
  const sorted = [...bookings].reverse();
  container.innerHTML = sorted
    .map((b) => {
      const isActive = b.status === "Sedang Dipakai";
      return `
      <div class="history-item">
        <strong>${escapeHtml(b.name)}</strong> <span style="font-size:0.7rem;">(${b.phone})</span><br>
        <div>${b.date} · ${b.time}</div>
        <div style="font-size:0.75rem; color: ${isActive ? "var(--warning)" : "var(--success)"};">Status: ${b.status}</div>
        ${
          isActive
            ? `
          <div style="display:flex; gap:0.5rem; margin-top:0.5rem; flex-wrap:wrap;">
            <button class="btn-finish" onclick="finishLaundry(${b.id}, '${escapeHtml(b.name)}', '${b.phone}')">✅ Selesai</button>
            <button class="btn-edit" onclick="editLaundry(${b.id}, '${escapeHtml(b.name)}', '${b.phone}')">✏️ Edit</button>
            <button class="btn-delete" onclick="deleteLaundry(${b.id}, '${escapeHtml(b.name)}', '${b.phone}')">🗑️ Hapus</button>
          </div>
        `
            : ""
        }
      </div>
    `;
    })
    .join("");
}

function finishLaundry(bookingId, bookingName, bookingPhone) {
  const currentName = prompt("Masukkan nama Anda (sesuai saat booking):");
  const currentPhone = prompt(
    "Masukkan nomor WhatsApp Anda (sesuai saat booking):",
  );
  if (!currentName || !currentPhone) return;
  let cleanCurrent = currentPhone.replace(/\D/g, "");
  if (cleanCurrent.startsWith("0"))
    cleanCurrent = "62" + cleanCurrent.substring(1);
  if (!cleanCurrent.startsWith("62")) cleanCurrent = "62" + cleanCurrent;
  let cleanBooking = bookingPhone.replace(/\D/g, "");
  if (cleanBooking.startsWith("0"))
    cleanBooking = "62" + cleanBooking.substring(1);
  if (!cleanBooking.startsWith("62")) cleanBooking = "62" + cleanBooking;
  if (currentName !== bookingName || cleanCurrent !== cleanBooking) {
    showToast("Nama atau nomor WA tidak cocok dengan booking!", "error");
    return;
  }
  let bookings = getData(STORAGE.LAUNDRY);
  const index = bookings.findIndex((b) => b.id === bookingId);
  if (index !== -1 && bookings[index].status === "Sedang Dipakai") {
    bookings[index].status = "Selesai";
    setData(STORAGE.LAUNDRY, bookings);
    showToast(
      "Terima kasih! Laundry selesai. Mesin sekarang tersedia.",
      "success",
    );
    renderLaundryHistory();
    renderTimeSlots();
    updateMachineStatus();
  } else {
    showToast("Booking tidak ditemukan atau sudah selesai.", "error");
  }
}

function editLaundry(bookingId, bookingName, bookingPhone) {
  const currentName = prompt("Masukkan nama Anda (sesuai saat booking):");
  const currentPhone = prompt(
    "Masukkan nomor WhatsApp Anda (sesuai saat booking):",
  );
  if (!currentName || !currentPhone) return;
  let cleanCurrent = currentPhone.replace(/\D/g, "");
  if (cleanCurrent.startsWith("0"))
    cleanCurrent = "62" + cleanCurrent.substring(1);
  if (!cleanCurrent.startsWith("62")) cleanCurrent = "62" + cleanCurrent;
  let cleanBooking = bookingPhone.replace(/\D/g, "");
  if (cleanBooking.startsWith("0"))
    cleanBooking = "62" + cleanBooking.substring(1);
  if (!cleanBooking.startsWith("62")) cleanBooking = "62" + cleanBooking;
  if (currentName !== bookingName || cleanCurrent !== cleanBooking) {
    showToast("Nama atau nomor WA tidak cocok!", "error");
    return;
  }
  let bookings = getData(STORAGE.LAUNDRY);
  const booking = bookings.find((b) => b.id === bookingId);
  if (!booking || booking.status !== "Sedang Dipakai") {
    showToast("Booking tidak dapat diedit karena sudah selesai.", "error");
    return;
  }
  const newDate = prompt("Masukkan tanggal baru (YYYY-MM-DD):", booking.date);
  if (!newDate) return;
  const newTime = prompt(
    "Masukkan jam baru (HH:MM), contoh 14:00:",
    booking.time,
  );
  if (!newTime) return;
  const existing = bookings.find(
    (b) =>
      b.id !== bookingId &&
      b.date === newDate &&
      b.time === newTime &&
      b.status === "Sedang Dipakai",
  );
  if (existing) {
    showToast("Slot baru sudah dipakai orang lain!", "error");
    return;
  }
  booking.date = newDate;
  booking.time = newTime;
  setData(STORAGE.LAUNDRY, bookings);
  showToast("Booking berhasil diubah!", "success");
  renderLaundryHistory();
  renderTimeSlots();
  updateMachineStatus();
}

function deleteLaundry(bookingId, bookingName, bookingPhone) {
  const currentName = prompt("Masukkan nama Anda (sesuai saat booking):");
  const currentPhone = prompt(
    "Masukkan nomor WhatsApp Anda (sesuai saat booking):",
  );
  if (!currentName || !currentPhone) return;
  let cleanCurrent = currentPhone.replace(/\D/g, "");
  if (cleanCurrent.startsWith("0"))
    cleanCurrent = "62" + cleanCurrent.substring(1);
  if (!cleanCurrent.startsWith("62")) cleanCurrent = "62" + cleanCurrent;
  let cleanBooking = bookingPhone.replace(/\D/g, "");
  if (cleanBooking.startsWith("0"))
    cleanBooking = "62" + cleanBooking.substring(1);
  if (!cleanBooking.startsWith("62")) cleanBooking = "62" + cleanBooking;
  if (currentName !== bookingName || cleanCurrent !== cleanBooking) {
    showToast("Nama atau nomor WA tidak cocok!", "error");
    return;
  }
  let bookings = getData(STORAGE.LAUNDRY);
  const index = bookings.findIndex((b) => b.id === bookingId);
  if (index !== -1 && bookings[index].status === "Sedang Dipakai") {
    bookings.splice(index, 1);
    setData(STORAGE.LAUNDRY, bookings);
    showToast("Booking berhasil dihapus.", "success");
    renderLaundryHistory();
    renderTimeSlots();
    updateMachineStatus();
  } else {
    showToast("Booking tidak ditemukan atau sudah selesai.", "error");
  }
}

function updateMachineStatus() {
  const bookings = getData(STORAGE.LAUNDRY);
  const activeBooking = bookings.find((b) => b.status === "Sedang Dipakai");
  const statusTextEl = document.getElementById("machineStatusText");
  if (!statusTextEl) return;
  if (activeBooking) {
    statusTextEl.innerHTML = `Sedang Dipakai oleh ${escapeHtml(activeBooking.name)}<br><small>${activeBooking.date} pukul ${activeBooking.time}</small>`;
    statusTextEl.style.fontSize = "1rem";
  } else {
    statusTextEl.innerHTML = "Tersedia";
    statusTextEl.style.fontSize = "1.4rem";
  }
}

document.addEventListener("change", (e) => {
  if (e.target.id === "laundryDate") {
    selectedLaundryTime = "";
    renderTimeSlots();
  }
});

// ===== REPORT =====
function submitReport() {
  const name = document.getElementById("reportName").value;
  const room = document.getElementById("reportRoom").value;
  const location = document.getElementById("reportLocation").value;
  const type = document.getElementById("reportType").value;
  const desc = document.getElementById("reportDesc").value;
  if (!name || !room || !location || !type || !desc) {
    showToast("Lengkapi semua kolom", "error");
    return;
  }
  const report = {
    id: Date.now(),
    name,
    room,
    location,
    type,
    desc,
    status: "Menunggu Ditinjau",
    date: new Date().toLocaleDateString("id-ID"),
  };
  const reports = getData(STORAGE.REPORTS);
  reports.unshift(report);
  setData(STORAGE.REPORTS, reports);
  showToast("Laporan berhasil dikirim!", "success");
  document.getElementById("reportName").value = "";
  document.getElementById("reportRoom").value = "";
  document.getElementById("reportLocation").value = "";
  document.getElementById("reportType").value = "";
  document.getElementById("reportDesc").value = "";
  renderReportHistory();
  updateStats();
}

function renderReportHistory() {
  const reports = getData(STORAGE.REPORTS);
  const container = document.getElementById("reportHistory");
  if (!container) return;
  if (reports.length === 0) {
    container.innerHTML =
      '<div class="empty-state"><i class="fas fa-tools"></i>Belum ada laporan kerusakan</div>';
    return;
  }
  container.innerHTML = reports
    .map(
      (r) => `
    <div class="history-item">
      <strong>${escapeHtml(r.type)} - ${escapeHtml(r.location)}</strong><div>${r.date}</div>
      <div style="font-size:0.7rem;color:var(--text-muted);">${escapeHtml(r.desc.substring(0, 60))}${r.desc.length > 60 ? "..." : ""}</div>
      <div style="font-size:0.7rem;color:var(--warning);margin-top:4px;">${r.status}</div>
    </div>
  `,
    )
    .join("");
}

// ===== ADMIN PANEL (tanpa laundry) =====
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
    showToast("Login berhasil! Selamat datang Admin", "success");
  } else showToast("Password salah!", "error");
}
function adminLogout() {
  adminLoggedIn = false;
  sessionStorage.removeItem("sa_admin");
  showPage("home");
  showToast("Berhasil keluar dari mode Admin", "info");
}

function renderAdminPanel() {
  renderAdminAnnouncements();
  renderAdminMenuEditor();
  renderAdminEvents();
  renderAdminReports();
  renderAdminDuty();
}

function renderAdminAnnouncements() {
  const announcements = getData(STORAGE.ANNOUNCEMENTS);
  const container = document.getElementById("adminAnnouncements");
  if (!container) return;
  if (announcements.length === 0) {
    container.innerHTML =
      '<div class="empty-state"><i class="fas fa-inbox"></i>Belum ada pengumuman</div>';
    return;
  }
  container.innerHTML = announcements
    .map(
      (a) => `
    <div class="admin-list-item">
      <div style="flex:1;"><strong>${escapeHtml(a.title)}</strong><div style="font-size:0.7rem;color:var(--text-muted);">${a.date} · ${a.category || "Informasi"}</div></div>
      <div class="admin-list-item-actions">
        <button class="btn-icon edit" onclick="editAnnouncement(${a.id})"><i class="fas fa-edit"></i></button>
        <button class="btn-icon del" onclick="deleteAnnouncement(${a.id})"><i class="fas fa-trash"></i></button>
      </div>
    </div>
  `,
    )
    .join("");
}

function renderAdminMenuEditor() {
  const menuData = getData(STORAGE.MENU);
  const container = document.getElementById("adminMenuEditor");
  if (!container) return;
  container.innerHTML = `
    <div><label>🍳 Sarapan</label><input type="text" id="sarapanTime" class="input-modern" placeholder="Jam" value="${menuData.sarapan.time || ""}"><textarea id="sarapanItems" class="input-modern" rows="2" placeholder="Menu (pisah koma)">${menuData.sarapan.items.join(", ")}</textarea><button class="btn-primary" onclick="saveMenu('sarapan')">Simpan Sarapan</button></div>
    <div><label>☀️ Makan Siang</label><input type="text" id="siangTime" class="input-modern" placeholder="Jam" value="${menuData.siang.time || ""}"><textarea id="siangItems" class="input-modern" rows="2" placeholder="Menu (pisah koma)">${menuData.siang.items.join(", ")}</textarea><button class="btn-primary" onclick="saveMenu('siang')">Simpan Siang</button></div>
    <div><label>🌙 Makan Malam</label><input type="text" id="malamTime" class="input-modern" placeholder="Jam" value="${menuData.malam.time || ""}"><textarea id="malamItems" class="input-modern" rows="2" placeholder="Menu (pisah koma)">${menuData.malam.items.join(", ")}</textarea><button class="btn-primary" onclick="saveMenu('malam')">Simpan Malam</button></div>
  `;
}

function saveMenu(meal) {
  const time = document.getElementById(`${meal}Time`).value;
  const itemsRaw = document.getElementById(`${meal}Items`).value;
  const items = itemsRaw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const menuData = getData(STORAGE.MENU);
  menuData[meal] = { time, items, note: "" };
  setData(STORAGE.MENU, menuData);
  showToast(`Menu ${meal} berhasil disimpan`, "success");
  renderPublicMenu();
}

function renderAdminEvents() {
  const events = getData(STORAGE.EVENTS);
  const container = document.getElementById("adminEvents");
  if (!container) return;
  if (events.length === 0) {
    container.innerHTML =
      '<div class="empty-state"><i class="fas fa-calendar-times"></i>Belum ada kegiatan</div>';
    return;
  }
  container.innerHTML = events
    .map(
      (e) => `
    <div class="admin-list-item">
      <div style="flex:1;"><strong>${escapeHtml(e.title)}</strong><div style="font-size:0.7rem;color:var(--text-muted);">${e.date} · ${e.time} · ${e.location}</div></div>
      <div class="admin-list-item-actions">
        <button class="btn-icon edit" onclick="editEvent(${e.id})"><i class="fas fa-edit"></i></button>
        <button class="btn-icon del" onclick="deleteEvent(${e.id})"><i class="fas fa-trash"></i></button>
      </div>
    </div>
  `,
    )
    .join("");
}

function renderAdminReports() {
  const reports = getData(STORAGE.REPORTS);
  const container = document.getElementById("adminReportsList");
  if (!container) return;
  if (reports.length === 0) {
    container.innerHTML =
      '<div class="empty-state"><i class="fas fa-tools"></i>Belum ada laporan</div>';
    return;
  }
  container.innerHTML = reports
    .map(
      (r) => `
    <div class="admin-list-item">
      <div style="flex:1;">
        <strong>${escapeHtml(r.name)} - Kamar ${escapeHtml(r.room)}</strong>
        <div>${r.type} · ${r.location}</div>
        <div style="font-size:0.7rem;">${escapeHtml(r.desc.substring(0, 50))}...</div>
        <select onchange="updateReportStatus(${r.id}, this.value)" style="margin-top:4px;padding:2px 8px;border-radius:8px;background:var(--bg-tertiary);border:1px solid var(--border);">
          <option value="Menunggu Ditinjau" ${r.status === "Menunggu Ditinjau" ? "selected" : ""}>⏳ Menunggu</option>
          <option value="Sedang Diproses" ${r.status === "Sedang Diproses" ? "selected" : ""}>🔧 Diproses</option>
          <option value="Selesai" ${r.status === "Selesai" ? "selected" : ""}>✅ Selesai</option>
        </select>
      </div>
      <button class="btn-icon del" onclick="deleteReport(${r.id})"><i class="fas fa-trash"></i></button>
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
    document.getElementById("annTitle").value = ann.title;
    document.getElementById("annDate").value = ann.date;
    document.getElementById("annCategory").value = ann.category || "Penting";
    document.getElementById("annDesc").value = ann.desc;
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
function saveAnnouncement() {
  const title = document.getElementById("annTitle").value;
  const date = document.getElementById("annDate").value;
  const category = document.getElementById("annCategory").value;
  const desc = document.getElementById("annDesc").value;
  if (!title || !desc) {
    showToast("Judul dan deskripsi wajib diisi", "error");
    return;
  }
  let announcements = getData(STORAGE.ANNOUNCEMENTS);
  if (editingAnnId) {
    announcements = announcements.map((a) =>
      a.id === editingAnnId ? { ...a, title, date, category, desc } : a,
    );
    showToast("Pengumuman berhasil diperbarui", "success");
  } else {
    announcements.unshift({ id: Date.now(), title, date, category, desc });
    showToast("Pengumuman berhasil ditambahkan", "success");
  }
  setData(STORAGE.ANNOUNCEMENTS, announcements);
  closeAnnModal();
  renderAllPublic();
  renderAdminAnnouncements();
}
function editAnnouncement(id) {
  const ann = getData(STORAGE.ANNOUNCEMENTS).find((a) => a.id === id);
  if (ann) openAnnModal(ann);
}
function deleteAnnouncement(id) {
  if (confirm("Hapus pengumuman ini?")) {
    let announcements = getData(STORAGE.ANNOUNCEMENTS).filter(
      (a) => a.id !== id,
    );
    setData(STORAGE.ANNOUNCEMENTS, announcements);
    renderAllPublic();
    renderAdminAnnouncements();
    showToast("Pengumuman dihapus", "info");
  }
}

function openEventModal(ev = null) {
  editingEventId = ev?.id || null;
  document.getElementById("eventModalTitle").innerText = ev
    ? "Edit Kegiatan"
    : "Tambah Kegiatan";
  if (ev) {
    document.getElementById("eventTitle").value = ev.title;
    document.getElementById("eventDate").value = ev.date;
    document.getElementById("eventTime").value = ev.time;
    document.getElementById("eventLocation").value = ev.location;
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
function saveEvent() {
  const title = document.getElementById("eventTitle").value;
  const date = document.getElementById("eventDate").value;
  const time = document.getElementById("eventTime").value;
  const location = document.getElementById("eventLocation").value;
  const category = document.getElementById("eventCategory").value;
  if (!title || !date || !time || !location) {
    showToast("Lengkapi semua kolom", "error");
    return;
  }
  let events = getData(STORAGE.EVENTS);
  if (editingEventId) {
    events = events.map((e) =>
      e.id === editingEventId
        ? { ...e, title, date, time, location, category }
        : e,
    );
    showToast("Kegiatan berhasil diperbarui", "success");
  } else {
    events.push({ id: Date.now(), title, date, time, location, category });
    showToast("Kegiatan berhasil ditambahkan", "success");
  }
  setData(STORAGE.EVENTS, events);
  closeEventModal();
  renderAllPublic();
  renderAdminEvents();
}
function editEvent(id) {
  const ev = getData(STORAGE.EVENTS).find((e) => e.id === id);
  if (ev) openEventModal(ev);
}
function deleteEvent(id) {
  if (confirm("Hapus kegiatan ini?")) {
    let events = getData(STORAGE.EVENTS).filter((e) => e.id !== id);
    setData(STORAGE.EVENTS, events);
    renderAllPublic();
    renderAdminEvents();
    showToast("Kegiatan dihapus", "info");
  }
}

function updateReportStatus(id, status) {
  let reports = getData(STORAGE.REPORTS).map((r) =>
    r.id === id ? { ...r, status } : r,
  );
  setData(STORAGE.REPORTS, reports);
  renderReportHistory();
  renderAdminReports();
  showToast("Status laporan diperbarui", "success");
}
function deleteReport(id) {
  if (confirm("Hapus laporan ini?")) {
    let reports = getData(STORAGE.REPORTS).filter((r) => r.id !== id);
    setData(STORAGE.REPORTS, reports);
    renderAllPublic();
    renderAdminReports();
    showToast("Laporan dihapus", "info");
  }
}

function resetAllData() {
  if (
    confirm(
      "⚠️ PERINGATAN: Ini akan menghapus SEMUA data (pengumuman, kegiatan, menu, laundry, laporan, piket). Lanjutkan?",
    )
  ) {
    setData(STORAGE.ANNOUNCEMENTS, []);
    setData(STORAGE.EVENTS, []);
    setData(STORAGE.MENU, {
      sarapan: { items: [], time: "" },
      siang: { items: [], time: "" },
      malam: { items: [], time: "" },
    });
    setData(STORAGE.LAUNDRY, []);
    setData(STORAGE.REPORTS, []);
    setData(STORAGE.DUTY, {
      Senin: { name: "", phone: "" },
      Selasa: { name: "", phone: "" },
      Rabu: { name: "", phone: "" },
      Kamis: { name: "", phone: "" },
      Jumat: { name: "", phone: "" },
      Sabtu: { name: "", phone: "" },
      Minggu: { name: "", phone: "" },
    });
    renderAllPublic();
    if (adminLoggedIn) renderAdminPanel();
    showToast("Semua data telah direset", "success");
  }
}

// ===== NAVIGATION =====
function showPage(page) {
  document
    .querySelectorAll(".page")
    .forEach((p) => p.classList.remove("active"));
  document.getElementById(`page-${page}`).classList.add("active");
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
  return String(str).replace(/[&<>]/g, (m) =>
    m === "&" ? "&amp;" : m === "<" ? "&lt;" : "&gt;",
  );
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
window.saveMenu = saveMenu;
window.switchMeal = switchMeal;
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
