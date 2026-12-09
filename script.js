document.addEventListener("DOMContentLoaded", () => {
    const STORAGE_KEY = "miss_nails_tet_bookings_v1";

    // Cấu hình gửi thông báo về Gmail qua EmailJS
    // Thay 3 giá trị dưới đây bằng mã thật trên tài khoản EmailJS của bạn
    const EMAILJS_PUBLIC_KEY = "X8oX4iMcd-nooYxaU";
    const EMAILJS_SERVICE_ID = "service_hpi8k5g";
    const EMAILJS_TEMPLATE_ID = "template_ne3q7bt";

    if (EMAILJS_PUBLIC_KEY !== "YOUR_PUBLIC_KEY" && typeof emailjs !== "undefined") {
        emailjs.init(EMAILJS_PUBLIC_KEY);
    }

    // 1. HIỆU ỨNG HOA MAI HOA ĐÀO RƠI
    const petalsContainer = document.getElementById("petals-container");
    if (petalsContainer) {
        const flowers = ["🌼", "🌸", "💮"];
        setInterval(() => {
            const petal = document.createElement("div");
            petal.classList.add("petal");
            petal.innerText = flowers[Math.floor(Math.random() * flowers.length)];
            petal.style.left = Math.random() * 100 + "vw";
            petal.style.fontSize = Math.random() * 14 + 14 + "px";
            const duration = Math.random() * 5 + 5;
            petal.style.animationDuration = duration + "s";
            petalsContainer.appendChild(petal);
            setTimeout(() => petal.remove(), duration * 1000);
        }, 450);
    }

    // 2. TỰ ĐỘNG ĐIỀN MẪU NAIL TỪ TRANG BẢNG MẪU
    const sampleSelect = document.getElementById("selected-sample-select");
    if (sampleSelect) {
        const urlParams = new URLSearchParams(window.location.search);
        const chosenSample = urlParams.get("mau");
        if (chosenSample) {
            sampleSelect.value = chosenSample;
        }
    }

    // 3. QUẢN LÝ DANH SÁCH ĐÃ ĐẶT LỊCH & KIỂM TRA TRÙNG GIỜ
    function getBookings() {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) {
            const seedData = []; // Không còn lịch mẫu Ngọc Anh và Minh Thư
            localStorage.setItem(STORAGE_KEY, JSON.stringify(seedData));
            return seedData;
        }
        try {
            return JSON.parse(raw);
        } catch {
            return [];
        }
    }

    function saveBookings(list) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    }

    function formatDisplayDateTime(isoString) {
        const date = new Date(isoString);
        if (Number.isNaN(date.getTime())) return isoString;
        const dd = String(date.getDate()).padStart(2, "0");
        const mm = String(date.getMonth() + 1).padStart(2, "0");
        const yyyy = date.getFullYear();
        const hh = String(date.getHours()).padStart(2, "0");
        const min = String(date.getMinutes()).padStart(2, "0");
        return `${hh}:${min} - ${dd}/${mm}/${yyyy}`;
    }

    // Kiểm tra trùng giờ (trùng tuyệt đối hoặc cách nhau dưới 30 phút vì làm nail tốn thời gian)
    function findConflictingBooking(dateTimeValue, bookings) {
        const targetTime = new Date(dateTimeValue).getTime();
        if (Number.isNaN(targetTime)) return null;

        const BUFFER_MS = 30 * 60 * 1000; // 30 phút
        return bookings.find((item) => {
            const bookedTime = new Date(item.booking_date).getTime();
            if (Number.isNaN(bookedTime)) return false;
            return Math.abs(targetTime - bookedTime) < BUFFER_MS;
        }) || null;
    }

    const bookedListEl = document.getElementById("booked-list");
    const clearBookingsBtn = document.getElementById("clear-bookings-btn");
    const bookingDateInput = document.getElementById("booking-date");
    const conflictAlert = document.getElementById("conflict-alert");

    function renderBookedList() {
        if (!bookedListEl) return;
        const bookings = getBookings().sort(
            (a, b) => new Date(a.booking_date) - new Date(b.booking_date)
        );

        if (bookings.length === 0) {
            bookedListEl.innerHTML = `<p class="booked-note">Hiện chưa có lịch hẹn nào trong danh sách. Các khung giờ đang mở trống.</p>`;
            return;
        }

        bookedListEl.innerHTML = bookings
            .map(
                (item) => `
                <div class="booked-item">
                    <div>
                        <div class="booked-time">⏰ ${formatDisplayDateTime(item.booking_date)}</div>
                        <div class="booked-meta">Khách: <strong>${item.customer_name}</strong> • Mẫu: <strong>${item.nail_sample}</strong></div>
                    </div>
                    <span class="booked-badge">Đã có lịch</span>
                </div>
            `
            )
            .join("");
    }

    function checkAndShowConflict() {
        if (!bookingDateInput || !conflictAlert) return false;
        const val = bookingDateInput.value;
        if (!val) {
            conflictAlert.classList.add("hidden");
            conflictAlert.textContent = "";
            return false;
        }

        const conflict = findConflictingBooking(val, getBookings());
        if (conflict) {
            conflictAlert.classList.remove("hidden");
            conflictAlert.innerHTML = `⚠️ Bị trùng giờ! Khung giờ <strong>${formatDisplayDateTime(conflict.booking_date)}</strong> đã có lịch hẹn (cách nhau dưới 30 phút). Vui lòng chọn giờ khác!`;
            return true;
        }

        conflictAlert.classList.add("hidden");
        conflictAlert.textContent = "";
        return false;
    }

    if (bookingDateInput) {
        bookingDateInput.addEventListener("change", checkAndShowConflict);
        bookingDateInput.addEventListener("input", checkAndShowConflict);
    }

    if (clearBookingsBtn) {
        clearBookingsBtn.addEventListener("click", () => {
            localStorage.removeItem(STORAGE_KEY);
            renderBookedList();
            checkAndShowConflict();
        });
    }

    renderBookedList();

    // 4. TẢI ẢNH MẪU RIÊNG
    const fileInput = document.getElementById("custom-nail-upload");
    const previewContainer = document.getElementById("image-preview-container");
    const imagePreview = document.getElementById("image-preview");
    const removeImgBtn = document.getElementById("remove-img-btn");
    let uploadedFileName = "Không có";

    if (fileInput) {
        fileInput.addEventListener("change", function () {
            const file = this.files[0];
            if (file) {
                uploadedFileName = file.name;
                const reader = new FileReader();
                reader.onload = function (e) {
                    imagePreview.src = e.target.result;
                    previewContainer.classList.remove("hidden");
                    if (sampleSelect) sampleSelect.value = "Tự tải mẫu riêng";
                };
                reader.readAsDataURL(file);
            }
        });

        removeImgBtn.addEventListener("click", () => {
            fileInput.value = "";
            uploadedFileName = "Không có";
            imagePreview.src = "";
            previewContainer.classList.add("hidden");
        });
    }

    // 5. GỬI FORM, CHẶN TRÙNG GIỜ, XOAY VÒNG + TÍCH XANH & GỬI MAIL
    const bookingForm = document.getElementById("booking-form");
    if (bookingForm) {
        const statusModal = document.getElementById("status-modal");
        const loadingSpinner = document.getElementById("loading-spinner");
        const successCheckmark = document.getElementById("success-checkmark");
        const successDetail = document.getElementById("success-detail");
        const closeModalBtn = document.getElementById("close-modal-btn");

        bookingForm.addEventListener("submit", function (e) {
            e.preventDefault();

            const dateValue = bookingDateInput.value;
            const currentBookings = getBookings();
            const conflict = findConflictingBooking(dateValue, currentBookings);

            if (conflict) {
                checkAndShowConflict();
                alert(`Bị trùng giờ (${formatDisplayDateTime(conflict.booking_date)} đã có lịch). Vui lòng chọn giờ khác!`);
                bookingDateInput.focus();
                return;
            }

            statusModal.classList.remove("hidden");
            loadingSpinner.classList.remove("hidden");
            successCheckmark.classList.add("hidden");

            const newBooking = {
                customer_name: document.getElementById("customer-name").value.trim(),
                customer_phone: document.getElementById("customer-phone").value.trim(),
                booking_date: dateValue,
                nail_sample: sampleSelect.value,
                custom_file: uploadedFileName,
                customer_note: document.getElementById("customer-note").value.trim() || "Không có"
            };

            const finishBooking = (mailSent) => {
                currentBookings.push(newBooking);
                saveBookings(currentBookings);
                renderBookedList();

                loadingSpinner.classList.add("hidden");
                successCheckmark.classList.remove("hidden");
                successDetail.textContent = mailSent
                    ? `Đã lưu lịch hẹn lúc ${formatDisplayDateTime(newBooking.booking_date)} và gửi thông báo về mail thành công!`
                    : `Đã lưu lịch hẹn lúc ${formatDisplayDateTime(newBooking.booking_date)}. (Chưa cấu hình khóa EmailJS nên chưa gửi mail thật).`;

                bookingForm.reset();
                if (previewContainer) previewContainer.classList.add("hidden");
                if (conflictAlert) conflictAlert.classList.add("hidden");
                uploadedFileName = "Không có";
            };

            if (EMAILJS_PUBLIC_KEY !== "YOUR_PUBLIC_KEY" && typeof emailjs !== "undefined") {
                emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, newBooking)
                    .then(() => finishBooking(true))
                    .catch((err) => {
                        console.error("EmailJS Error:", err);
                        statusModal.classList.add("hidden");
                        alert("Không gửi được thông báo mail, vui lòng kiểm tra lại cấu hình EmailJS hoặc thử lại.");
                    });
            } else {
                setTimeout(() => finishBooking(false), 1500);
            }
        });

        if (closeModalBtn) {
            closeModalBtn.addEventListener("click", () => {
                statusModal.classList.add("hidden");
            });
        }
    }
});

