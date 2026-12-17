import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { Scores } from "@/lib/riasec";
import { Hexagon } from "./Hexagon";

afterEach(cleanup);

describe("Hexagon saved scores", () => {
  it("renders injected SVG as text, never as executable elements", () => {
    const payload = '</text><circle id="injected" onload="window.compromised=true"/><script>window.compromised=true</script><text>';
    // Stored JSON is untrusted even when the application types it as Scores.
    const scores = { R: payload, I: 12, A: 14, S: 10, E: 8, C: 6 } as unknown as Scores;
    const { container } = render(<Hexagon puntajes={scores} codigo="RIA" />);

    expect(screen.getByText(`${payload} pts`)).toBeInTheDocument();
    expect(container.querySelector("#injected, script, [onload]")).toBeNull();
    expect(screen.getByRole("img")).toHaveAttribute("aria-label", expect.stringContaining(payload));
  });

  it("preserves scores and the six chart sectors for a normal result", () => {
    const { container } = render(<Hexagon puntajes={{ R: 34, I: 22, A: 17, S: 0, E: -4, C: 6 }} codigo="RIA" />);

    expect(screen.getByText("34 pts")).toBeInTheDocument();
    expect(screen.getByText("-4 pts")).toBeInTheDocument();
    expect(container.querySelectorAll("linearGradient")).toHaveLength(6);
    expect(container.querySelectorAll("polygon[fill]")).toHaveLength(6);
  });
});