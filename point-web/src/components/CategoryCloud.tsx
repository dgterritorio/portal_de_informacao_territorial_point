import React, { useState } from 'react';

interface CategoryItem {
  label: string;
  tags?: string[];
  onClick: () => void;
}

interface CategoryCloudProps {
  categories: CategoryItem[];
  visible: boolean;
}

function getTheme(_label: string): string {
  return 'cat-slate';
}

// ── Main component ────────────────────────────────────────────────────────────
export function CategoryCloud({ categories, visible }: CategoryCloudProps) {
  const [selected, setSelected] = useState<string | null>(null);

  return (
    <div
      id="cat-cloud-wrapper"
      className={`cat-cloud-wrapper${visible ? '' : ' collapsed'}`}
      inert={!visible}
    >
      <div className="cat-cloud">
        {categories.map((cat, i) => {
          const theme = getTheme(cat.label);
          return (
            <button
              key={cat.label}
              className={`cat-pill ${theme}${selected === cat.label ? ' selected' : ''}`}
              style={{ animationDelay: `${i * 0.02}s` }}
              onClick={() => {
                cat.onClick();
                setSelected(prev => prev === cat.label ? null : cat.label);
              }}
              aria-pressed={selected === cat.label}
              title={cat.label}
            >
              {cat.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
