import { NotepadNav } from "@/components/index/NotepadNav";
import type { Note } from "@/models/note";
import { fireEvent, screen } from "@testing-library/react-native";
import { createUser } from "../helpers/mockUser";
import { mockExpoRouter } from "../helpers/mockExpoRouter";
import { renderWithTheme } from "../helpers/renderWithTheme";

function makeNotes(count: number): Note[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `note-${i}`,
    title: `Note ${i}`,
    body: `Body ${i}`,
<<<<<<< Updated upstream
    createdAt: new Date(Date.now() - i * 1000),
||||||| Stash base
=======
    createdAt: new Date(Date.now() - i * 1000).toISOString(),
>>>>>>> Stashed changes
  }));
}

describe("E16 — NotepadNav empty state (EP)", () => {
  it("shows empty copy when there are no notes", () => {
    renderWithTheme(<NotepadNav user={createUser({ notes: [] })} />);

    expect(screen.getByText("Notepad")).toBeOnTheScreen();
    expect(screen.getByText("No notes yet.")).toBeOnTheScreen();
  });
});

describe("E17 — NotepadNav recent notes (ST)", () => {
  beforeEach(() => {
    mockExpoRouter.push.mockClear();
  });

  it("navigates to note detail and full list", () => {
    renderWithTheme(<NotepadNav user={createUser({ notes: makeNotes(6) })} />);

    expect(screen.getByText("Note 0")).toBeOnTheScreen();
    fireEvent.press(screen.getByText("Note 0"));
    expect(mockExpoRouter.push).toHaveBeenCalledWith("/(tabs)/notes/note-0");

    fireEvent.press(screen.getByText("View more"));
    expect(mockExpoRouter.push).toHaveBeenCalledWith("/(tabs)/notes");
  });
});