function renderBookedList() {
    const bookedListEl = document.getElementById("booked-list");
    if (!bookedListEl) return;

    const bookings = getBookings();
    if (bookings.length === 0) {
        bookedListEl.innerHTML = `
            <div class="empty-booking">
                Chưa có lịch hẹn nào được đặt. Hãy là khách đầu tiên giữ chỗ đón Tết nhé!
            </div>
        `;
        return;
    }

    bookedListEl.innerHTML = bookings.map((item, index) => `
        <div class="booked-item">
            <div class="booked-item-top">
                <span class="booked-time">⏰ ${escapeHtml(item.datetime)}</span>
                <span class="booked-badge">#${bookings.length - index} • Đã đặt</span>
            </div>
            <div class="booked-item-info">
                <span><strong>Khách:</strong> ${escapeHtml(item.name)}</span>
                <span>• <strong>SĐT:</strong> ${escapeHtml(item.phone)}</span>
                <span>• <strong>Mẫu:</strong> ${escapeHtml(item.sample)}</span>
            </div>
            ${item.customFile ? `<div class="booked-note">📷 Ảnh mẫu: ${escapeHtml(item.customFile)}</div>` : ""}
            ${item.note ? `<div class="booked-note">📝 Ghi chú: ${escapeHtml(item.note)}</div>` : ""}
        </div>
    `).join("");
}

