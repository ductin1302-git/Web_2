import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import UserLayout from "../../../layouts/UserLayout";
import {
  fetchBanners,
  fetchSavedVouchers,
  fetchVouchers,
  saveVoucherWalletApi,
} from "../../../services/commerceService";
import {
  getSavedVoucherCodes,
  saveVoucherToWallet,
  showToast,
} from "../../../services/shopConfigService";
import "./VoucherPage.css";

function VoucherPage() {
  const [vouchers, setVouchers] = useState([]);
  const [saved, setSaved] = useState(getSavedVoucherCodes());
  const [filter, setFilter] = useState("ACTIVE");
  const [loading, setLoading] = useState(true);
  const [copiedCode, setCopiedCode] = useState(null);
  const userId = sessionStorage.getItem("userId");

  useEffect(() => {
    let mounted = true;
    Promise.all([
      fetchVouchers().catch(() => ({ data: [] })),
      fetchBanners().catch(() => ({ data: [] })),
      userId ? fetchSavedVouchers(userId).catch(() => ({ data: [] })) : Promise.resolve({ data: [] }),
    ])
      .then(([voucherResponse, , savedResponse]) => {
        if (!mounted) return;
        setVouchers(voucherResponse.data || []);
        if (userId) {
          setSaved((savedResponse.data || []).map((item) => item.voucher?.code).filter(Boolean));
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => { mounted = false; };
  }, [userId]);

  const getVoucherState = (voucher) => {
    const now = Date.now();
    const startsAt = voucher.startsAt ? new Date(voucher.startsAt).getTime() : null;
    const expiresAt = voucher.expiresAt ? new Date(voucher.expiresAt).getTime() : null;
    if (!voucher.active) return "INACTIVE";
    if (expiresAt && expiresAt < now) return "EXPIRED";
    if (startsAt && startsAt > now) return "UPCOMING";
    return "ACTIVE";
  };

  const shown = useMemo(() => {
    const now = Date.now();
    const nextSevenDays = now + 7 * 24 * 60 * 60 * 1000;
    return vouchers.filter((v) => {
      const state = getVoucherState(v);
      const exp = v.expiresAt ? new Date(v.expiresAt).getTime() : null;
      if (filter === "UPCOMING") return state === "UPCOMING";
      if (filter === "EXPIRING") return state === "ACTIVE" && exp && exp >= now && exp <= nextSevenDays;
      if (filter === "SAVED") return saved.includes(v.code) && state === "ACTIVE";
      return state === "ACTIVE";
    });
  }, [filter, saved, vouchers]);

  const save = (code) => {
    saveVoucherToWallet(code);
    setSaved(getSavedVoucherCodes());
    showToast("Đã lưu mã vào ví voucher");
  };

  const saveToWallet = async (voucher) => {
    if (saved.includes(voucher.code)) return;
    if (getVoucherState(voucher) === "UPCOMING") {
      return showToast(`Voucher bắt đầu từ ${formatDate(voucher.startsAt)}, hiện chưa thể lưu hoặc sử dụng.`, "error");
    }
    if (userId && voucher.id) {
      try {
        await saveVoucherWalletApi(userId, voucher.id);
        saveVoucherToWallet(voucher.code);
        setSaved((current) => [...new Set([...current, voucher.code])]);
        showToast("Đã lưu voucher vào kho của bạn");
        return;
      } catch (error) {
        console.error("Save voucher wallet failed", error);
      }
    }
    saveVoucherToWallet(voucher.code);
    setSaved(getSavedVoucherCodes());
    showToast(userId ? "Tạm lưu voucher trên trình duyệt" : "Vui lòng đăng nhập để đồng bộ kho voucher");
  };

  const copyCode = (code) => {
    navigator.clipboard.writeText(code).then(() => {
      setCopiedCode(code);
      setTimeout(() => setCopiedCode(null), 2000);
    });
  };

  const formatValue = (v) => {
    if (v.type === "PERCENT") return `${v.value}%`;
    return `${Number(v.value || 0).toLocaleString("vi-VN")}đ`;
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return "Không giới hạn";
    const d = new Date(dateStr);
    return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
  };

  const getDaysLeft = (dateStr) => {
    if (!dateStr) return null;
    const diff = new Date(dateStr).getTime() - Date.now();
    return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
  };

  const getCategoryIcon = (title = "", code = "") => {
    const text = (title + code).toUpperCase();
    if (text.includes("GYM") || text.includes("SPORT")) return "fa-dumbbell";
    if (text.includes("RUN") || text.includes("SHOE")) return "fa-shoe-prints";
    if (text.includes("YOGA") || text.includes("FIT")) return "fa-heart-pulse";
    if (text.includes("SWIM")) return "fa-person-swimming";
    return "fa-tag";
  };

  const getCategoryColor = (title = "", code = "") => {
    const text = (title + code).toUpperCase();
    if (text.includes("GYM") || text.includes("SPORT")) return "#ff6b00";
    if (text.includes("RUN") || text.includes("SHOE")) return "#06b6d4";
    if (text.includes("YOGA") || text.includes("FIT")) return "#a855f7";
    return "#10b981";
  };

  return (
    <UserLayout>
      <main className="vp-root">
        {/* HERO */}
        <section className="vp-hero">
          <div className="vp-hero-bg" />
          <div className="vp-hero-particles">
            {[...Array(12)].map((_, i) => (
              <span key={i} className="vp-particle" style={{ "--i": i }} />
            ))}
          </div>
          <div className="vp-hero-inner">
            <div className="vp-hero-badge">
              <i className="fa-solid fa-ticket" />
              <span>Ví Voucher</span>
              {false && <button
                className={`vp-tab${filter === "SAVED" ? " active" : ""}`}
                onClick={() => setFilter("SAVED")}
              >
                <i className="fa-solid fa-wallet" />
                Đã lưu
              </button>}
            </div>
            <h1 className="vp-hero-title">
              Ưu đãi dành riêng<br />
              <em>cho bạn</em>
            </h1>
            <p className="vp-hero-sub">
              Lưu ngay các mã giảm giá độc quyền — hệ thống tự áp dụng khi thanh toán.
            </p>
            <div className="vp-hero-stats">
              <div className="vp-stat">
                <strong>{vouchers.length}</strong>
                <span>Tổng voucher</span>
              </div>
              <div className="vp-stat-divider" />
              <div className="vp-stat">
                <strong>{saved.length}</strong>
                <span>Đã lưu</span>
              </div>
              <div className="vp-stat-divider" />
              <div className="vp-stat">
                <strong>{shown.length}</strong>
                <span>Hiển thị</span>
              </div>
            </div>
            <Link className="vp-hero-cta" to="/products">
              <i className="fa-solid fa-bolt" />
              Khám phá sản phẩm
            </Link>
          </div>
          <div className="vp-hero-visual">
            <div className="vp-hero-card-demo">
              <div className="vp-demo-card vp-demo-card--1">
                <span>SPORT10</span>
                <strong>10% OFF</strong>
              </div>
              <div className="vp-demo-card vp-demo-card--2">
                <span>RUN50K</span>
                <strong>50.000đ</strong>
              </div>
              <div className="vp-demo-card vp-demo-card--3">
                <span>GYM15</span>
                <strong>15% OFF</strong>
              </div>
            </div>
          </div>
        </section>

        {/* TOOLBAR */}
        <div className="vp-toolbar-wrap">
          <div className="vp-toolbar">
            <div className="vp-tabs">
              <button
                className={`vp-tab${filter === "ACTIVE" ? " active" : ""}`}
                onClick={() => setFilter("ACTIVE")}
              >
                <i className="fa-solid fa-circle-check" />
                Còn hiệu lực
              </button>
              <button
                className={`vp-tab${filter === "UPCOMING" ? " active" : ""}`}
                onClick={() => setFilter("UPCOMING")}
              >
                <i className="fa-regular fa-calendar" />
                Sắp diễn ra
              </button>
              <button
                className={`vp-tab${filter === "EXPIRING" ? " active" : ""}`}
                onClick={() => setFilter("EXPIRING")}
              >
                <i className="fa-solid fa-fire" />
                Sắp hết hạn
              </button>
            </div>
              <button
                className={`vp-tab${filter === "SAVED" ? " active" : ""}`}
                onClick={() => setFilter("SAVED")}
              >
                <i className="fa-solid fa-wallet" />
                Đã lưu
              </button>
            <span className="vp-count">
              <i className="fa-solid fa-layer-group" />
              {shown.length} mã ưu đãi
            </span>
          </div>
        </div>

        {/* VOUCHER LIST */}
        <section className="vp-section">
          {loading ? (
            <div className="vp-loading">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="vp-skeleton" />
              ))}
            </div>
          ) : shown.length === 0 ? (
            <div className="vp-empty">
              <div className="vp-empty-icon">
                <i className="fa-solid fa-ticket" />
              </div>
              <h3>Chưa có voucher phù hợp</h3>
              <p>Hãy khám phá thêm sản phẩm để nhận voucher mới nhé!</p>
              <Link to="/products" className="vp-empty-btn">
                <i className="fa-solid fa-arrow-right" /> Mua sắm ngay
              </Link>
            </div>
          ) : (
            <div className="vp-grid">
              {shown.map((voucher) => {
                const remaining =
                  voucher.usageLimit == null
                    ? null
                    : Math.max(0, voucher.usageLimit - (voucher.usedCount || 0));
                const isSaved = saved.includes(voucher.code);
                const isCopied = copiedCode === voucher.code;
                const daysLeft = getDaysLeft(voucher.expiresAt);
                const startsInDays = getDaysLeft(voucher.startsAt);
                const isUpcoming = getVoucherState(voucher) === "UPCOMING";
                const isExpiringSoon = daysLeft !== null && daysLeft <= 7;
                const accentColor = getCategoryColor(voucher.title, voucher.code);
                const icon = getCategoryIcon(voucher.title, voucher.code);
                const pct =
                  remaining != null && voucher.usageLimit
                    ? Math.round((remaining / voucher.usageLimit) * 100)
                    : null;

                return (
                  <article
                    className={`vp-card${isSaved ? " is-saved" : ""}${isExpiringSoon ? " is-expiring" : ""}${isUpcoming ? " is-upcoming" : ""}`}
                    key={voucher.id || voucher.code}
                    style={{ "--accent": accentColor }}
                  >
                    {isUpcoming && (
                      <div className="vp-card-ribbon vp-card-ribbon--upcoming">
                        <i className="fa-solid fa-calendar-days" /> Sắp diễn ra
                      </div>
                    )}
                    {!isUpcoming && isExpiringSoon && (
                      <div className="vp-card-ribbon">
                        <i className="fa-solid fa-fire" /> Sắp hết hạn
                      </div>
                    )}

                    {/* LEFT STRIP */}
                    <div className="vp-card-left">
                      <div className="vp-card-icon-wrap">
                        <i className={`fa-solid ${icon}`} />
                      </div>
                      <div className="vp-card-discount">
                        <strong>{formatValue(voucher)}</strong>
                        <span>Giảm</span>
                      </div>
                    </div>

                    {/* SEPARATOR */}
                    <div className="vp-card-sep">
                      <span />
                      <span />
                    </div>

                    {/* RIGHT CONTENT */}
                    <div className="vp-card-body">
                      <div className="vp-card-header">
                        <div
                          className="vp-card-code"
                          onClick={() => copyCode(voucher.code)}
                          title="Nhấn để sao chép"
                        >
                          <span>{voucher.code}</span>
                          <i className={`fa-solid ${isCopied ? "fa-check" : "fa-copy"}`} />
                        </div>
                        {isSaved && (
                          <span className="vp-saved-badge">
                            <i className="fa-solid fa-wallet" /> Đã lưu
                          </span>
                        )}
                        {isUpcoming && (
                          <span className="vp-upcoming-meta">
                            <i className="fa-regular fa-calendar" />
                            Bắt đầu: {formatDate(voucher.startsAt)}
                          </span>
                        )}
                      </div>

                      <h3 className="vp-card-title">{voucher.title}</h3>

                      <div className="vp-card-meta">
                        <span>
                          <i className="fa-solid fa-circle-dollar-to-slot" />
                          Đơn tối thiểu {Number(voucher.minOrder || 0).toLocaleString("vi-VN")}đ
                        </span>
                        {remaining !== null && (
                          <span>
                            <i className="fa-solid fa-users" />
                            Còn {remaining} lượt
                          </span>
                        )}
                      </div>

                      {pct !== null && (
                        <div className="vp-progress-wrap">
                          <div className="vp-progress-bar">
                            <div className="vp-progress-fill" style={{ width: `${pct}%` }} />
                          </div>
                          <span className="vp-progress-label">{pct}% còn lại</span>
                        </div>
                      )}

                      <div className="vp-card-footer">
                        <div className="vp-expiry">
                          <i className={`fa-regular ${isUpcoming ? "fa-calendar-check" : "fa-clock"}`} />
                          {isUpcoming ? (
                            <span>
                              Chưa sử dụng được · Bắt đầu {formatDate(voucher.startsAt)}
                              {startsInDays !== null && <em className="vp-days-left vp-days-left--upcoming"> ({startsInDays} ngày)</em>}
                            </span>
                          ) : voucher.expiresAt ? (
                            <span>
                              HSD: {formatDate(voucher.expiresAt)}
                              {daysLeft !== null && daysLeft <= 7 && (
                                <em className="vp-days-left"> ({daysLeft} ngày)</em>
                              )}
                            </span>
                          ) : (
                            <span>Không giới hạn</span>
                          )}
                        </div>
                        <button
                          className={`vp-save-btn${isSaved ? " saved" : ""}${isUpcoming ? " upcoming" : ""}`}
                          disabled={isSaved || isUpcoming}
                          onClick={() => saveToWallet(voucher)}
                        >
                          {isUpcoming ? (
                            <>
                              <i className="fa-regular fa-calendar" /> Sắp diễn ra
                            </>
                          ) : isSaved ? (
                            <>
                              <i className="fa-solid fa-check" /> Đã lưu
                            </>
                          ) : (
                            <>
                              <i className="fa-solid fa-plus" /> Lưu mã
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* HOW TO USE */}
        <section className="vp-howto">
          <div className="vp-howto-inner">
            <div className="vp-howto-head">
              <span className="vp-kicker">Hướng dẫn</span>
              <h2>Cách sử dụng voucher</h2>
            </div>
            <div className="vp-steps">
              {[
                { icon: "fa-magnifying-glass", step: "01", title: "Tìm voucher", desc: "Chọn mã giảm giá phù hợp với đơn hàng của bạn." },
                { icon: "fa-wallet", step: "02", title: "Lưu vào ví", desc: "Nhấn 'Lưu mã' để thêm voucher vào ví của bạn." },
                { icon: "fa-cart-shopping", step: "03", title: "Mua sắm", desc: "Thêm sản phẩm vào giỏ hàng và tiến hành thanh toán." },
                { icon: "fa-percent", step: "04", title: "Áp dụng & tiết kiệm", desc: "Hệ thống tự gợi ý voucher tốt nhất khi thanh toán." },
              ].map((s) => (
                <div className="vp-step" key={s.step}>
                  <div className="vp-step-num">{s.step}</div>
                  <div className="vp-step-icon">
                    <i className={`fa-solid ${s.icon}`} />
                  </div>
                  <h4>{s.title}</h4>
                  <p>{s.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>
    </UserLayout>
  );
}

export default VoucherPage;
