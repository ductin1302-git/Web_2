import React from "react";
import "./FullScreenLoader.css";

function FullScreenLoader({ message = "Đang xử lý..." }) {
  return (
    <div className="fullscreen-loader-overlay">
      <div className="loader-brand">
        <div className="loader-logo-box">
          <i className="fa-solid fa-bolt"></i>
        </div>
        <div className="loader-brand-text">
          Sport<span>Zone</span>
        </div>
      </div>
      <div className="loader-message">
        {message}
      </div>
    </div>
  );
}

export default FullScreenLoader;
