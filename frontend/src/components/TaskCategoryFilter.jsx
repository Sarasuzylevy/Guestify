import React from 'react';

export function TaskCategoryFilter({
  categories = [],
  selectedCategory = 'All',
  onSelectCategory,
  disabled = false,
}) {
  const options = ['All', ...categories.filter((c) => c && c.toLowerCase() !== 'all')];

  return (
    <div style={styles.wrapper} role="tablist" aria-label="Filter wedding tasks by category">
      {options.map((category) => {
        const isActive = selectedCategory === category;
        return (
          <button
            key={category}
            type="button"
            role="tab"
            aria-selected={isActive}
            disabled={disabled}
            onClick={() => onSelectCategory(category)}
            style={{
              ...styles.chip,
              ...(isActive ? styles.activeChip : styles.inactiveChip),
              ...(disabled ? styles.disabledChip : {}),
            }}
          >
            {category}
          </button>
        );
      })}
    </div>
  );
}

const styles = {
  wrapper: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '8px',
    marginBottom: '16px',
  },
  chip: {
    padding: '8px 14px',
    borderRadius: '999px',
    border: '1px solid #d1d5db',
    fontSize: '14px',
    fontWeight: 500,
    cursor: 'pointer',
    transition: 'all 0.15s ease',
  },
  activeChip: {
    background: '#4f46e5',
    borderColor: '#4f46e5',
    color: '#ffffff',
  },
  inactiveChip: {
    background: '#ffffff',
    color: '#374151',
  },
  disabledChip: {
    opacity: 0.6,
    cursor: 'not-allowed',
  },
};
