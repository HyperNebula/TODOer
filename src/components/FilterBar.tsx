import type { FilterState } from "../types/task";

interface FilterBarProps {
  filter: FilterState;
  onChange: (partial: Partial<FilterState>) => void;
  onClear: () => void;
  onSavePreset: () => void;
}

export function FilterBar({ filter, onChange, onClear, onSavePreset }: FilterBarProps) {
  return (
    <div className="filter-bar">
      <label>
        Priority ≥
        <select
          value={filter.priorityMin ?? ""}
          onChange={(e) =>
            onChange({
              priorityMin: e.target.value ? parseInt(e.target.value, 10) : null,
            })
          }
        >
          <option value="">Any</option>
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
      </label>

      <label>
        Priority ≤
        <select
          value={filter.priorityMax ?? ""}
          onChange={(e) =>
            onChange({
              priorityMax: e.target.value ? parseInt(e.target.value, 10) : null,
            })
          }
        >
          <option value="">Any</option>
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
      </label>

      <label>
        Category
        <input
          type="text"
          value={filter.category}
          placeholder="contains…"
          onChange={(e) => onChange({ category: e.target.value })}
        />
      </label>

      <label>
        Done
        <select
          value={filter.done}
          onChange={(e) =>
            onChange({ done: e.target.value as FilterState["done"] })
          }
        >
          <option value="all">All</option>
          <option value="not_done">Not done</option>
          <option value="done">Done</option>
        </select>
      </label>

      <label>
        Type
        <select
          value={filter.projectFilter}
          onChange={(e) =>
            onChange({ projectFilter: e.target.value as FilterState["projectFilter"] })
          }
        >
          <option value="all">All</option>
          <option value="projects">Projects</option>
          <option value="projects-and-subtasks">Projects &amp; Subtasks</option>
          <option value="non-projects">Non-Projects</option>
        </select>
      </label>

      <label>
        Title / Notes
        <input
          id="title-filter-input"
          type="text"
          value={filter.titleContains}
          placeholder="Search title or notes..."
          onChange={(e) => onChange({ titleContains: e.target.value })}
        />
      </label>

      <label>
        Due after
        <input
          type="date"
          value={filter.dueAfter ?? ""}
          onChange={(e) =>
            onChange({ dueAfter: e.target.value || null })
          }
        />
      </label>

      <label>
        Due before
        <input
          type="date"
          value={filter.dueBefore ?? ""}
          onChange={(e) =>
            onChange({ dueBefore: e.target.value || null })
          }
        />
      </label>

      <label>
        Created after
        <input
          type="date"
          value={filter.createdAfter ?? ""}
          onChange={(e) =>
            onChange({ createdAfter: e.target.value || null })
          }
        />
      </label>

      <label>
        Created before
        <input
          type="date"
          value={filter.createdBefore ?? ""}
          onChange={(e) =>
            onChange({ createdBefore: e.target.value || null })
          }
        />
      </label>

      <div style={{ display: "flex", gap: "8px", marginLeft: "auto" }}>
        <button
          type="button"
          className="btn-secondary"
          onClick={onSavePreset}
          title="Save current filters as a preset"
        >
          Save Preset
        </button>
        <button type="button" className="btn-secondary" onClick={onClear}>
          Clear filters
        </button>
      </div>
    </div>
  );
}
