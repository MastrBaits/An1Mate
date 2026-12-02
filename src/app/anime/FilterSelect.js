"use client";

export default function FilterSelect({ label, name, options, value }) {
  return (
    <label className="browse-filter-field">
      <span className="browse-filter-label">
        {label}
      </span>
      <select
        name={name}
        value={value}
        onChange={(event) => event.currentTarget.form?.requestSubmit()}
      >
        {options.map((option) => (
          <option value={option.value} key={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}
