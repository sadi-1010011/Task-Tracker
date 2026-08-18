"use client";

import { useEffect, useRef, useState } from "react";

export default function FilterBar({
  filters,
  onFilterChange,
  categories,
}) {
  const [searchValue, setSearchValue] = useState(filters.q || "");
  const debounceRef = useRef(null);

  // Sync external filter changes back to input
  useEffect(() => {
    setSearchValue(filters.q || "");
  }, [filters.q]);

  const handleSearch = (value) => {
    setSearchValue(value);
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      onFilterChange({ q: value || undefined, page: 1 });
    }, 300);
  };

  return (
    <div className="filter-bar">
      <div className="search-wrapper">
        <span className="search-icon">🔍</span>
        <input
          type="text"
          className="form-input"
          placeholder="Search tasks..."
          value={searchValue}
          onChange={(e) => handleSearch(e.target.value)}
        />
      </div>

      <select
        className="form-select"
        value={filters.status || ""}
        onChange={(e) =>
          onFilterChange({ status: e.target.value || undefined, page: 1 })
        }
      >
        <option value="">All Status</option>
        <option value="PENDING">Pending</option>
        <option value="COMPLETED">Completed</option>
      </select>

      <select
        className="form-select"
        value={filters.categoryId || ""}
        onChange={(e) =>
          onFilterChange({ categoryId: e.target.value || undefined, page: 1 })
        }
      >
        <option value="">All Categories</option>
        {categories.map((cat) => (
          <option key={cat.id} value={cat.id}>
            {cat.name}
          </option>
        ))}
      </select>
    </div>
  );
}