function escapeHtml(text) {
    return String(text || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

// Tự động chèn Footer dùng chung cho tất cả các trang
document.addEventListener("DOMContentLoaded", () => {
    if (!document.querySelector(".site-footer")) {
        const footerHTML = `
        <footer class="site-footer">
            <div class="footer-container">
                <div class="footer-col footer-brand">
                    <a href="index.html" class="footer-logo-link" title="Về trang chủ Miss.Nails">
                        <img src="avatar.png" alt="Miss.Nails" class="footer-logo">
                    </a>
                    <p class="footer-tagline">Tiệm nail thiết kế mùa Tết - Rạng rỡ đôi tay, đón xuân như ý.</p>
                    <p class="footer-copy">COPYRIGHT © 2026 - MISS.NAILS</p>
                </div>

                <div class="footer-col">
                    <h4>📍 Địa Chỉ &amp; Liên Hệ</h4>
                    <ul class="footer-info-list">
                        <li><strong>Địa chỉ:</strong> 105 Hưng Đạo Vương, hẻm 124, P. Trấn Biên, TP. Đồng Nai</li>
                        <li><strong>Hotline / Đặt lịch:</strong> 0945761767</li>
                        <li><strong>Email:</strong> nguyenvutankhang2006@gmail.com</li>
                        <li><strong>Giờ mở cửa:</strong> 08:00 - 21:00 (Tất cả các ngày Tết)</li>
                    </ul>
                </div>

                <div class="footer-col">
                    <h4>🌐 Kết Nối Với Miss.Nails</h4>
                    <div class="social-links">
                        <a href="https://www.facebook.com/share/1HDLkkct9Z/?mibextid=wwXIfr" target="_blank" rel="noopener" class="social-btn">Facebook</a>
                        <a href="https://www.tiktok.com/@miss.nails99?_r=1&_t=ZS-9C4wemMmlUq" target="_blank" rel="noopener" class="social-btn">TikTok</a>
                        <a href="https://zalo.me/0945761767" target="_blank" rel="noopener" class="social-btn">Zalo</a>
                        <a href="https://www.instagram.com/phuongthao2505?gwpx=MTg4OG14ZjN5cGJlMA%3D%3D&utm_source=qr" target="_blank" rel="noopener" class="social-btn">Instagram</a>
                    </div>
                </div>
            </div>
        </footer>`;
        document.body.insertAdjacentHTML("beforeend", footerHTML);
    }
});
