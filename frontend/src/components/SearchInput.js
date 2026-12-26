import React from 'react';

/**
 * Reusable pill-curved search input with leading search icon and optional clear button.
 * Emits standard { target: { value } } events on clear so existing onChange handlers reset pagination cleanly.
 */
const SearchInput = ({
  value = '',
  onChange,
  placeholder = 'Search...',
  size = 'md',
  className = '',
  style,
  inputStyle,
  ariaLabel,
}) => {
  const handleClear = () => {
    if (onChange) {
      onChange({ target: { value: '' } });
    }
  };

  return (
    <div className={`bit-search-wrap ${className}`.trim()} style={style}>
      <span className="bit-search-icon" aria-hidden="true">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
          <circle cx="11" cy="11" r="7.5" />
          <path d="M20 20l-3.8-3.8" strokeLinecap="round" />
        </svg>
      </span>
      <input
        type="text"
        className={`form-control bit-search-input ${size === 'sm' ? 'bit-search-input-sm' : ''}`.trim()}
        style={inputStyle}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        aria-label={ariaLabel || placeholder}
      />
      {value && (
        <button
          type="button"
          className="bit-search-clear"
          onClick={handleClear}
          aria-label="Clear search"
          title="Clear search"
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
            <path d="M18 6L6 18" strokeLinecap="round" />
            <path d="M6 6l12 12" strokeLinecap="round" />
          </svg>
        </button>
      )}
    </div>
  );
};

export default SearchInput;

