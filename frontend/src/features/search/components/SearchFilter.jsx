import React from "react";

const SearchFilter = () => {
  return (
    <aside className="search-filter">
      <h3>Bộ lọc</h3>

      <div className="filter-group">
        <h4>Giá (mỗi đêm)</h4>
        <div className="filter-row">
          <input type="number" placeholder="Tối thiểu" />
          <span>–</span>
          <input type="number" placeholder="Tối đa" />
        </div>
      </div>

      <div className="filter-group">
        <h4>Đánh giá</h4>
        <div className="filter-chips">
          <button>★ 5</button>
          <button>★ 4+</button>
          <button>★ 3+</button>
        </div>
      </div>

      <div className="filter-group">
        <h4>Loại phòng</h4>
        <div className="filter-checkbox">
          <label>
            <input type="checkbox" /> Tiêu chuẩn
          </label>
          <label>
            <input type="checkbox" /> Cao cấp
          </label>
          <label>
            <input type="checkbox" /> Suite
          </label>
        </div>
      </div>

      <button className="primary-btn full-width">Áp dụng</button>
    </aside>
  );
};

export default SearchFilter;
