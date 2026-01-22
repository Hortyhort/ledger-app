import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import { CaptureList } from "../capture-list";

// Mock the API client
const mockApiFetch = jest.fn();
jest.mock("@/lib/api-client", () => ({
  apiFetch: (...args: any[]) => mockApiFetch(...args),
  ApiError: class ApiError extends Error {
    constructor(message: string) {
      super(message);
    }
  },
}));

// Mock the toast hook
const mockToast = jest.fn();
jest.mock("@/hooks/use-toast", () => ({
  useToast: () => ({
    toast: mockToast,
  }),
}));

// Mock CaptureItem component
jest.mock("../capture-item", () => ({
  CaptureItem: ({ capture }: any) => (
    <div data-testid={`capture-item-${capture.id}`}>{capture.title}</div>
  ),
}));

describe("CaptureList component", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockApiFetch.mockClear();
    mockToast.mockClear();
  });

  describe("emptyState rendering", () => {
    it("should render custom emptyState node when provided and list is empty", async () => {
      // Arrange
      mockApiFetch.mockResolvedValueOnce({
        items: [],
        nextCursor: null,
      });

      const customEmptyState = (
        <div data-testid="custom-empty-state">
          <p>Custom empty state message</p>
        </div>
      );

      // Act
      render(<CaptureList emptyState={customEmptyState} />);

      // Assert
      await waitFor(() => {
        expect(screen.getByTestId("custom-empty-state")).toBeInTheDocument();
        expect(screen.getByText("Custom empty state message")).toBeInTheDocument();
      });
    });

    it("should not render emptyState when items are present", async () => {
      // Arrange
      const mockCaptures = [
        {
          id: "capture-1",
          userId: "user-1",
          projectId: null,
          type: "note" as const,
          title: "Test Capture 1",
          url: "https://example.com",
          sourceDomain: "example.com",
          contentText: "Test content 1",
          createdAt: "2026-01-22T00:00:00Z",
          updatedAt: "2026-01-22T00:00:00Z",
        },
        {
          id: "capture-2",
          userId: "user-1",
          projectId: null,
          type: "decision" as const,
          title: "Test Capture 2",
          url: "https://example.com",
          sourceDomain: "example.com",
          contentText: "Test content 2",
          createdAt: "2026-01-22T01:00:00Z",
          updatedAt: "2026-01-22T01:00:00Z",
        },
      ];

      mockApiFetch.mockResolvedValueOnce({
        items: mockCaptures,
        nextCursor: null,
      });

      const customEmptyState = (
        <div data-testid="custom-empty-state">
          <p>Custom empty state message</p>
        </div>
      );

      // Act
      render(<CaptureList emptyState={customEmptyState} />);

      // Assert
      await waitFor(() => {
        expect(screen.queryByTestId("custom-empty-state")).not.toBeInTheDocument();
        expect(screen.getByTestId("capture-item-capture-1")).toBeInTheDocument();
        expect(screen.getByTestId("capture-item-capture-2")).toBeInTheDocument();
      });
    });

    it("should render default inbox empty state when no custom emptyState provided and no projectId", async () => {
      // Arrange
      mockApiFetch.mockResolvedValueOnce({
        items: [],
        nextCursor: null,
      });

      // Act
      render(<CaptureList />);

      // Assert
      await waitFor(() => {
        expect(screen.getByText("Inbox empty")).toBeInTheDocument();
        expect(screen.getByText("Your inbox is empty.")).toBeInTheDocument();
        expect(screen.getByText("Save something from the web.")).toBeInTheDocument();
      });
    });

    it("should render default project empty state when no custom emptyState provided and projectId is set", async () => {
      // Arrange
      mockApiFetch.mockResolvedValueOnce({
        items: [],
        nextCursor: null,
      });

      // Act
      render(<CaptureList projectId="project-123" />);

      // Assert
      await waitFor(() => {
        expect(screen.getByText("No captures")).toBeInTheDocument();
        expect(screen.getByText("Nothing assigned yet.")).toBeInTheDocument();
        expect(screen.getByText("Assign captures from the inbox.")).toBeInTheDocument();
      });
    });

    it("should not render emptyState during loading", async () => {
      // Arrange
      mockApiFetch.mockImplementation(
        () => new Promise(() => {}) // Never resolves to simulate loading
      );

      const customEmptyState = (
        <div data-testid="custom-empty-state">
          <p>Custom empty state message</p>
        </div>
      );

      // Act
      render(<CaptureList emptyState={customEmptyState} />);

      // Assert
      // Loading state should be visible, not empty state
      expect(screen.queryByTestId("custom-empty-state")).not.toBeInTheDocument();
    });

    it("should not render emptyState when there is an error", async () => {
      // Arrange
      mockApiFetch.mockRejectedValueOnce(new Error("Failed to fetch"));

      const customEmptyState = (
        <div data-testid="custom-empty-state">
          <p>Custom empty state message</p>
        </div>
      );

      // Act
      render(<CaptureList emptyState={customEmptyState} />);

      // Assert
      await waitFor(() => {
        expect(screen.queryByTestId("custom-empty-state")).not.toBeInTheDocument();
        // Error message should be displayed instead
        expect(screen.getByText("Unable to load captures.")).toBeInTheDocument();
      });
    });

    it("should render correct count with custom emptyState", async () => {
      // Arrange
      mockApiFetch.mockResolvedValueOnce({
        items: [],
        nextCursor: null,
      });

      const customEmptyState = (
        <div data-testid="custom-empty-state">
          <p>No items found</p>
        </div>
      );

      // Act
      render(<CaptureList emptyState={customEmptyState} heading="My Custom List" />);

      // Assert
      await waitFor(() => {
        expect(screen.getByText("My Custom List")).toBeInTheDocument();
        expect(screen.getByText("0 items")).toBeInTheDocument();
        expect(screen.getByTestId("custom-empty-state")).toBeInTheDocument();
      });
    });
  });
});
