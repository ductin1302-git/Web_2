import { useEffect, useState } from "react";
import AdminLayout from "../../../layouts/AdminLayout";
import { fetchShippingConfig, saveShippingConfigApi } from "../../../services/commerceService";
import { showToast } from "../../../services/shopConfigService";
import "../../../styles/AdminStyles.css";

const EMPTY = { stores: [], methods: [] };

function AdminShippingPage() {
  const [config, setConfig] = useState(EMPTY);
  
  useEffect(() => {
    fetchShippingConfig(true)
      .then(r => setConfig(r.data))
      .catch(() => showToast("Không tải được cấu hình giao hàng", "error"));
  }, []);
  
  const save = async () => {
    try {
      const { data } = await saveShippingConfigApi(config);
      setConfig(data);
      showToast("Đã lưu cấu hình giao hàng");
    } catch {
      showToast("Không lưu được cấu hình", "error");
    }
  };

  return (
    <AdminLayout>
      <div className="adm-page-header">
        <div className="adm-page-eyebrow">Cấu hình hệ thống</div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 12 }}>
          <div>
            <h1 className="adm-page-title">Cửa hàng và giá cước</h1>
            <p className="adm-page-subtitle">Backend dùng cấu hình này để tính phí và kiểm tra khả năng nhận đơn.</p>
          </div>
          <button className="adm-btn adm-btn--primary" onClick={save}>
            <i className="fa-solid fa-floppy-disk"></i> Lưu cấu hình
          </button>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(400px, 1fr))", gap: "1.25rem" }}>
        {/* Stores Panel */}
        <section className="adm-panel">
          <div className="adm-panel-head">
            <span className="adm-panel-title"><i className="fa-solid fa-store adm-text-emerald"></i> Cửa hàng tại TP.HCM</span>
          </div>
          <div className="adm-panel-body" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {config.stores.map((store, i) => (
              <div key={i} style={{ display: "flex", flexDirection: "column", gap: 8, padding: 12, background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.05)", borderRadius: 12 }}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                  <input className="adm-input" placeholder="Tên cửa hàng" value={store.name} onChange={e => setConfig({...config, stores: config.stores.map((s, x) => x === i ? {...s, name: e.target.value} : s)})} />
                  <input className="adm-input" placeholder="Quận" value={store.district || ""} onChange={e => setConfig({...config, stores: config.stores.map((s, x) => x === i ? {...s, district: e.target.value} : s)})} />
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  <input className="adm-input" style={{ flex: 1 }} placeholder="Địa chỉ chi tiết" value={store.address || ""} onChange={e => setConfig({...config, stores: config.stores.map((s, x) => x === i ? {...s, address: e.target.value} : s)})} />
                  <button className="adm-btn adm-btn--danger" onClick={() => setConfig({...config, stores: config.stores.filter((_, x) => x !== i)})}><i className="fa-solid fa-trash"></i></button>
                </div>
              </div>
            ))}
            <button className="adm-btn adm-btn--ghost" onClick={() => setConfig({...config, stores: [...config.stores, { name: "", district: "", address: "", openTime: "08:00", closeTime: "22:00", active: true }]})}>
              <i className="fa-solid fa-plus"></i> Thêm cửa hàng
            </button>
          </div>
        </section>

        {/* Methods Panel */}
        <section className="adm-panel">
          <div className="adm-panel-head">
            <span className="adm-panel-title"><i className="fa-solid fa-truck-fast adm-text-amber"></i> Phương thức giao hàng</span>
          </div>
          <div className="adm-panel-body" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {config.methods.map((method, i) => (
              <div key={i} style={{ display: "flex", flexDirection: "column", gap: 8, padding: 12, background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.05)", borderRadius: 12 }}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr", gap: 8 }}>
                  <input className="adm-input" placeholder="Mã" value={method.id} onChange={e => setConfig({...config, methods: config.methods.map((m, x) => x === i ? {...m, id: e.target.value} : m)})} />
                  <input className="adm-input" placeholder="Tên phương thức" value={method.name} onChange={e => setConfig({...config, methods: config.methods.map((m, x) => x === i ? {...m, name: e.target.value} : m)})} />
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr auto", gap: 8 }}>
                  <input type="number" className="adm-input" placeholder="Phí (VNĐ)" value={method.fee} onChange={e => setConfig({...config, methods: config.methods.map((m, x) => x === i ? {...m, fee: Number(e.target.value)} : m)})} />
                  <input className="adm-input" placeholder="Thời gian (ETA)" value={method.eta} onChange={e => setConfig({...config, methods: config.methods.map((m, x) => x === i ? {...m, eta: e.target.value} : m)})} />
                  <button className="adm-btn adm-btn--danger" onClick={() => setConfig({...config, methods: config.methods.filter((_, x) => x !== i)})}><i className="fa-solid fa-trash"></i></button>
                </div>
              </div>
            ))}
            <button className="adm-btn adm-btn--ghost" onClick={() => setConfig({...config, methods: [...config.methods, { id: "", name: "", fee: 0, eta: "", active: true }]})}>
              <i className="fa-solid fa-plus"></i> Thêm phương thức
            </button>
          </div>
        </section>
      </div>
    </AdminLayout>
  );
}

export default AdminShippingPage;
