import { describe, expect, it } from "vitest";
import { audioShort } from "@/components/site/PosterCard";
import { isCompleted, toggleCompleted, type Library } from "@/lib/library";

const empty: Library = { favorites: [], completed: [], history: [], watched: {} };

describe("cards", () => {
  it("mostra o áudio curto como no app", () => {
    expect(audioShort("Legendado")).toBe("Leg");
    expect(audioShort("Dublado")).toBe("Dub");
    expect(audioShort("Dublado & Legendado")).toBe("Dub | Leg");
    expect(audioShort("")).toBe("");
  });

  it("marca e desmarca completo", () => {
    const ref = { path: "/anime/abc", title: "Teste", image: "" };
    const on: Library = { ...empty, ...toggleCompleted(empty, ref) };
    expect(isCompleted(on, ref.path)).toBe(true);
    const off: Library = { ...on, ...toggleCompleted(on, ref) };
    expect(isCompleted(off, ref.path)).toBe(false);
  });
});
