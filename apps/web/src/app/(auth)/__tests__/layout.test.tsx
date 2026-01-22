import React from "react";
import { render, screen } from "@testing-library/react";
import AuthLayout from "../layout";

// Mock the globals.css import
jest.mock("../../globals.css", () => ({}), { virtual: true });

describe("AuthLayout component", () => {
  it("should render children correctly", () => {
    // Arrange
    const testChild = (
      <div data-testid="test-child">
        <h1>Sign In</h1>
        <p>Welcome to Ledger</p>
      </div>
    );

    // Act
    render(<AuthLayout>{testChild}</AuthLayout>);

    // Assert
    expect(screen.getByTestId("test-child")).toBeInTheDocument();
    expect(screen.getByText("Sign In")).toBeInTheDocument();
    expect(screen.getByText("Welcome to Ledger")).toBeInTheDocument();
  });

  it("should render multiple children correctly", () => {
    // Arrange
    const multipleChildren = (
      <>
        <div data-testid="child-1">First child</div>
        <div data-testid="child-2">Second child</div>
        <div data-testid="child-3">Third child</div>
      </>
    );

    // Act
    render(<AuthLayout>{multipleChildren}</AuthLayout>);

    // Assert
    expect(screen.getByTestId("child-1")).toBeInTheDocument();
    expect(screen.getByTestId("child-2")).toBeInTheDocument();
    expect(screen.getByTestId("child-3")).toBeInTheDocument();
    expect(screen.getByText("First child")).toBeInTheDocument();
    expect(screen.getByText("Second child")).toBeInTheDocument();
    expect(screen.getByText("Third child")).toBeInTheDocument();
  });

  it("should render the layout structure with correct branding", () => {
    // Arrange
    const testChild = <div data-testid="auth-form">Auth Form</div>;

    // Act
    render(<AuthLayout>{testChild}</AuthLayout>);

    // Assert
    // Check for header elements
    expect(screen.getByText("Ledger")).toBeInTheDocument();
    expect(screen.getByText("Work memory")).toBeInTheDocument();
    
    // Check that children are rendered
    expect(screen.getByTestId("auth-form")).toBeInTheDocument();
  });

  it("should render children within main element", () => {
    // Arrange
    const testChild = (
      <button data-testid="auth-button">Sign In Button</button>
    );

    // Act
    const { container } = render(<AuthLayout>{testChild}</AuthLayout>);

    // Assert
    const mainElement = container.querySelector("main");
    expect(mainElement).toBeInTheDocument();
    
    // Check that the child is inside the main element
    const button = screen.getByTestId("auth-button");
    expect(mainElement).toContainElement(button);
  });

  it("should apply correct CSS classes to maintain layout structure", () => {
    // Arrange
    const testChild = <div>Content</div>;

    // Act
    const { container } = render(<AuthLayout>{testChild}</AuthLayout>);

    // Assert
    const htmlElement = container.querySelector("html");
    expect(htmlElement).toHaveAttribute("lang", "en");
    
    const bodyElement = container.querySelector("body");
    expect(bodyElement).toHaveClass("min-h-screen", "text-ink");
  });

  it("should handle null children gracefully", () => {
    // Act & Assert - should not throw
    expect(() => {
      render(<AuthLayout>{null}</AuthLayout>);
    }).not.toThrow();
  });

  it("should handle text children correctly", () => {
    // Arrange
    const textChild = "This is plain text content";

    // Act
    render(<AuthLayout>{textChild}</AuthLayout>);

    // Assert
    expect(screen.getByText(textChild)).toBeInTheDocument();
  });
});
