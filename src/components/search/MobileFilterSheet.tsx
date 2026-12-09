"use client";

import { useEffect, useRef, type MouseEvent } from "react";
import { BUDGET_LABELS, DIETARY_LABELS, DURATION_LABELS, EQUIPMENT_LABELS } from "@/domain/types";

export type RecipeSearchFilters = {
  duration: string;
  equipment: string;
  diet: string;
  budget: string;
  exclude: string;
};

type Props = {
  open: boolean;
  filters: RecipeSearchFilters;
  onChange: (field: keyof RecipeSearchFilters, value: string) => void;
  onClose: () => void;
  onApply: () => void;
};

const equipmentOptions = Object.entries(EQUIPMENT_LABELS);
const dietOptions = Object.entries(DIETARY_LABELS);

export default function MobileFilterSheet({ open, filters, onChange, onClose, onApply }: Props) {
  const dialogRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    const dialog = dialogRef.current;
    const focusable = dialog?.querySelector<HTMLElement>("button, input, select, [tabindex]:not([tabindex='-1'])");
    focusable?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key !== "Tab" || !dialog) return;
      const elements = Array.from(dialog.querySelectorAll<HTMLElement>(
        "button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex='-1'])"
      ));
      if (elements.length === 0) return;
      const first = elements[0];
      const last = elements[elements.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      opener?.focus();
    };
  }, [open, onClose]);

  if (!open) return null;

  function closeOnBackdrop(event: MouseEvent<HTMLDivElement>) {
    if (event.target === event.currentTarget) onClose();
  }

  return (
    <div className="sheet-backdrop" role="presentation" onMouseDown={closeOnBackdrop}>
      <section ref={dialogRef} className="mobile-sheet" role="dialog" aria-modal="true" aria-labelledby="filter-title">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h2 id="filter-title" style={{ margin: 0 }}>Filter resep</h2>
          <button className="secondary-button" type="button" onClick={onClose} aria-label="Tutup filter">Tutup</button>
        </div>
        <div style={{ display: "grid", gap: 14, marginBlock: 18 }}>
          <label>
            Durasi
            <select className="control" style={{ width: "100%", display: "block" }} value={filters.duration} onChange={(event) => onChange("duration", event.target.value)}>
              <option value="">Semua durasi</option>
              {Object.entries(DURATION_LABELS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select>
          </label>
          <label>
            Alat masak
            <select className="control" style={{ width: "100%", display: "block" }} value={filters.equipment} onChange={(event) => onChange("equipment", event.target.value)}>
              <option value="">Semua alat</option>
              {equipmentOptions.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select>
          </label>
          <label>
            Pantangan diet
            <select className="control" style={{ width: "100%", display: "block" }} value={filters.diet} onChange={(event) => onChange("diet", event.target.value)}>
              <option value="">Semua diet</option>
              {dietOptions.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select>
          </label>
          <label>
            Budget
            <select className="control" style={{ width: "100%", display: "block" }} value={filters.budget} onChange={(event) => onChange("budget", event.target.value)}>
              <option value="">Semua budget</option>
              {Object.entries(BUDGET_LABELS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select>
          </label>
          <label>
            Bahan yang dihindari
            <input className="control" style={{ width: "100%", display: "block" }} value={filters.exclude} onChange={(event) => onChange("exclude", event.target.value)} placeholder="Contoh: santan, udang" />
          </label>
        </div>
        <button className="primary-button" style={{ width: "100%" }} type="button" onClick={onApply}>Terapkan filter</button>
      </section>
    </div>
  );
}
