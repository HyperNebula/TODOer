// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";

const { saved, save } = vi.hoisted(() => ({
  saved: vi.fn(),
  save: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("@tauri-apps/plugin-store", () => ({
  LazyStore: class {
    get = vi.fn().mockImplementation(() => saved());
    set = vi.fn().mockImplementation((_key, value) => {
      saved.mockResolvedValue(value);
      return Promise.resolve();
    });
    save = save;
  },
}));

vi.mock("@tauri-apps/api/app", () => ({
  getVersion: vi.fn().mockResolvedValue("1.4.5"),
}));

vi.mock("./Updater", () => ({
  useUpdater: () => ({ checkForUpdates: vi.fn(), isChecking: false }),
}));

vi.stubGlobal("__CALENDAR_ENABLED__", false);
vi.stubGlobal("__APP_VERSION__", "1.4.5");

import { SettingsDialog } from "./SettingsDialog";
import { useSettingsStore } from "../store/settingsStore";

describe("SettingsDialog - includeProjectSubtasks", () => {
  beforeEach(async () => {
    useSettingsStore.getState().resetSettings();
    await Promise.resolve();
    save.mockClear();
  });

  afterEach(cleanup);

  it("defaults includeProjectSubtasks to true and persists changes", async () => {
    render(<SettingsDialog onClose={vi.fn()} />);

    fireEvent.click(screen.getByRole("button", { name: "Behavior" }));
    const checkbox = screen.getByLabelText(/Include Project Subtasks When Filtering/i) as HTMLInputElement;
    expect(checkbox.checked).toBe(true);

    fireEvent.click(checkbox);
    expect(checkbox.checked).toBe(false);
    expect(useSettingsStore.getState().includeProjectSubtasks).toBe(false);

    await waitFor(() => expect(save).toHaveBeenCalled());
    const stored = await saved();
    expect(stored.includeProjectSubtasks).toBe(false);

    useSettingsStore.setState({ includeProjectSubtasks: true });
    saved.mockResolvedValue(stored);
    await useSettingsStore.getState().loadSettings();
    expect(useSettingsStore.getState().includeProjectSubtasks).toBe(false);
  });
});
