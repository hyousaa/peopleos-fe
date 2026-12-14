import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { EmptyState, StatusPill } from "./components";

describe("StatusPill", () => {
  it("renders a word alongside the status colour", () => {
    render(<StatusPill status="in_review" />);
    expect(screen.getByText("In review")).toBeInTheDocument();
  });
});

describe("EmptyState", () => {
  it("shows a title and an explanation", () => {
    render(<EmptyState title="No approvals waiting" detail="Nothing is assigned to you right now." />);
    expect(screen.getByText("No approvals waiting")).toBeInTheDocument();
    expect(screen.getByText("Nothing is assigned to you right now.")).toBeInTheDocument();
  });
});
