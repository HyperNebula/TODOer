import { useState, useEffect } from "react";
import { getVersion } from "@tauri-apps/api/app";

import { useSettingsStore, BUILT_IN_THEMES, Theme, ThemeColors } from "../store/settingsStore";
import { useTaskStore } from "../store/taskStore";
import { ColumnPicker } from "./ColumnPicker";
import { ConfirmDialog } from "./ConfirmDialog";
import { PromptDialog } from "./PromptDialog";
import { getArchiveFilePath, openFileLink } from "../lib/fileApi";
import { useUpdater } from "./Updater";
import "./SettingsDialog.css";

interface Props {
  onClose: () => void;
}

const COLOR_LABELS: Record<keyof ThemeColors, string> = {
  bg: "App Background",
  surface: "Surface Background",
  border: "Border",
  borderLight: "Light Border",
  headerBg: "Header Background",
  text: "Main Text",
  textMuted: "Muted Text",
  accent: "Accent Color",
  accentHover: "Accent Hover",
  accentText: "Accent Text",
  rowHover: "Row Hover",
  rowSelected: "Row Selected",
  danger: "Danger Color",
};

export function SettingsDialog({ onClose }: Props) {
  const [activeTab, setActiveTab] = useState<"appearance" | "columns" | "themes" | "behavior" | "hotkeys">("appearance");
  const [appVersion, setAppVersion] = useState<string>("");
  
  useEffect(() => {
    getVersion()
      .then(setAppVersion)
      .catch(() => setAppVersion(__APP_VERSION__));
  }, []);
  const [confirmState, setConfirmState] = useState<{
    title: string;
    message: string;
    confirmLabel?: string;
    cancelLabel?: string;
    onConfirm: () => void;
  } | null>(null);
  const [promptState, setPromptState] = useState<{
    title: string;
    message: string;
    initialValue?: string;
    onConfirm: (val: string) => void;
  } | null>(null);
  const store = useTaskStore();
  const visibleColumns = store.getVisibleColumns();
  
  const { checkForUpdates, isChecking } = useUpdater();
  
  const {
    activeThemeId,
    customThemes,
    fontSizeOffset,
    fontFamily,
    autoSaveEnabled,
    autoSaveIntervalMinutes,
    printOrientation,
    priorityColorStyle,
    priorityColorMode,
    priorityColorStart,
    priorityColorEnd,
    enableRowHover,
    showVerticalBorders,
    archiveFormat,
    projectStyle,
    projectEmoji,
    defaultAppView,
    setActiveThemeId,
    saveCustomTheme,
    deleteCustomTheme,
    setFontSizeOffset,
    setFontFamily,
    setAutoSaveEnabled,
    setAutoSaveIntervalMinutes,
    setPrintOrientation,
    setPriorityColorStyle,
    setPriorityColorMode,
    setPriorityColorStart,
    setPriorityColorEnd,
    setEnableRowHover,
    setShowVerticalBorders,
    setArchiveFormat,
    setProjectStyle,
    setProjectEmoji,
    setDefaultAppView,
    indentSpacing,
    setIndentSpacing,
    maxBackups,
    setMaxBackups,
    setHotkey,
    resetSettings,
    filterPresetPanelPosition,
    setFilterPresetPanelPosition,
    showPastDue,
    setShowPastDue,
    includeProjectSubtasks,
    setIncludeProjectSubtasks,
    highlightOverdueTasks,
    setHighlightOverdueTasks,
  } = useSettingsStore();


  const allThemes = [...BUILT_IN_THEMES, ...customThemes];
  const activeTheme = allThemes.find(t => t.id === activeThemeId) || BUILT_IN_THEMES[0];
  
  const [editingTheme, setEditingTheme] = useState<Theme>(activeTheme);

  // Sync internal editing state when activeTheme changes
  useEffect(() => {
    setEditingTheme(activeTheme);
  }, [activeTheme]);

  const handleColorChange = (key: keyof Theme['colors'], value: string) => {
    setEditingTheme(prev => ({
      ...prev,
      colors: { ...prev.colors, [key]: value }
    }));
  };

  const isBuiltIn = BUILT_IN_THEMES.some(t => t.id === editingTheme.id);
  const hasChanges = JSON.stringify(editingTheme.colors) !== JSON.stringify(activeTheme.colors);

  const handleSaveTheme = () => {
    if (isBuiltIn) {
      setPromptState({
        title: "New Custom Theme",
        message: "Enter a name for your custom theme:",
        initialValue: "My Custom Theme",
        onConfirm: (newName) => {
          setPromptState(null);
          if (!newName.trim()) return;
          const newTheme: Theme = {
            ...editingTheme,
            id: "custom-" + Date.now(),
            name: newName.trim(),
          };
          saveCustomTheme(newTheme);
          setActiveThemeId(newTheme.id);
        }
      });
    } else {
      saveCustomTheme(editingTheme);
    }
  };

  const handleOpenArchiveFile = async () => {
    try {
      const path = await getArchiveFilePath(archiveFormat);
      await openFileLink(path);
    } catch (e) {
      console.error(e);
      alert("Could not open archive file.");
    }
  };

  return (
    <div className="settings-dialog-overlay" onClick={onClose}>
      <div className="settings-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="settings-header">
          <h2>Settings</h2>
          <button className="settings-close-btn" onClick={onClose}>&times;</button>
        </div>
        <div className="settings-tabs">
          <button className={`settings-tab ${activeTab === "appearance" ? "active" : ""}`} onClick={() => setActiveTab("appearance")}>Appearance</button>
          <button className={`settings-tab ${activeTab === "columns" ? "active" : ""}`} onClick={() => setActiveTab("columns")}>Columns</button>
          <button className={`settings-tab ${activeTab === "themes" ? "active" : ""}`} onClick={() => setActiveTab("themes")}>Themes</button>
          <button className={`settings-tab ${activeTab === "behavior" ? "active" : ""}`} onClick={() => setActiveTab("behavior")}>Behavior</button>
          <button className={`settings-tab ${activeTab === "hotkeys" ? "active" : ""}`} onClick={() => setActiveTab("hotkeys")}>Hotkeys</button>
        </div>
        <div className="settings-content">
          {activeTab === "appearance" && (
            <>
              <div className="settings-group">
                <label>Font Size Offset</label>
                <input type="number" min="-5" max="50" value={fontSizeOffset} onChange={(e) => setFontSizeOffset(Number(e.target.value))} />
              </div>
              <div className="settings-group">
                <label>Indent Spacing (px)</label>
                <input type="number" min="8" max="100" value={indentSpacing} onChange={(e) => setIndentSpacing(Number(e.target.value))} />
              </div>
              <div className="settings-group">
                <label>Font Family</label>
                <select value={fontFamily} onChange={(e) => setFontFamily(e.target.value)}>
                  <option value='system-ui, -apple-system, "Segoe UI", sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji"'>System Default</option>
                  <option value='Arial, sans-serif'>Arial</option>
                  <option value='"Times New Roman", serif'>Times New Roman</option>
                  <option value='"Courier New", monospace'>Courier New</option>
                  <option value='Verdana, sans-serif'>Verdana</option>
                  <option value='Georgia, serif'>Georgia</option>
                </select>
              </div>
              <div className="settings-group">
                <label>Priority Colors in Grid</label>
                <select
                  value={priorityColorStyle}
                  onChange={(e) => setPriorityColorStyle(e.target.value as any)}
                >
                  <option value="none">None</option>
                  <option value="row">Whole Row</option>
                  <option value="cell">Priority Cell Only</option>
                </select>
                
                {priorityColorStyle !== "none" && (
                  <div style={{ marginTop: "12px", display: "flex", flexDirection: "column", gap: "8px", marginLeft: "12px", borderLeft: "2px solid var(--border)", paddingLeft: "12px" }}>
                    <label>Color Palette</label>
                    <select value={priorityColorMode} onChange={(e) => setPriorityColorMode(e.target.value as any)}>
                      <option value="default">Default</option>
                      <option value="gradient">Custom Gradient</option>
                      <option value="inverse">Inverse Default</option>
                      <option value="ocean">Ocean</option>
                      <option value="sunset">Sunset</option>
                      <option value="forest">Forest</option>
                      <option value="lavender">Lavender</option>
                    </select>
                    {priorityColorMode === "gradient" && (
                      <div style={{ display: "flex", gap: "16px", marginTop: "4px" }}>
                        <label style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                          <span style={{ fontSize: "0.9em" }}>Priority 1</span>
                          <input type="color" value={priorityColorStart} onChange={(e) => setPriorityColorStart(e.target.value)} />
                        </label>
                        <label style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                          <span style={{ fontSize: "0.9em" }}>Priority 10</span>
                          <input type="color" value={priorityColorEnd} onChange={(e) => setPriorityColorEnd(e.target.value)} />
                        </label>
                      </div>
                    )}
                  </div>
                )}
              </div>
              <div className="settings-group">
                <label style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: "normal" }}>
                  <input
                    type="checkbox"
                    checked={enableRowHover}
                    onChange={(e) => setEnableRowHover(e.target.checked)}
                  />
                  <strong>Enable Row Hover Highlighting</strong>
                </label>
              </div>
              <div className="settings-group">
                <label style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: "normal" }}>
                  <input
                    type="checkbox"
                    checked={showVerticalBorders}
                    onChange={(e) => setShowVerticalBorders(e.target.checked)}
                  />
                  <strong>Show Vertical Grid Lines</strong>
                </label>
              </div>
              <div className="settings-group">
                <label>Project Style</label>
                <select value={projectStyle} onChange={(e) => setProjectStyle(e.target.value as any)}>
                  <option value="none">None (Default)</option>
                  <option value="bold">Bold Title</option>
                  <option value="star">Emoji</option>
                  <option value="star-bold">Emoji + Bold</option>
                </select>
              </div>
              {(projectStyle === "star" || projectStyle === "star-bold") && (
                <div className="settings-group">
                  <label>Project Emoji</label>
                  <input
                    type="text"
                    value={projectEmoji}
                    onChange={(e) => setProjectEmoji(e.target.value)}
                    style={{ maxWidth: "100px" }}
                  />
                </div>
              )}
              <div className="settings-group">
                <label>Filter Presets Panel</label>
                <select
                  value={filterPresetPanelPosition}
                  onChange={(e) => setFilterPresetPanelPosition(e.target.value as "hidden" | "left" | "right" | "top")}
                >
                  <option value="hidden">Hidden</option>
                  <option value="left">Left Sidebar</option>
                  <option value="right">Right Sidebar</option>
                  <option value="top">Top (Below Filters)</option>
                </select>
              </div>
              <div className="settings-group">
                <label style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: "normal" }}>
                  <input
                    type="checkbox"
                    checked={highlightOverdueTasks}
                    onChange={(e) => setHighlightOverdueTasks(e.target.checked)}
                  />
                  <strong>Highlight Overdue Tasks</strong>
                </label>
                <span style={{ fontSize: "0.85em", color: "var(--text-muted)", marginLeft: "24px", display: "block", marginTop: "4px" }}>
                  Visually highlight tasks in red when their due date has passed.
                </span>
              </div>
            </>
          )}

          {activeTab === "columns" && (
            <ColumnPicker
              visible={visibleColumns}
              onChange={store.setVisibleColumns}
            />
          )}
          {activeTab === "themes" && (
            <>
              <div className="settings-group">
                <label>Active Theme</label>
                <select value={activeThemeId} onChange={(e) => setActiveThemeId(e.target.value)}>
                  <optgroup label="Built-in">
                    {BUILT_IN_THEMES.map(t => (
                      <option key={t.id} value={t.id}>{t.name}</option>
                    ))}
                  </optgroup>
                  {customThemes.length > 0 && (
                    <optgroup label="Custom">
                      {customThemes.map(t => (
                        <option key={t.id} value={t.id}>{t.name}</option>
                      ))}
                    </optgroup>
                  )}
                </select>
              </div>
              
              <div className="settings-group color-picker-grid">
                {Object.entries(editingTheme.colors).map(([key, val]) => (
                  <div key={key} className="color-item">
                    <span>{COLOR_LABELS[key as keyof ThemeColors] || key}</span>
                    <input 
                      type="color" 
                      value={val} 
                      onChange={(e) => handleColorChange(key as any, e.target.value)} 
                    />
                  </div>
                ))}
              </div>

              <div style={{ display: "flex", gap: "8px", marginTop: "16px" }}>
                <button 
                  className="btn btn-primary" 
                  onClick={handleSaveTheme} 
                  disabled={!hasChanges && !isBuiltIn}
                >
                  {isBuiltIn ? "Save as New Theme" : "Update Theme"}
                </button>
                {!isBuiltIn && (
                  <button className="btn btn-danger" onClick={() => deleteCustomTheme(editingTheme.id)}>
                    Delete Theme
                  </button>
                )}
              </div>
            </>
          )}
          {activeTab === "behavior" && (
            <>
              {__CALENDAR_ENABLED__ && (
                <div className="settings-group">
                  <label>Default Startup View</label>
                  <select value={defaultAppView} onChange={(e) => setDefaultAppView(e.target.value as any)}>
                    <option value="tasks">Tasks List</option>
                    <option value="calendar">Calendar</option>
                    <option value="lastOpen">Last Open View</option>
                  </select>
                </div>
              )}
              <div className="settings-group">
                <label style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: "normal" }}>
                  <input
                    type="checkbox"
                    checked={showPastDue}
                    onChange={(e) => setShowPastDue(e.target.checked)}
                  />
                  <strong>Include Past Due Tasks in Date Filters</strong>
                </label>
                <span style={{ fontSize: "0.85em", color: "var(--text-muted)", marginLeft: "24px", display: "block", marginTop: "4px" }}>
                  When using quick date filter buttons (Due Today, This Week, etc.), also show tasks whose due date has already passed.
                </span>
              </div>
              <div className="settings-group">
                <label style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: "normal" }}>
                  <input
                    type="checkbox"
                    checked={includeProjectSubtasks}
                    onChange={(e) => setIncludeProjectSubtasks(e.target.checked)}
                  />
                  <strong>Include Project Subtasks When Filtering</strong>
                </label>
                <span style={{ fontSize: "0.85em", color: "var(--text-muted)", marginLeft: "24px", display: "block", marginTop: "4px" }}>
                  When a project matches the active filters, also show its subtasks even if they do not match on their own.
                </span>
              </div>
              <div className="settings-group">
                <label style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: "normal" }}>
                  <input type="checkbox" checked={autoSaveEnabled} onChange={(e) => setAutoSaveEnabled(e.target.checked)} />
                  <strong>Enable Auto-Save</strong>
                </label>
              </div>
              {autoSaveEnabled && (
                <div className="settings-group">
                  <label>Auto-Save Interval (Minutes)</label>
                  <input type="number" min="1" max="60" value={autoSaveIntervalMinutes} onChange={(e) => setAutoSaveIntervalMinutes(Number(e.target.value))} />
                </div>
              )}
              <div className="settings-group">
                <label>Max Backups Per Tasklist (0 to disable)</label>
                <input type="number" min="0" max="100" value={maxBackups} onChange={(e) => setMaxBackups(Number(e.target.value))} />
              </div>
              <div className="settings-group">
                <label>Print Orientation</label>
                <select
                  value={printOrientation}
                  onChange={(e) => setPrintOrientation(e.target.value as "portrait" | "landscape")}
                >
                  <option value="portrait">Portrait (default)</option>
                  <option value="landscape">Landscape</option>
                </select>
              </div>
              <div className="settings-group">
                <label>Task Archive</label>
                <p style={{ margin: "0 0 10px", fontWeight: "normal", color: "var(--text-muted)", fontSize: "calc(12px + var(--font-offset, 0px))" }}>
                  All tasks removed via <strong>Archive Completed</strong> are stored in a
                  global backup file on your computer. You can browse them here at any time.
                </p>
                <div style={{ marginBottom: "12px" }}>
                  <label style={{ display: "inline-flex", alignItems: "center", gap: "8px", marginRight: "16px", fontWeight: "normal" }}>
                    <input
                      type="radio"
                      name="archiveFormat"
                      value="csv"
                      checked={archiveFormat === "csv"}
                      onChange={() => setArchiveFormat("csv")}
                    />
                    CSV
                  </label>
                  <label style={{ display: "inline-flex", alignItems: "center", gap: "8px", fontWeight: "normal" }}>
                    <input
                      type="radio"
                      name="archiveFormat"
                      value="json"
                      checked={archiveFormat === "json"}
                      onChange={() => setArchiveFormat("json")}
                    />
                    JSON
                  </label>
                </div>
                <button
                  id="open-archive-viewer-btn"
                  className="btn"
                  onClick={handleOpenArchiveFile}
                >
                  Open Archive File
                </button>
              </div>
            </>
          )}
          {activeTab === "hotkeys" && (
            <>
              <div className="settings-group">
                <label style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                  <span>Default Hotkey Modifier</span>
                  <input
                    value={useSettingsStore.getState().hotkeyModifier}
                    onKeyDown={(e) => {
                      e.preventDefault();
                      if (e.key === "Escape" || e.key === "Backspace") useSettingsStore.getState().setHotkeyModifier("default");
                      else useSettingsStore.getState().setHotkeyModifier(e.key.toLowerCase());
                    }}
                    readOnly
                    placeholder="default"
                    className="hotkey-input"
                    style={{ width: "200px" }}
                  />
                  <span style={{ fontSize: "12px", color: "var(--text-muted)", marginTop: "4px" }}>
                    Press any key to set the modifier (e.g. Control, Shift, Space). Press Esc or Backspace to reset to Default (Ctrl/Cmd based on OS).
                  </span>
                </label>
              </div>
              <div className="settings-group">
                <p style={{ margin: "0 0 16px", color: "var(--text-muted)", fontSize: "calc(13px + var(--font-offset, 0px))" }}>
                  Click an input and press any key to set the hotkey. Press <strong>Escape</strong> to clear a hotkey.
                </p>
                <div className="hotkey-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>

                  <label style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                    <span>Duplicate Task</span>
                    <input
                      value={useSettingsStore.getState().hotkeys.duplicateTask}
                      onKeyDown={(e) => {
                        e.preventDefault();
                        if (e.key === "Escape") setHotkey("duplicateTask", "");
                        else setHotkey("duplicateTask", e.key.toLowerCase());
                      }}
                      readOnly
                      placeholder="None"
                      className="hotkey-input"
                    />
                  </label>
                  <label style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                    <span>New Task</span>
                    <input
                      value={useSettingsStore.getState().hotkeys.newTask}
                      onKeyDown={(e) => {
                        e.preventDefault();
                        if (e.key === "Escape") setHotkey("newTask", "");
                        else setHotkey("newTask", e.key.toLowerCase());
                      }}
                      readOnly
                      placeholder="None"
                      className="hotkey-input"
                    />
                  </label>
                  <label style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                    <span>Quick Add Task</span>
                    <input
                      value={useSettingsStore.getState().hotkeys.quickAdd}
                      onKeyDown={(e) => {
                        e.preventDefault();
                        if (e.key === "Escape") setHotkey("quickAdd", "");
                        else setHotkey("quickAdd", e.key.toLowerCase());
                      }}
                      readOnly
                      placeholder="None"
                      className="hotkey-input"
                    />
                  </label>
                  <label style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                    <span>New Sub Task</span>
                    <input
                      value={useSettingsStore.getState().hotkeys.newSubTask}
                      onKeyDown={(e) => {
                        e.preventDefault();
                        if (e.key === "Escape") setHotkey("newSubTask", "");
                        else setHotkey("newSubTask", e.key.toLowerCase());
                      }}
                      readOnly
                      placeholder="None"
                      className="hotkey-input"
                    />
                  </label>
                  <label style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                    <span>Save</span>
                    <input
                      value={useSettingsStore.getState().hotkeys.save}
                      onKeyDown={(e) => {
                        e.preventDefault();
                        if (e.key === "Escape") setHotkey("save", "");
                        else setHotkey("save", e.key.toLowerCase());
                      }}
                      readOnly
                      placeholder="None"
                      className="hotkey-input"
                    />
                  </label>
                  <label style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                    <span>Open</span>
                    <input
                      value={useSettingsStore.getState().hotkeys.open}
                      onKeyDown={(e) => {
                        e.preventDefault();
                        if (e.key === "Escape") setHotkey("open", "");
                        else setHotkey("open", e.key.toLowerCase());
                      }}
                      readOnly
                      placeholder="None"
                      className="hotkey-input"
                    />
                  </label>
                  <label style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                    <span>Print</span>
                    <input
                      value={useSettingsStore.getState().hotkeys.print}
                      onKeyDown={(e) => {
                        e.preventDefault();
                        if (e.key === "Escape") setHotkey("print", "");
                        else setHotkey("print", e.key.toLowerCase());
                      }}
                      readOnly
                      placeholder="None"
                      className="hotkey-input"
                    />
                  </label>

                  <label style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                    <span>Toggle Fold All Tasks</span>
                    <input
                      value={useSettingsStore.getState().hotkeys.toggleFoldAll}
                      onKeyDown={(e) => {
                        e.preventDefault();
                        if (e.key === "Escape") setHotkey("toggleFoldAll", "");
                        else setHotkey("toggleFoldAll", e.key.toLowerCase());
                      }}
                      readOnly
                      placeholder="None"
                      className="hotkey-input"
                    />
                  </label>
                  <label style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                    <span>Focus Title Filter</span>
                    <input
                      value={useSettingsStore.getState().hotkeys.focusTitleFilter}
                      onKeyDown={(e) => {
                        e.preventDefault();
                        if (e.key === "Escape") setHotkey("focusTitleFilter", "");
                        else setHotkey("focusTitleFilter", e.key.toLowerCase());
                      }}
                      readOnly
                      placeholder="None"
                      className="hotkey-input"
                    />
                  </label>
                  <label style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                    <span>Focus Task</span>
                    <input
                      value={useSettingsStore.getState().hotkeys.focusTask}
                      onKeyDown={(e) => {
                        e.preventDefault();
                        if (e.key === "Escape") setHotkey("focusTask", "");
                        else setHotkey("focusTask", e.key.toLowerCase());
                      }}
                      readOnly
                      placeholder="None"
                      className="hotkey-input"
                    />
                  </label>
                  <label style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                    <span>Toggle Flat View</span>
                    <input
                      value={useSettingsStore.getState().hotkeys.toggleFlatView}
                      onKeyDown={(e) => {
                        e.preventDefault();
                        if (e.key === "Escape") setHotkey("toggleFlatView", "");
                        else setHotkey("toggleFlatView", e.key.toLowerCase());
                      }}
                      readOnly
                      placeholder="None"
                      className="hotkey-input"
                    />
                  </label>
                  <label style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                    <span>Clear Filters</span>
                    <input
                      value={useSettingsStore.getState().hotkeys.clearFilters}
                      onKeyDown={(e) => {
                        e.preventDefault();
                        if (e.key === "Escape") setHotkey("clearFilters", "");
                        else setHotkey("clearFilters", e.key.toLowerCase());
                      }}
                      readOnly
                      placeholder="None"
                      className="hotkey-input"
                    />
                  </label>
                </div>
              </div>
              <div className="settings-group" style={{ marginTop: "24px" }}>
                <h3 style={{ margin: "0 0 8px", fontSize: "1em", fontWeight: 600 }}>No Modifier Required</h3>
                <p style={{ margin: "0 0 16px", color: "var(--text-muted)", fontSize: "calc(13px + var(--font-offset, 0px))" }}>
                  These hotkeys trigger without holding the modifier key.
                </p>
                <div className="hotkey-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                  <label style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                    <span>Delete Task</span>
                    <input
                      value={useSettingsStore.getState().hotkeys.deleteTask}
                      onKeyDown={(e) => {
                        e.preventDefault();
                        if (e.key === "Escape") setHotkey("deleteTask", "");
                        else setHotkey("deleteTask", e.key.toLowerCase());
                      }}
                      readOnly
                      placeholder="None"
                      className="hotkey-input"
                    />
                  </label>
                  <label style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                    <span>Navigate Up</span>
                    <input
                      value={useSettingsStore.getState().hotkeys.navigateUp}
                      onKeyDown={(e) => {
                        e.preventDefault();
                        if (e.key === "Escape") setHotkey("navigateUp", "");
                        else setHotkey("navigateUp", e.key.toLowerCase());
                      }}
                      readOnly
                      placeholder="None"
                      className="hotkey-input"
                    />
                  </label>
                  <label style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                    <span>Navigate Down</span>
                    <input
                      value={useSettingsStore.getState().hotkeys.navigateDown}
                      onKeyDown={(e) => {
                        e.preventDefault();
                        if (e.key === "Escape") setHotkey("navigateDown", "");
                        else setHotkey("navigateDown", e.key.toLowerCase());
                      }}
                      readOnly
                      placeholder="None"
                      className="hotkey-input"
                    />
                  </label>
                </div>
              </div>
            </>
          )}

        </div>
        <div className="settings-footer">
          <span style={{ alignSelf: "center", color: "var(--text-muted)", fontSize: "0.9em" }}>
            v{appVersion || "..."}
          </span>
          <button 
            className="btn" 
            onClick={() => checkForUpdates(false)} 
            disabled={isChecking}
            style={{ marginLeft: "10px" }}
          >
            {isChecking ? "Checking..." : "Check for Updates"}
          </button>
          <div style={{ flex: 1 }}></div>
          <div style={{ display: "flex", gap: "8px" }}>
            <button 
              className="btn btn-danger" 
              style={{ opacity: 0.8 }}
              onClick={() => {
                setConfirmState({
                  title: "Reset Settings",
                  message: "Are you sure you want to reset all settings to their defaults? This will delete any custom themes.",
                  confirmLabel: "Reset",
                  onConfirm: () => {
                    setConfirmState(null);
                    resetSettings();
                    store.resetVisibleColumns();
                  }
                });
              }}
            >
              Reset to Defaults
            </button>
            <button className="btn" onClick={onClose}>Close</button>
          </div>
        </div>
      </div>
      {confirmState && (
        <ConfirmDialog
          title={confirmState.title}
          message={confirmState.message}
          confirmLabel={confirmState.confirmLabel}
          cancelLabel={confirmState.cancelLabel}
          onConfirm={confirmState.onConfirm}
          onCancel={() => setConfirmState(null)}
        />
      )}
      {promptState && (
        <PromptDialog
          title={promptState.title}
          message={promptState.message}
          initialValue={promptState.initialValue}
          onConfirm={promptState.onConfirm}
          onCancel={() => setPromptState(null)}
        />
      )}
    </div>
  );
}
