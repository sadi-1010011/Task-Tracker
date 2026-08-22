"use client";

import { useEffect, useRef, useState } from "react";

export default function FilterBar({
  filters,
  onFilterChange,
  categories,
  isOpen,
  onClear,
}) {
  const [searchValue, setSearchValue] = useState(filters.q || "");
  const debounceRef = useRef(null);
  const inputRef = useRef(null);

  // Sync external filter changes back to input
  useEffect(() => {
    setSearchValue(filters.q || "");
  }, [filters.q]);

  // Focus input when the search bar is toggled open
  // useEffect(() => {
  //   if (isOpen && inputRef.current) {
  //     setTimeout(() => inputRef.current.focus(), 50);
  //   }
  // }, [isOpen]);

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
          ref={inputRef}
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
        value={filters.priority || ""}
        onChange={(e) =>
          onFilterChange({ priority: e.target.value || undefined, page: 1 })
        }
      >
        <option value="">All Priorities</option>
        <option value="URGENT">Urgent</option>
        <option value="HIGH">High</option>
        <option value="MEDIUM">Medium</option>
        <option value="LOW">Low</option>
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

      <button
        className="btn btn-ghost btn-sm filter-clear-btn"
        onClick={() => {
          setSearchValue("");
          clearTimeout(debounceRef.current);
          onFilterChange({ q: undefined, status: undefined, priority: undefined, categoryId: undefined, page: 1 });
          if (onClear) onClear();
        }}
        title="Clear all filters"
        disabled={!(filters.q || filters.status || filters.priority || filters.categoryId)}
      >
        ✕ Clear
      </button>
    </div>
  );
}
