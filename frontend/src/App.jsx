import React, { useState, useEffect } from "react";

const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api";

const FALLBACK_POSTERS = [
  "https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&w=600&q=85",
  "https://images.unsplash.com/photo-1626814026160-2237a95fc5a0?auto=format&fit=crop&w=600&q=85",
  "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=600&q=85",
  "https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?auto=format&fit=crop&w=600&q=85",
];

const getSafePoster = (url, index = 0) => {
  if (!url || !url.trim()) {
    return FALLBACK_POSTERS[index % FALLBACK_POSTERS.length];
  }
  return url.trim();
};

export default function App() {
  const [token, setToken] = useState(localStorage.getItem("cb_token") || "");
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem("cb_user");
    return saved ? JSON.parse(saved) : null;
  });
  const [activeTab, setActiveTab] = useState("booking");

  // Auth
  const [authMode, setAuthMode] = useState("login");
  const [authForm, setAuthForm] = useState({ full_name: "", email: "", password: "" });
  const [authError, setAuthError] = useState("");

  // Catalog & Booking
  const [cinemasRooms, setCinemasRooms] = useState([]);
  const [selectedCinemaId, setSelectedCinemaId] = useState("");
  const [movies, setMovies] = useState([]);
  const [genreFilter, setGenreFilter] = useState("");
  const [selectedMovie, setSelectedMovie] = useState(null);
  const [showtimes, setShowtimes] = useState([]);
  const [selectedShowtime, setSelectedShowtime] = useState(null);

  const [seats, setSeats] = useState([]);
  const [selectedSeatIds, setSelectedSeatIds] = useState([]);
  const [combos, setCombos] = useState([]);
  const [promoCodes, setPromoCodes] = useState([]);
  const [comboQuantities, setComboQuantities] = useState({});
  const [discountCode, setDiscountCode] = useState("");
  const [holdOrder, setHoldOrder] = useState(null);
  const [paymentResult, setPaymentResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");

  // History, Staff & Admin
  const [myBookings, setMyBookings] = useState([]);
  const [scanCode, setScanCode] = useState("");
  const [scanResult, setScanResult] = useState(null);
  const [report, setReport] = useState(null);
  const [cancelShowtimeId, setCancelShowtimeId] = useState("");
  const [cancelReason, setCancelReason] = useState("Sự cố kỹ thuật phòng chiếu / mất điện");
  const [uploadingPoster, setUploadingPoster] = useState(false);
  const [editingMovie, setEditingMovie] = useState(null);

  const [newMovie, setNewMovie] = useState({
    title: "",
    genre: "Hanh dong",
    duration_minutes: 120,
    release_date: "2026-12-25",
    poster_url: "",
    description: "",
  });
  const [newShowtime, setNewShowtime] = useState({
    movie_id: 1,
    room_id: 1,
    start_time: "2026-12-21T19:00",
    cleaning_buffer_minutes: 15,
    base_price: 80000,
  });

  const authHeaders = token
    ? { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }
    : { "Content-Type": "application/json" };

  const saveSession = (data) => {
    setToken(data.access_token);
    setUser(data.user);
    localStorage.setItem("cb_token", data.access_token);
    localStorage.setItem("cb_user", JSON.stringify(data.user));
    setAuthError("");
    setActiveTab("booking");
  };

  const logout = () => {
    setToken("");
    setUser(null);
    localStorage.removeItem("cb_token");
    localStorage.removeItem("cb_user");
    setActiveTab("booking");
  };

  const quickLogin = async (email, password) => {
    const res = await fetch(`${API_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (res.ok) saveSession(data);
    else setAuthError(data.detail || "Lỗi đăng nhập");
  };

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError("");
    const endpoint = authMode === "login" ? "/auth/login" : "/auth/register";
    const res = await fetch(`${API_URL}${endpoint}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(authForm),
    });
    const data = await res.json();
    if (res.ok) saveSession(data);
    else setAuthError(data.detail || "Thao tác thất bại");
  };

  const loadInitialData = async () => {
    const [crRes, extRes] = await Promise.all([
      fetch(`${API_URL}/cinemas-rooms`),
      fetch(`${API_URL}/catalog-extras`),
    ]);
    if (crRes.ok) setCinemasRooms(await crRes.json());
    if (extRes.ok) {
      const ext = await extRes.json();
      setCombos(ext.combos || []);
      setPromoCodes(ext.promo_codes || []);
    }
  };

  const fetchMovies = async (genre = "") => {
    const url = genre ? `${API_URL}/movies?genre=${encodeURIComponent(genre)}` : `${API_URL}/movies`;
    const res = await fetch(url);
    if (res.ok) setMovies(await res.json());
  };

  useEffect(() => {
    loadInitialData();
  }, []);

  useEffect(() => {
    fetchMovies(genreFilter);
  }, [genreFilter]);

  const uniqueCinemas = Array.from(
    new Map(cinemasRooms.map((item) => [item.cinema_id, { id: item.cinema_id, name: item.cinema_name }])).values()
  );

  const handleSelectMovie = async (movie) => {
    setSelectedMovie(movie);
    setSelectedShowtime(null);
    setSeats([]);
    setSelectedSeatIds([]);
    setHoldOrder(null);
    setPaymentResult(null);
    setErrorMsg("");
    const url = selectedCinemaId
      ? `${API_URL}/movies/${movie.id}/showtimes?cinema_id=${selectedCinemaId}`
      : `${API_URL}/movies/${movie.id}/showtimes`;
    const res = await fetch(url);
    if (res.ok) setShowtimes(await res.json());
  };

  const handleSelectShowtime = async (st) => {
    setSelectedShowtime(st);
    setSelectedSeatIds([]);
    setHoldOrder(null);
    setPaymentResult(null);
    setErrorMsg("");
    const res = await fetch(`${API_URL}/showtimes/${st.id}/seats`);
    if (res.ok) setSeats(await res.json());
  };

  const toggleSeat = (seat) => {
    if (seat.status !== "AVAILABLE" || holdOrder) return;
    setSelectedSeatIds((prev) =>
      prev.includes(seat.id) ? prev.filter((id) => id !== seat.id) : [...prev, seat.id]
    );
  };

  const getSeatSurcharge = (type) => (type === "VIP" ? 25000 : type === "COUPLE" ? 60000 : 0);

  const previewTotal = () => {
    if (!selectedShowtime) return 0;
    const seatSum = selectedSeatIds.reduce((sum, id) => {
      const s = seats.find((item) => item.id === id);
      return s ? sum + Number(selectedShowtime.base_price) + getSeatSurcharge(s.seat_type) : sum;
    }, 0);
    const comboSum = combos.reduce((sum, c) => sum + Number(c.price) * (comboQuantities[c.id] || 0), 0);
    return seatSum + comboSum;
  };

  const handleHoldSeats = async () => {
    setErrorMsg("");
    if (!user) {
      setErrorMsg("Vui lòng chọn 'Demo Member' hoặc đăng nhập tài khoản ở thanh trên cùng trước khi giữ ghế.");
      return;
    }
    const comboPayload = Object.entries(comboQuantities)
      .filter(([, qty]) => qty > 0)
      .map(([id, qty]) => ({ combo_id: Number(id), quantity: qty }));

    const res = await fetch(`${API_URL}/bookings/hold`, {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({
        showtime_id: selectedShowtime.id,
        seat_ids: selectedSeatIds,
        combos: comboPayload,
        discount_code: discountCode.trim() || null,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErrorMsg(data.detail || "Không thể giữ ghế");
      return;
    }
    setHoldOrder(data);
    const sRes = await fetch(`${API_URL}/showtimes/${selectedShowtime.id}/seats`);
    if (sRes.ok) setSeats(await sRes.json());
  };

  const handlePayment = async (simulateFail) => {
    setErrorMsg("");
    const res = await fetch(`${API_URL}/bookings/${holdOrder.booking_id}/pay`, {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({ payment_method: "QR_BANKING", simulate_fail: simulateFail }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErrorMsg(data.detail || "Lỗi thanh toán");
      return;
    }
    setPaymentResult(data);
    setHoldOrder(null);
    setSelectedSeatIds([]);
    setComboQuantities({});
    const sRes = await fetch(`${API_URL}/showtimes/${selectedShowtime.id}/seats`);
    if (sRes.ok) setSeats(await sRes.json());
  };

  const fetchMyHistory = async () => {
    const res = await fetch(`${API_URL}/bookings/my-history`, { headers: authHeaders });
    if (res.ok) setMyBookings(await res.json());
  };

  const fetchReport = async () => {
    const res = await fetch(`${API_URL}/admin/revenue-report`, { headers: authHeaders });
    if (res.ok) setReport(await res.json());
  };

  const handleScanTicket = async (e) => {
    e.preventDefault();
    setScanResult(null);
    const res = await fetch(`${API_URL}/staff/checkin`, {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({ ticket_code: scanCode }),
    });
    const data = await res.json();
    setScanResult({ ok: res.ok, data });
  };

  const uploadPosterFile = async (file, onDone) => {
    if (!file) return;
    setUploadingPoster(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch(`${API_URL}/upload/poster`, {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: formData,
      });
      const data = await res.json();
      if (res.ok && data.poster_url) {
        onDone(data.poster_url);
      } else {
        alert(data.detail || "Không thể tải ảnh lên");
      }
    } finally {
      setUploadingPoster(false);
    }
  };

  const handleCreateMovie = async (e) => {
    e.preventDefault();
    const res = await fetch(`${API_URL}/movies`, {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({ ...newMovie, duration_minutes: Number(newMovie.duration_minutes) }),
    });
    const data = await res.json();
    if (res.ok) {
      alert("Đã thêm phim mới thành công!");
      setNewMovie({ ...newMovie, title: "", poster_url: "", description: "" });
      fetchMovies(genreFilter);
      fetchReport();
    } else alert(data.detail);
  };

  const handleUpdateMovie = async (e) => {
    e.preventDefault();
    if (!editingMovie) return;
    const res = await fetch(`${API_URL}/movies/${editingMovie.id}`, {
      method: "PUT",
      headers: authHeaders,
      body: JSON.stringify({
        title: editingMovie.title,
        genre: editingMovie.genre,
        duration_minutes: Number(editingMovie.duration_minutes),
        release_date: String(editingMovie.release_date).slice(0, 10),
        poster_url: editingMovie.poster_url || "",
        description: editingMovie.description || "",
      }),
    });
    const data = await res.json();
    if (res.ok) {
      alert("Đã cập nhật thông tin và ảnh phim!");
      setEditingMovie(null);
      fetchMovies(genreFilter);
      fetchReport();
    } else alert(data.detail || "Cập nhật thất bại");
  };

  const handleCreateShowtime = async (e) => {
    e.preventDefault();
    const res = await fetch(`${API_URL}/showtimes`, {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({
        movie_id: Number(newShowtime.movie_id),
        room_id: Number(newShowtime.room_id),
        start_time: newShowtime.start_time.replace("T", " ") + ":00",
        cleaning_buffer_minutes: Number(newShowtime.cleaning_buffer_minutes),
        base_price: Number(newShowtime.base_price),
      }),
    });
    const data = await res.json();
    if (res.ok) alert("Tạo suất chiếu thành công!");
    else alert(data.detail);
  };

  const handleEmergencyCancel = async (e) => {
    e.preventDefault();
    const res = await fetch(`${API_URL}/admin/showtimes/${cancelShowtimeId}/emergency-cancel`, {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({ reason: cancelReason }),
    });
    const data = await res.json();
    if (res.ok) {
      alert(`Đã hủy suất #${data.showtime_id} và hoàn tiền tự động ${data.refunded_bookings} đơn đã thanh toán!`);
      fetchReport();
    } else alert(data.detail);
  };

  const seatsByRow = seats.reduce((acc, s) => {
    acc[s.seat_row] = acc[s.seat_row] || [];
    acc[s.seat_row].push(s);
    return acc;
  }, {});

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F7F4] text-slate-800 font-sans">
      {/* Top Promo Strip kiểu Beta / Lotte */}
      <div className="bg-gradient-to-r from-[#B91C1C] via-[#DC2626] to-[#0284C7] text-white text-xs py-1.5 px-4 text-center font-medium tracking-wide">
        ƯU ĐÃI THÀNH VIÊN MỚI: Nhập mã <span className="bg-amber-300 text-slate-900 font-bold px-1.5 py-0.5 rounded mx-1">GIAM20</span> giảm ngay 20% cho đơn từ 150.000đ • Bắp nước Combo chỉ từ 65K
      </div>

      {/* Main Header kiểu CGV / Lotte */}
      <header className="bg-white border-b border-slate-200 shadow-sm sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-8">
            <div onClick={() => setActiveTab("booking")} className="cursor-pointer flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#E11D48] to-[#B91C1C] flex items-center justify-center text-white font-black text-lg shadow-md shadow-red-500/20">
                CB
              </div>
              <div>
                <div className="text-xl font-black tracking-tight text-slate-900 leading-none">
                  CINE<span className="text-[#DC2626]">BOOKING</span>
                </div>
                <div className="text-[10px] font-bold uppercase tracking-widest text-sky-600 mt-0.5">
                  Cinemas & Entertainment
                </div>
              </div>
            </div>

            <nav className="flex flex-wrap gap-1.5">
              <button
                onClick={() => setActiveTab("booking")}
                className={`px-4 py-2 rounded-full text-sm font-bold transition ${
                  activeTab === "booking"
                    ? "bg-[#DC2626] text-white shadow-sm shadow-red-500/30"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                Phim & Đặt Vé
              </button>
              {user && (
                <button
                  onClick={() => {
                    setActiveTab("history");
                    fetchMyHistory();
                  }}
                  className={`px-4 py-2 rounded-full text-sm font-bold transition ${
                    activeTab === "history"
                      ? "bg-[#DC2626] text-white shadow-sm shadow-red-500/30"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  Vé QR Của Tôi
                </button>
              )}
              {user && (user.role === "STAFF" || user.role === "ADMIN") && (
                <button
                  onClick={() => setActiveTab("staff")}
                  className={`px-4 py-2 rounded-full text-sm font-bold transition ${
                    activeTab === "staff"
                      ? "bg-sky-600 text-white shadow-sm"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  Soát Vé QR
                </button>
              )}
              {user && user.role === "ADMIN" && (
                <button
                  onClick={() => {
                    setActiveTab("admin");
                    fetchReport();
                  }}
                  className={`px-4 py-2 rounded-full text-sm font-bold transition ${
                    activeTab === "admin"
                      ? "bg-slate-900 text-white shadow-sm"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  Quản Trị Rạp
                </button>
              )}
            </nav>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            {!user ? (
              <>
                <button onClick={() => quickLogin("khach@cinema.vn", "123456")} className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold px-3 py-1.5 rounded-full border border-slate-200 transition">
                  Demo Khách
                </button>
                <button onClick={() => quickLogin("staff@cinema.vn", "staff123")} className="bg-sky-50 hover:bg-sky-100 text-sky-700 font-semibold px-3 py-1.5 rounded-full border border-sky-200 transition">
                  Demo Staff
                </button>
                <button onClick={() => quickLogin("admin@cinema.vn", "admin123")} className="bg-amber-50 hover:bg-amber-100 text-amber-800 font-semibold px-3 py-1.5 rounded-full border border-amber-200 transition">
                  Demo Admin
                </button>
                <button onClick={() => setActiveTab("auth")} className="bg-[#DC2626] hover:bg-[#B91C1C] text-white font-bold px-4 py-2 rounded-full shadow-sm transition">
                  Đăng nhập / Đăng ký
                </button>
              </>
            ) : (
              <div className="flex items-center gap-3 bg-slate-50 border border-slate-200 px-3.5 py-1.5 rounded-full">
                <span className="text-slate-700">
                  <b>{user.full_name}</b>{" "}
                  <span className="ml-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-red-100 text-[#DC2626]">
                    {user.role}
                  </span>
                </span>
                <button onClick={logout} className="text-slate-500 hover:text-[#DC2626] font-bold">
                  Thoát
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Hero Banner nổi bật kiểu rạp hiện đại */}
      {activeTab === "booking" && (
        <div className="bg-gradient-to-r from-[#1E1B4B] via-[#7F1D1D] to-[#991B1B] text-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 md:py-10 flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <span className="inline-block bg-amber-400 text-slate-950 text-[11px] font-black uppercase tracking-wider px-3 py-1 rounded-full">
                Trải Nghiệm Điện Ảnh Đỉnh Cao
              </span>
              <h1 className="text-2xl sm:text-4xl font-black tracking-tight leading-tight">
                Đặt Vé Siêu Tốc — Chọn Ghế Chuẩn Gu, Bắp Nước Liền Tay
              </h1>
              <p className="text-sm text-rose-100/90 leading-relaxed">
                Hệ thống giữ ghế thời gian thực, tự động tối ưu hàng ghế đẹp, tích hợp Combo bắp nước và vé điện tử QR Check-in không cần xếp hàng.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3 w-full md:w-auto">
              <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-4 text-center">
                <div className="text-2xl font-black text-amber-300">2D / IMAX</div>
                <div className="text-xs text-rose-100 mt-1">Âm thanh Dolby Atmos</div>
              </div>
              <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-4 text-center">
                <div className="text-2xl font-black text-sky-300">QR Code</div>
                <div className="text-xs text-rose-100 mt-1">Soát vé 1 chạm tại cửa</div>
              </div>
            </div>
          </div>
        </div>
      )}

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8">
        {/* TAB ĐĂNG NHẬP / ĐĂNG KÝ */}
        {activeTab === "auth" && !user && (
          <div className="max-w-md mx-auto bg-white border border-slate-200 rounded-2xl shadow-lg p-7 space-y-5">
            <div className="text-center">
              <h2 className="text-xl font-black text-slate-900">Tài Khoản Thành Viên CineBooking</h2>
              <p className="text-xs text-slate-500 mt-1">Tích điểm đổi vé và lưu trữ mã QR cá nhân</p>
            </div>
            <div className="grid grid-cols-2 gap-2 bg-slate-100 p-1 rounded-xl">
              <button
                onClick={() => setAuthMode("login")}
                className={`py-2 rounded-lg text-sm font-bold transition ${authMode === "login" ? "bg-white text-[#DC2626] shadow-sm" : "text-slate-600"}`}
              >
                Đăng Nhập
              </button>
              <button
                onClick={() => setAuthMode("register")}
                className={`py-2 rounded-lg text-sm font-bold transition ${authMode === "register" ? "bg-white text-[#DC2626] shadow-sm" : "text-slate-600"}`}
              >
                Đăng Ký Mới
              </button>
            </div>
            {authError && <div className="bg-red-50 border border-red-200 text-red-700 text-xs p-3 rounded-xl font-medium">{authError}</div>}
            <form onSubmit={handleAuthSubmit} className="space-y-3.5 text-sm">
              {authMode === "register" && (
                <input
                  required
                  placeholder="Họ và tên của bạn"
                  value={authForm.full_name}
                  onChange={(e) => setAuthForm({ ...authForm, full_name: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 focus:outline-none focus:border-[#DC2626]"
                />
              )}
              <input
                required
                type="email"
                placeholder="Địa chỉ Email"
                value={authForm.email}
                onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 focus:outline-none focus:border-[#DC2626]"
              />
              <input
                required
                type="password"
                placeholder="Mật khẩu (tối thiểu 6 ký tự)"
                value={authForm.password}
                onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 focus:outline-none focus:border-[#DC2626]"
              />
              <button type="submit" className="w-full bg-[#DC2626] hover:bg-[#B91C1C] text-white font-bold py-3 rounded-xl shadow-md shadow-red-500/20 transition">
                {authMode === "login" ? "Đăng Nhập Ngay" : "Hoàn Tất Đăng Ký"}
              </button>
            </form>
          </div>
        )}

        {/* TAB ĐẶT VÉ & COMBO */}
        {activeTab === "booking" && (
          <div className="space-y-10">
            {/* Bước 1: Danh sách phim phong cách CGV / Lotte */}
            <section>
              <div className="flex flex-wrap items-center justify-between gap-4 mb-6 border-b border-slate-200 pb-4">
                <div className="flex items-center gap-3">
                  <span className="w-1.5 h-7 bg-[#DC2626] rounded-full"></span>
                  <h2 className="text-xl sm:text-2xl font-black text-slate-900 uppercase tracking-tight">Phim Đang Chiếu</h2>
                </div>
                <div className="flex flex-wrap gap-3">
                  <select
                    value={selectedCinemaId}
                    onChange={(e) => {
                      setSelectedCinemaId(e.target.value);
                      if (selectedMovie) handleSelectMovie(selectedMovie);
                    }}
                    className="bg-white border border-slate-300 text-slate-700 font-semibold rounded-xl px-3.5 py-2 text-sm shadow-sm focus:border-[#DC2626] focus:outline-none"
                  >
                    <option value="">Tất cả cụm rạp</option>
                    {uniqueCinemas.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                  <select
                    value={genreFilter}
                    onChange={(e) => setGenreFilter(e.target.value)}
                    className="bg-white border border-slate-300 text-slate-700 font-semibold rounded-xl px-3.5 py-2 text-sm shadow-sm focus:border-[#DC2626] focus:outline-none"
                  >
                    <option value="">Tất cả thể loại</option>
                    <option value="Lich su">Lịch sử</option>
                    <option value="Hoat hinh">Hoạt hình</option>
                    <option value="Hanh dong">Hành động</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {movies.map((m, idx) => {
                  const isSelected = selectedMovie?.id === m.id;
                  return (
                    <div
                      key={m.id}
                      onClick={() => handleSelectMovie(m)}
                      className={`group cursor-pointer rounded-2xl bg-white overflow-hidden transition-all duration-300 flex flex-col justify-between ${
                        isSelected
                          ? "ring-4 ring-[#DC2626] shadow-xl -translate-y-1"
                          : "border border-slate-200/90 shadow-sm hover:shadow-xl hover:-translate-y-1"
                      }`}
                    >
                      <div>
                        <div className="relative aspect-[2/3] w-full overflow-hidden bg-slate-200">
                          <img
                            src={getSafePoster(m.poster_url, idx)}
                            onError={(e) => {
                              e.currentTarget.src = FALLBACK_POSTERS[idx % FALLBACK_POSTERS.length];
                            }}
                            alt={m.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                          <div className="absolute top-3 left-3 flex gap-1.5">
                            <span className="bg-[#DC2626] text-white text-[11px] font-black px-2.5 py-0.5 rounded-md shadow">
                              {idx % 2 === 0 ? "T16" : "P"}
                            </span>
                            <span className="bg-slate-900/80 backdrop-blur text-amber-300 text-[11px] font-bold px-2 py-0.5 rounded-md">
                              2D
                            </span>
                          </div>
                        </div>

                        <div className="p-4">
                          <h3 className="font-extrabold text-base text-slate-900 group-hover:text-[#DC2626] transition line-clamp-2">
                            {m.title}
                          </h3>
                          <div className="flex items-center gap-2 text-xs text-slate-500 font-medium mt-1.5">
                            <span className="text-sky-600 font-bold">{m.genre}</span>
                            <span>•</span>
                            <span>{m.duration_minutes} phút</span>
                          </div>
                          <p className="text-xs text-slate-500 mt-2 line-clamp-2">{m.description}</p>
                        </div>
                      </div>

                      <div className="px-4 pb-4">
                        <button
                          className={`w-full py-2.5 rounded-xl text-xs font-extrabold uppercase tracking-wider transition ${
                            isSelected
                              ? "bg-[#DC2626] text-white"
                              : "bg-rose-50 text-[#DC2626] group-hover:bg-[#DC2626] group-hover:text-white"
                          }`}
                        >
                          {isSelected ? "Đang Chọn Suất Chiếu" : "Mua Vé Ngay"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Bước 2: Chọn Suất Chiếu kiểu Lotte / Beta */}
            {selectedMovie && (
              <section className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6">
                <div className="flex items-center gap-3 mb-4">
                  <span className="w-7 h-7 rounded-full bg-[#DC2626] text-white font-black text-sm flex items-center justify-center">2</span>
                  <h2 className="text-lg font-black text-slate-900">
                    Chọn Lịch Chiếu — <span className="text-[#DC2626]">{selectedMovie.title}</span>
                  </h2>
                </div>
                {showtimes.length === 0 ? (
                  <p className="text-sm text-slate-500 bg-slate-50 p-4 rounded-xl">Chưa có suất chiếu khả dụng cho lựa chọn này.</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
                    {showtimes.map((st) => {
                      const active = selectedShowtime?.id === st.id;
                      return (
                        <button
                          key={st.id}
                          onClick={() => handleSelectShowtime(st)}
                          className={`p-4 rounded-xl border-2 text-left transition ${
                            active
                              ? "border-[#DC2626] bg-rose-50/70 shadow-sm"
                              : "border-slate-200 bg-slate-50/50 hover:border-sky-400 hover:bg-white"
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-base font-black text-slate-900">
                              {new Date(st.start_time).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}
                            </span>
                            <span className="text-xs font-bold px-2 py-0.5 rounded bg-sky-100 text-sky-700">
                              {Number(st.base_price).toLocaleString()}đ
                            </span>
                          </div>
                          <div className="text-xs font-semibold text-slate-600 mt-1">
                            {new Date(st.start_time).toLocaleDateString("vi-VN")} • {st.room_name}
                          </div>
                          <div className="text-[11px] text-slate-400 mt-0.5">{st.cinema_name}</div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {/* Bước 3 & 4: Sơ đồ ghế rạp + Combo + Giỏ thanh toán */}
            {selectedShowtime && (
              <section className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
                <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl shadow-sm p-6 space-y-7">
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <span className="w-7 h-7 rounded-full bg-[#DC2626] text-white font-black text-sm flex items-center justify-center">3</span>
                        <h2 className="text-lg font-black text-slate-900">Chọn Ghế Ngồi</h2>
                      </div>
                      <span className="text-xs font-semibold text-sky-700 bg-sky-50 border border-sky-200 px-2.5 py-1 rounded-full">
                        Tự động chống ghế mồ côi
                      </span>
                    </div>

                    {/* Màn hình chiếu cong 3D */}
                    <div className="my-6">
                      <div className="w-4/5 mx-auto h-3 bg-gradient-to-r from-slate-200 via-sky-400 to-slate-200 rounded-t-full shadow-[0_8px_20px_rgba(2,132,199,0.35)]"></div>
                      <div className="text-center text-[11px] font-black tracking-[0.3em] text-slate-400 mt-2">
                        MÀN HÌNH CHIẾU
                      </div>
                    </div>

                    <div className="space-y-3 max-w-xl mx-auto">
                      {Object.entries(seatsByRow).map(([rowName, rowSeats]) => (
                        <div key={rowName} className="grid grid-cols-6 gap-2.5">
                          {rowSeats.map((seat) => {
                            const isSelected = selectedSeatIds.includes(seat.id);
                            let cls = "bg-white border-2 border-slate-300 text-slate-700 hover:border-[#DC2626]";
                            if (seat.seat_type === "VIP") cls = "bg-purple-50 border-2 border-purple-400 text-purple-900 hover:border-[#DC2626]";
                            if (seat.seat_type === "COUPLE") cls = "bg-pink-50 border-2 border-pink-400 text-pink-900 hover:border-[#DC2626]";
                            if (seat.status === "HOLDING") cls = "bg-amber-100 border-2 border-amber-400 text-amber-800 cursor-not-allowed opacity-75";
                            if (seat.status === "BOOKED") cls = "bg-slate-200 border-2 border-slate-300 text-slate-400 cursor-not-allowed line-through";
                            if (isSelected) cls = "bg-[#DC2626] border-2 border-[#991B1B] text-white font-black shadow-md shadow-red-500/30 scale-105";

                            return (
                              <button
                                key={seat.id}
                                disabled={seat.status !== "AVAILABLE"}
                                onClick={() => toggleSeat(seat)}
                                className={`py-2.5 rounded-xl text-xs font-bold transition-all ${cls}`}
                              >
                                <div>{seat.seat_row}{seat.seat_number}</div>
                                <div className="text-[9px] font-semibold opacity-80">
                                  {seat.seat_type === "VIP" ? "VIP" : seat.seat_type === "COUPLE" ? "Đôi" : "Thường"}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      ))}
                    </div>

                    {/* Chú thích ghế */}
                    <div className="flex flex-wrap justify-center gap-4 mt-6 pt-4 border-t border-slate-100 text-xs font-medium text-slate-600">
                      <span className="flex items-center gap-1.5"><i className="w-3.5 h-3.5 rounded bg-white border-2 border-slate-300 inline-block"></i> Thường</span>
                      <span className="flex items-center gap-1.5"><i className="w-3.5 h-3.5 rounded bg-purple-50 border-2 border-purple-400 inline-block"></i> VIP (+25k)</span>
                      <span className="flex items-center gap-1.5"><i className="w-3.5 h-3.5 rounded bg-pink-50 border-2 border-pink-400 inline-block"></i> Đôi (+60k)</span>
                      <span className="flex items-center gap-1.5"><i className="w-3.5 h-3.5 rounded bg-[#DC2626] inline-block"></i> Đang chọn</span>
                      <span className="flex items-center gap-1.5"><i className="w-3.5 h-3.5 rounded bg-amber-200 inline-block"></i> Đang giữ</span>
                      <span className="flex items-center gap-1.5"><i className="w-3.5 h-3.5 rounded bg-slate-300 inline-block"></i> Đã bán</span>
                    </div>
                  </div>

                  {/* Combo Bắp Nước phong cách Beta */}
                  <div className="border-t border-slate-200 pt-6">
                    <h3 className="text-base font-black text-slate-900 mb-3 flex items-center gap-2">
                      <span className="w-2 h-5 bg-sky-500 rounded-full"></span>
                      Combo Bắp Nước Ưu Đãi
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {combos.map((c) => (
                        <div key={c.id} className="bg-sky-50/60 border border-sky-200/80 rounded-xl p-4 flex items-center justify-between gap-3">
                          <div>
                            <div className="font-extrabold text-sm text-slate-900">{c.name}</div>
                            <div className="text-xs text-slate-500 mt-0.5">{c.description}</div>
                            <div className="text-[#DC2626] font-black text-sm mt-1.5">{Number(c.price).toLocaleString()}đ</div>
                          </div>
                          <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-lg p-1">
                            <button
                              onClick={() => setComboQuantities((p) => ({ ...p, [c.id]: Math.max(0, (p[c.id] || 0) - 1) }))}
                              className="w-7 h-7 bg-slate-100 hover:bg-slate-200 rounded font-black text-slate-700"
                            >-</button>
                            <span className="w-5 text-center font-black text-sm">{comboQuantities[c.id] || 0}</span>
                            <button
                              onClick={() => setComboQuantities((p) => ({ ...p, [c.id]: (p[c.id] || 0) + 1 }))}
                              className="w-7 h-7 bg-sky-600 hover:bg-sky-700 text-white rounded font-black"
                            >+</button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Cột Thanh Toán bên phải */}
                <div className="bg-white border border-slate-200 rounded-2xl shadow-md p-6 sticky top-24 space-y-5">
                  <div className="border-b border-slate-100 pb-3">
                    <div className="text-xs font-bold uppercase text-[#DC2626]">{selectedShowtime.cinema_name}</div>
                    <h2 className="text-lg font-black text-slate-900 mt-0.5">{selectedMovie.title}</h2>
                    <div className="text-xs text-slate-500 mt-1">
                      {selectedShowtime.room_name} • {new Date(selectedShowtime.start_time).toLocaleString("vi-VN")}
                    </div>
                  </div>

                  {errorMsg && (
                    <div className="bg-red-50 border border-red-200 text-red-700 text-xs p-3 rounded-xl font-semibold">
                      {errorMsg}
                    </div>
                  )}

                  {!holdOrder && !paymentResult && (
                    <div className="space-y-4 text-sm">
                      <div className="flex justify-between items-center bg-slate-50 p-3 rounded-xl">
                        <span className="text-slate-500 font-medium">Ghế chọn:</span>
                        <span className="font-black text-[#DC2626]">
                          {selectedSeatIds.length === 0
                            ? "Chưa chọn"
                            : selectedSeatIds
                                .map((id) => {
                                  const s = seats.find((x) => x.id === id);
                                  return s ? `${s.seat_row}${s.seat_number}` : "";
                                })
                                .join(", ")}
                        </span>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-600 mb-1.5">
                          Mã khuyến mãi ({promoCodes.map((p) => p.code).join(" / ") || "GIAM20"})
                        </label>
                        <input
                          type="text"
                          value={discountCode}
                          onChange={(e) => setDiscountCode(e.target.value)}
                          placeholder="Nhập mã giảm giá..."
                          className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-sm font-semibold uppercase focus:outline-none focus:border-[#DC2626]"
                        />
                      </div>

                      <div className="flex justify-between items-baseline pt-2 border-t border-slate-100">
                        <span className="text-slate-600 font-bold">Tổng tạm tính:</span>
                        <span className="font-black text-2xl text-[#DC2626]">{previewTotal().toLocaleString()}đ</span>
                      </div>

                      <button
                        disabled={selectedSeatIds.length === 0}
                        onClick={handleHoldSeats}
                        className="w-full bg-[#DC2626] hover:bg-[#B91C1C] disabled:opacity-40 text-white font-extrabold py-3.5 rounded-xl shadow-lg shadow-red-500/25 transition"
                      >
                        Tiếp Tục Thanh Toán
                      </button>
                    </div>
                  )}

                  {holdOrder && (
                    <div className="space-y-4 text-sm">
                      <div className="bg-amber-50 border border-amber-200 p-3.5 rounded-xl text-xs space-y-1.5">
                        <div className="font-black text-amber-900 text-sm">Đơn #{holdOrder.booking_id} — Đang giữ ghế (10 phút)</div>
                        <div className="flex justify-between"><span>Tạm tính:</span><b>{Number(holdOrder.subtotal_amount).toLocaleString()}đ</b></div>
                        <div className="flex justify-between text-emerald-700"><span>Giảm giá:</span><b>-{Number(holdOrder.discount_amount).toLocaleString()}đ</b></div>
                        <div className="flex justify-between text-base font-black text-[#DC2626] pt-1 border-t border-amber-200">
                          <span>Thanh toán:</span><span>{Number(holdOrder.total_amount).toLocaleString()}đ</span>
                        </div>
                      </div>
                      <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl text-center">
                        <div className="text-xs font-extrabold text-slate-700 mb-2">QUÉT MÃ QR CHUYỂN KHOẢN</div>
                        <img
                          src={`https://api.qrserver.com/v1/create-qr-code/?size=140x140&data=PAY_BOOKING_${holdOrder.booking_id}`}
                          alt="QR"
                          className="mx-auto rounded-lg border border-slate-200 p-1.5 bg-white"
                        />
                      </div>
                      <button onClick={() => handlePayment(false)} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold py-3 rounded-xl shadow transition">
                        Xác Nhận Đã Thanh Toán
                      </button>
                      <button onClick={() => handlePayment(true)} className="w-full bg-slate-100 hover:bg-rose-100 text-rose-700 font-bold text-xs py-2.5 rounded-xl transition">
                        Giả Lập Giao Dịch Lỗi
                      </button>
                    </div>
                  )}

                  {paymentResult && (
                    <div className="space-y-3 text-sm">
                      {paymentResult.status === "PAID" ? (
                        <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-xl space-y-2.5">
                          <div className="font-black text-emerald-800 text-base">Xuất Vé QR Thành Công!</div>
                          <div className="text-xs text-slate-600">Mã GD: <b>{paymentResult.transaction_ref}</b></div>
                          {paymentResult.tickets.map((t) => (
                            <div key={t.ticket_code} className="bg-white p-2.5 rounded-lg text-xs border border-emerald-200 font-mono">
                              Mã vé: <b className="text-[#DC2626]">{t.ticket_code}</b>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="bg-rose-50 border border-rose-200 p-4 rounded-xl">
                          <div className="font-black text-rose-700">Giao Dịch Thất Bại</div>
                          <p className="text-xs text-slate-600 mt-1">{paymentResult.message}</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </section>
            )}
          </div>
        )}

        {/* TAB VÉ QR CỦA TÔI */}
        {activeTab === "history" && (
          <div className="space-y-5">
            <h2 className="text-xl font-black text-slate-900">Vé Điện Tử & Mã QR Check-in Cá Nhân</h2>
            {myBookings.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-500">
                Bạn chưa có đơn đặt vé nào. Hãy chọn phim ở tab <b>Phim & Đặt Vé</b> nhé!
              </div>
            ) : (
              myBookings.map((b) => (
                <div key={b.booking_id} className="bg-white border border-slate-200 rounded-2xl shadow-sm p-5 space-y-4">
                  <div className="flex flex-wrap justify-between items-center gap-2 border-b border-slate-100 pb-3">
                    <div>
                      <span className="font-black text-lg text-slate-900">{b.movie_title}</span>
                      <div className="text-xs text-slate-500 font-medium mt-0.5">
                        {b.cinema_name} ({b.room_name}) • Suất: {new Date(b.start_time).toLocaleString("vi-VN")} • Tổng: <b className="text-[#DC2626]">{Number(b.total_amount).toLocaleString()}đ</b>
                      </div>
                    </div>
                    <span className="px-3 py-1 rounded-full text-xs font-black bg-emerald-100 text-emerald-800">{b.status}</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                    {b.tickets.map((t) => (
                      <div key={t.ticket_code} className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex items-center gap-3.5">
                        <img src={`https://api.qrserver.com/v1/create-qr-code/?size=80x80&data=${encodeURIComponent(t.ticket_code)}`} alt="QR" className="rounded-lg bg-white p-1 border border-slate-200" />
                        <div className="text-xs space-y-1">
                          <div className="font-black text-sm text-[#DC2626]">Ghế {t.seat_row}{t.seat_number} ({t.seat_type})</div>
                          <div className="font-mono text-[11px] font-bold text-slate-700">{t.ticket_code}</div>
                          <div className={t.checkin_status === "CHECKED_IN" ? "text-emerald-600 font-bold" : "text-slate-500 font-semibold"}>{t.checkin_status}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* TAB STAFF SOÁT VÉ */}
        {activeTab === "staff" && (
          <div className="max-w-lg mx-auto bg-white border border-slate-200 rounded-2xl shadow-md p-6 space-y-4">
            <h2 className="text-lg font-black text-slate-900">Cổng Kiểm Soát Vé QR Tại Cửa (Staff)</h2>
            <form onSubmit={handleScanTicket} className="space-y-3 text-sm">
              <input
                required
                placeholder="Nhập hoặc quét mã vé (VD: CB-1-7-XXXXXX)"
                value={scanCode}
                onChange={(e) => setScanCode(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 font-mono focus:outline-none focus:border-sky-600"
              />
              <button type="submit" className="w-full bg-sky-600 hover:bg-sky-700 text-white font-extrabold py-3 rounded-xl shadow">
                Xác Thực & Check-in Vé
              </button>
            </form>
            {scanResult && (
              <div className={`p-4 rounded-xl border text-sm ${scanResult.ok ? "bg-emerald-50 border-emerald-300 text-emerald-900" : "bg-rose-50 border-rose-300 text-rose-800"}`}>
                {scanResult.ok ? (
                  <div>
                    <div className="font-black">VÉ HỢP LỆ — MỜI KHÁCH VÀO RẠP</div>
                    <div className="text-xs mt-1">Phim: {scanResult.data.movie_title} • Ghế: <b>{scanResult.data.seat}</b></div>
                  </div>
                ) : (
                  <div className="font-bold">{scanResult.data.detail}</div>
                )}
              </div>
            )}
          </div>
        )}

        {/* TAB ADMIN QUẢN TRỊ */}
        {activeTab === "admin" && (
          <div className="space-y-6">
            {report && (
              <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6">
                <h2 className="text-lg font-black text-slate-900 mb-4">Báo Cáo Doanh Thu & Vé Bán Ra</h2>
                <div className="grid grid-cols-2 gap-4 mb-5">
                  <div className="bg-emerald-50 p-4 rounded-xl border border-emerald-200">
                    <div className="text-xs font-bold text-emerald-700">Tổng doanh thu thực thu</div>
                    <div className="text-2xl font-black text-emerald-800 mt-1">{Number(report.total_revenue).toLocaleString()}đ</div>
                  </div>
                  <div className="bg-sky-50 p-4 rounded-xl border border-sky-200">
                    <div className="text-xs font-bold text-sky-700">Tổng số vé đã bán</div>
                    <div className="text-2xl font-black text-sky-800 mt-1">{report.total_tickets_sold} vé</div>
                  </div>
                </div>
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="border-b-2 border-slate-200 text-slate-500 uppercase">
                      <th className="py-2.5">Tên Phim</th>
                      <th className="py-2.5">Đơn Thanh Toán</th>
                      <th className="py-2.5">Vé Bán</th>
                      <th className="py-2.5">Doanh Thu</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.by_movie.map((r) => (
                      <tr key={r.id} className="border-b border-slate-100">
                        <td className="py-2.5 font-bold text-slate-800">{r.title}</td>
                        <td className="py-2.5">{r.total_orders}</td>
                        <td className="py-2.5">{r.tickets_sold}</td>
                        <td className="py-2.5 text-emerald-700 font-black">{Number(r.revenue).toLocaleString()}đ</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Quản lý danh sách phim & đổi ảnh nhanh */}
            <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-black text-base text-slate-900">Quản Lý Phim & Ảnh Minh Họa</h3>
                {uploadingPoster && <span className="text-xs font-bold text-sky-600">Đang tải ảnh lên...</span>}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {movies.map((m, idx) => (
                  <div key={m.id} className="border border-slate-200 rounded-xl p-3 flex gap-3 items-center bg-slate-50/50">
                    <img
                      src={getSafePoster(m.poster_url, idx)}
                      onError={(e) => {
                        e.currentTarget.src = FALLBACK_POSTERS[idx % FALLBACK_POSTERS.length];
                      }}
                      alt={m.title}
                      className="w-14 h-20 object-cover rounded-lg border border-slate-200 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="font-bold text-xs text-slate-900 truncate">{m.title}</div>
                      <div className="text-[11px] text-slate-500">{m.genre} • {m.duration_minutes}p</div>
                      <button
                        type="button"
                        onClick={() => setEditingMovie({ ...m })}
                        className="mt-2 px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-[11px] font-bold"
                      >
                        Sửa / Đổi ảnh
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {editingMovie && (
                <form onSubmit={handleUpdateMovie} className="mt-4 bg-sky-50/70 border border-sky-200 rounded-xl p-4 grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                  <div className="space-y-2.5">
                    <div className="font-black text-slate-900">Sửa phim #{editingMovie.id}</div>
                    <input
                      required
                      placeholder="Tên phim"
                      value={editingMovie.title}
                      onChange={(e) => setEditingMovie({ ...editingMovie, title: e.target.value })}
                      className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2"
                    />
                    <input
                      required
                      placeholder="Thể loại"
                      value={editingMovie.genre}
                      onChange={(e) => setEditingMovie({ ...editingMovie, genre: e.target.value })}
                      className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        required
                        type="number"
                        placeholder="Phút"
                        value={editingMovie.duration_minutes}
                        onChange={(e) => setEditingMovie({ ...editingMovie, duration_minutes: e.target.value })}
                        className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2"
                      />
                      <input
                        required
                        type="date"
                        value={String(editingMovie.release_date).slice(0, 10)}
                        onChange={(e) => setEditingMovie({ ...editingMovie, release_date: e.target.value })}
                        className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2"
                      />
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <label className="block text-xs font-bold text-slate-700">Chọn file ảnh mới hoặc dán URL</label>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={(e) =>
                        uploadPosterFile(e.target.files?.[0], (url) =>
                          setEditingMovie((prev) => ({ ...prev, poster_url: url }))
                        )
                      }
                      className="w-full bg-white border border-slate-300 rounded-xl px-3 py-1.5 text-xs"
                    />
                    <input
                      placeholder="URL ảnh Poster"
                      value={editingMovie.poster_url || ""}
                      onChange={(e) => setEditingMovie({ ...editingMovie, poster_url: e.target.value })}
                      className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs"
                    />
                    <textarea
                      rows={2}
                      placeholder="Mô tả ngắn"
                      value={editingMovie.description || ""}
                      onChange={(e) => setEditingMovie({ ...editingMovie, description: e.target.value })}
                      className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs"
                    />
                  </div>

                  <div className="flex flex-col justify-between items-center gap-3">
                    {editingMovie.poster_url && (
                      <img
                        src={editingMovie.poster_url}
                        alt="Xem trước"
                        className="w-24 h-36 object-cover rounded-lg border border-slate-300 bg-white"
                      />
                    )}
                    <div className="flex gap-2 w-full">
                      <button type="submit" className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2 rounded-xl text-xs">
                        Lưu cập nhật
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingMovie(null)}
                        className="px-3 bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold py-2 rounded-xl text-xs"
                      >
                        Hủy
                      </button>
                    </div>
                  </div>
                </form>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <form onSubmit={handleCreateMovie} className="bg-white border border-slate-200 rounded-2xl shadow-sm p-5 space-y-3 text-sm">
                <h3 className="font-black text-slate-900">Thêm Phim Mới</h3>
                <input required placeholder="Tên phim" value={newMovie.title} onChange={(e) => setNewMovie({ ...newMovie, title: e.target.value })} className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2" />
                <input required placeholder="Thể loại" value={newMovie.genre} onChange={(e) => setNewMovie({ ...newMovie, genre: e.target.value })} className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2" />
                <input required type="number" placeholder="Thời lượng (phút)" value={newMovie.duration_minutes} onChange={(e) => setNewMovie({ ...newMovie, duration_minutes: e.target.value })} className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2" />
                <input required type="date" value={newMovie.release_date} onChange={(e) => setNewMovie({ ...newMovie, release_date: e.target.value })} className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2" />
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) =>
                    uploadPosterFile(e.target.files?.[0], (url) =>
                      setNewMovie((prev) => ({ ...prev, poster_url: url }))
                    )
                  }
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-1.5 text-xs"
                />
                <input placeholder="URL ảnh Poster (hoặc chọn file ở trên)" value={newMovie.poster_url} onChange={(e) => setNewMovie({ ...newMovie, poster_url: e.target.value })} className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs" />
                {newMovie.poster_url && (
                  <img src={newMovie.poster_url} alt="Preview" className="w-20 h-28 object-cover rounded-lg border border-slate-200" />
                )}
                <button type="submit" className="w-full bg-[#DC2626] text-white font-bold py-2.5 rounded-xl">Lưu Phim</button>
              </form>

              <form onSubmit={handleCreateShowtime} className="bg-white border border-slate-200 rounded-2xl shadow-sm p-5 space-y-3 text-sm">
                <h3 className="font-black text-slate-900">Tạo Suất Chiếu (Đệm 15p)</h3>
                <select value={newShowtime.movie_id} onChange={(e) => setNewShowtime({ ...newShowtime, movie_id: e.target.value })} className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2">
                  {movies.map((m) => <option key={m.id} value={m.id}>{m.id} - {m.title}</option>)}
                </select>
                <select value={newShowtime.room_id} onChange={(e) => setNewShowtime({ ...newShowtime, room_id: e.target.value })} className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2">
                  {cinemasRooms.map((r) => <option key={r.room_id} value={r.room_id}>{r.cinema_name} - {r.room_name}</option>)}
                </select>
                <input required type="datetime-local" value={newShowtime.start_time} onChange={(e) => setNewShowtime({ ...newShowtime, start_time: e.target.value })} className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2" />
                <input required type="number" placeholder="Giá vé cơ bản" value={newShowtime.base_price} onChange={(e) => setNewShowtime({ ...newShowtime, base_price: e.target.value })} className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2" />
                <button type="submit" className="w-full bg-sky-600 text-white font-bold py-2.5 rounded-xl">Tạo Suất Chiếu</button>
              </form>

              <form onSubmit={handleEmergencyCancel} className="bg-rose-50/70 border border-rose-200 rounded-2xl shadow-sm p-5 space-y-3 text-sm">
                <h3 className="font-black text-rose-800">Hủy Suất Chiếu Khẩn Cấp</h3>
                <input required type="number" placeholder="ID Suất chiếu cần hủy (VD: 1)" value={cancelShowtimeId} onChange={(e) => setCancelShowtimeId(e.target.value)} className="w-full bg-white border border-rose-300 rounded-xl px-3.5 py-2" />
                <input required placeholder="Lý do sự cố" value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} className="w-full bg-white border border-rose-300 rounded-xl px-3.5 py-2" />
                <button type="submit" className="w-full bg-rose-700 hover:bg-rose-800 text-white font-bold py-2.5 rounded-xl">Hủy Suất & Hoàn Tiền Hàng Loạt</button>
              </form>
            </div>
          </div>
        )}
      </main>

      {/* Footer phong cách rạp chiếu */}
      <footer className="bg-white border-t border-slate-200 text-slate-500 text-xs py-6 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-wrap justify-between items-center gap-4">
          <div className="font-bold text-slate-700">CINEBOOKING VIETNAM v5.0 — Hệ Thống Đặt Vé Rạp Chiếu Phim Trực Tuyến</div>
          <div>Hỗ trợ khách hàng: 1900 6017 • FastAPI + React + MySQL</div>
        </div>
      </footer>
    </div>
  );
}