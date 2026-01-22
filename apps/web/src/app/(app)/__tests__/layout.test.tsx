import React from "react";
import { render, screen } from "@testing-library/react";
import AppLayout, { metadata } from "../layout";

// Mock the globals.css import
jest.mock("../../globals.css", () => ({}), { virtual: true });

// Mock the SiteNav component
jest.mock("@/components/site-nav", () => ({
  SiteNav: () => <nav data-testid="site-nav">Site Navigation</nav>,
}));

// Mock the Toaster component
jest.mock("@/components/ui/toaster", () => ({
  Toaster: () => <div data-testid="toaster">Toaster</div>,
}));

describe("AppLayout component", () => {
  describe("metadata", () => {
    it("should have correct metadata", () => {
      // Assert
      expect(metadata).toEqual({
        title: "Ledger",
        description: "Work memory with citations",
      });
    });
  });

  describe("children rendering", () => {
    it("should render children correctly", () => {
      // Arrange
      const testChild = (
        <div data-testid="test-child">
          <h1>Dashboard</h1>
          <p>Welcome to the app</p>
        </div>
      );

      // Act
      render(<AppLayout>{testChild}</AppLayout>);

      // Assert
      expect(screen.getByTestId("test-child")).toBeInTheDocument();
      expect(screen.getByText("Dashboard")).toBeInTheDocument();
      expect(screen.getByText("Welcome to the app")).toBeInTheDocument();
    });

    it("should render multiple children correctly", () => {
      // Arrange
      const multipleChildren = (
        <>
          <div data-testid="child-1">First section</div>
          <div data-testid="child-2">Second section</div>
          <div data-testid="child-3">Third section</div>
        </>
      );

      // Act
      render(<AppLayout>{multipleChildren}</AppLayout>);

      // Assert
      expect(screen.getByTestId("child-1")).toBeInTheDocument();
      expect(screen.getByTestId("child-2")).toBeInTheDocument();
      expect(screen.getByTestId("child-3")).toBeInTheDocument();
      expect(screen.getByText("First section")).toBeInTheDocument();
      expect(screen.getByText("Second section")).toBeInTheDocument();
      expect(screen.getByText("Third section")).toBeInTheDocument();
    });

    it("should render children within main element", () => {
      // Arrange
      const testChild = (
        <article data-testid="main-content">Main content goes here</article>
      );

      // Act
      const { container } = render(<AppLayout>{testChild}</AppLayout>);

      // Assert
      const mainElement = container.querySelector("main");
      expect(mainElement).toBeInTheDocument();

      // Check that the child is inside the main element
      const article = screen.getByTestId("main-content");
      expect(mainElement).toContainElement(article);
    });

    it("should handle null children gracefully", () => {
      // Act & Assert - should not throw
      expect(() => {
        render(<AppLayout>{null}</AppLayout>);
      }).not.toThrow();
    });

    it("should handle text children correctly", () => {
      // Arrange
      const textChild = "This is plain text page content";

      // Act
      render(<AppLayout>{textChild}</AppLayout>);

      // Assert
      expect(screen.getByText(textChild)).toBeInTheDocument();
    });
  });

  describe("layout structure", () => {
    it("should render the layout with correct branding", () => {
      // Arrange
      const testChild = <div data-testid="page-content">Page Content</div>;

      // Act
      render(<AppLayout>{testChild}</AppLayout>);

      // Assert
      // Check for header elements
      expect(screen.getByText("Ledger")).toBeInTheDocument();
      expect(screen.getByText("Work memory")).toBeInTheDocument();

      // Check that children are rendered
      expect(screen.getByTestId("page-content")).toBeInTheDocument();
    });

    it("should render SiteNav component in header", () => {
      // Arrange
      const testChild = <div>Content</div>;

      // Act
      render(<AppLayout>{testChild}</AppLayout>);

      // Assert
      expect(screen.getByTestId("site-nav")).toBeInTheDocument();
      expect(screen.getByText("Site Navigation")).toBeInTheDocument();
    });

    it("should render Toaster component", () => {
      // Arrange
      const testChild = <div>Content</div>;

      // Act
      render(<AppLayout>{testChild}</AppLayout>);

      // Assert
      expect(screen.getByTestId("toaster")).toBeInTheDocument();
    });

    it("should apply correct HTML attributes and CSS classes", () => {
      // Arrange
      const testChild = <div>Content</div>;

      // Act
      const { container } = render(<AppLayout>{testChild}</AppLayout>);

      // Assert
      const htmlElement = container.querySelector("html");
      expect(htmlElement).toHaveAttribute("lang", "en");

      const bodyElement = container.querySelector("body");
      expect(bodyElement).toHaveClass("min-h-screen", "text-ink");
    });

    it("should have header and main elements in correct structure", () => {
      // Arrange
      const testChild = <div data-testid="content">App Content</div>;

      // Act
      const { container } = render(<AppLayout>{testChild}</AppLayout>);

      // Assert
      const header = container.querySelector("header");
      const main = container.querySelector("main");

      expect(header).toBeInTheDocument();
      expect(main).toBeInTheDocument();

      // Verify SiteNav is in header
      const siteNav = screen.getByTestId("site-nav");
      expect(header).toContainElement(siteNav);

      // Verify children are in main
      const content = screen.getByTestId("content");
      expect(main).toContainElement(content);
    });
  });
});
