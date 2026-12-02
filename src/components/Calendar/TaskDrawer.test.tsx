// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { TaskDrawer } from "./TaskDrawer";
import { useSettingsStore } from "../../store/settingsStore";
import { createTask } from "../../types/task";

describe("TaskDrawer - project subtask filtering", () => {
  const today = (() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  })();

  const tasks = [
    createTask({ id: "project", title: "Website Launch", isProject: true, dueDate: today }),
    createTask({ id: "child", title: "Write Copy", parentId: "project", dueDate: null }),
    createTask({ id: "archived-child", title: "Old Draft", parentId: "project", archived: true }),
    createTask({ id: "other", title: "Buy Milk", dueDate: null }),
  ];

  beforeEach(() => {
    useSettingsStore.setState({
      includeProjectSubtasks: true,
      showPastDue: false,
      highlightOverdueTasks: false,
    });
  });

  afterEach(cleanup);

  it("shows non-archived project subtasks when searching or filtering by date if enabled", () => {
    render(<TaskDrawer tasks={tasks} onClose={vi.fn()} />);

    fireEvent.change(screen.getByPlaceholderText("Search tasks…"), {
      target: { value: "website" },
    });
    expect(screen.getByText("Website Launch")).toBeTruthy();
    expect(screen.getByText("Write Copy")).toBeTruthy();
    expect(screen.queryByText("Old Draft")).toBeNull();
    expect(screen.queryByText("Buy Milk")).toBeNull();

    fireEvent.change(screen.getByPlaceholderText("Search tasks…"), {
      target: { value: "" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Today" }));
    expect(screen.getByText("Website Launch")).toBeTruthy();
    expect(screen.getByText("Write Copy")).toBeTruthy();
    expect(screen.queryByText("Buy Milk")).toBeNull();
  });

  it("hides non-matching project subtasks when includeProjectSubtasks is disabled", () => {
    useSettingsStore.setState({ includeProjectSubtasks: false });
    render(<TaskDrawer tasks={tasks} onClose={vi.fn()} />);

    fireEvent.click(screen.getByRole("button", { name: "Today" }));
    expect(screen.getByText("Website Launch")).toBeTruthy();
    expect(screen.queryByText("Write Copy")).toBeNull();
  });
});
