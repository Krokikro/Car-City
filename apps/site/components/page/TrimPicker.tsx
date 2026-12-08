"use client";

import { useState } from "react";

// Переключатель комплектации в карточке машины (правка 08.12.2026). Цены и таблицы всех комплектаций уже на странице,
// переключатель только показывает нужную: атрибут data-trim-sel у шапки модели (стили — app/styles/v2.css).
export function TrimPicker({ names, label }: { names: string[]; label: string }) {
  const [sel, setSel] = useState(0);
  return (
    <div className="mdl-trims" role="group" aria-label={label}>
      <span className="mdl-trims-l mono">{label}</span>
      <div className="mdl-trims-row">
        {names.map((n, i) => (
          <button
            key={n}
            type="button"
            className="pill"
            aria-pressed={sel === i}
            onClick={(e) => {
              setSel(i);
              e.currentTarget.closest(".mdl-hero")?.setAttribute("data-trim-sel", String(i));
            }}
          >
            {n}
          </button>
        ))}
      </div>
    </div>
  );
}
