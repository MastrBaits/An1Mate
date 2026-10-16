"use client";

import { useRef, useState } from "react";

export default function FilterSelect({ label, name, options, value }) {
  const [selectedValue, setSelectedValue] = useState(value);
  const detailsRef = useRef(null);
  const selectedOption =
    options.find((option) => option.value === selectedValue) || options[0];

  function selectOption(optionValue) {
    setSelectedValue(optionValue);
    if (detailsRef.current) detailsRef.current.open = false;
  }

  return (
    <div className="browse-filter-field">
      <span className="browse-filter-label" id={`${name}-label`}>
        {label}
      </span>
      <input type="hidden" name={name} value={selectedValue} />
      <details className="filter-select" ref={detailsRef}>
        <summary
          className="filter-select-trigger"
          aria-labelledby={`${name}-label`}
        >
          <span>{selectedOption?.label}</span>
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            className="filter-select-chevron"
          >
            <path d="m5 7.5 5 5 5-5" />
          </svg>
        </summary>
        <div className="filter-select-menu">
          {options.map((option) => (
            <button
              className="filter-select-option"
              type="button"
              role="option"
              aria-selected={option.value === selectedValue}
              key={option.value}
              onClick={() => selectOption(option.value)}
            >
              <span>{option.label}</span>
              {option.value === selectedValue && (
                <svg
                  aria-hidden="true"
                  viewBox="0 0 20 20"
                  className="filter-select-check"
                >
                  <path d="m4 10 4 4 8-8" />
                </svg>
              )}
            </button>
          ))}
        </div>
      </details>
    </div>
  );
}
