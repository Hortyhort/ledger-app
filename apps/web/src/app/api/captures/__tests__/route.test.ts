/**
 * @jest-environment node
 */
import { POST } from "../route";

// Mock dependencies
jest.mock("@ledger/db", () => ({
  db: {
    select: jest.fn(),
    insert: jest.fn(),
  },
  and: jest.fn((...args) => ({ type: "and", args })),
  eq: jest.fn((field, value) => ({ type: "eq", field, value })),
}));

jest.mock("@ledger/db/schema", () => ({
  captures: {
    userId: "captures.userId",
    projectId: "captures.projectId",
    type: "captures.type",
    title: "captures.title",
  },
  projects: {
    id: "projects.id",
    userId: "projects.userId",
  },
}));

jest.mock("@/lib/auth", () => ({
  getAuthContext: jest.fn(),
  AuthRequiredError: class AuthRequiredError extends Error {},
}));

// Import mocked modules
import { db } from "@ledger/db";
import { getAuthContext } from "@/lib/auth";

describe("POST /api/captures/route.ts", () => {
  const mockUserId = "test-user-123";
  const mockProjectId = "project-789";

  beforeEach(() => {
    jest.clearAllMocks();
    (getAuthContext as jest.Mock).mockResolvedValue({ userId: mockUserId });
  });

  describe("projectId validation", () => {
    it("should validate projectId and return 404 if project not found", async () => {
      // Arrange
      const mockRequest = new Request("http://localhost:3000/api/captures", {
        method: "POST",
        body: JSON.stringify({
          type: "note",
          projectId: mockProjectId,
          title: "Test capture",
          url: "https://example.com",
          contentText: "Test content",
        }),
      });

      // Mock project not found
      const mockSelectFrom = jest.fn().mockReturnThis();
      const mockWhere = jest.fn().mockReturnThis();
      const mockLimit = jest.fn().mockResolvedValue([]);

      (db.select as jest.Mock).mockReturnValue({
        from: mockSelectFrom.mockReturnValue({
          where: mockWhere.mockReturnValue({
            limit: mockLimit,
          }),
        }),
      });

      // Act
      const response = await POST(mockRequest);
      const responseData = await response.json();

      // Assert
      expect(response.status).toBe(404);
      expect(responseData).toEqual({ error: "Project not found" });
      expect(db.select).toHaveBeenCalled();
      expect(db.insert).not.toHaveBeenCalled();
    });

    it("should create capture when projectId is valid and project exists", async () => {
      // Arrange
      const mockRequest = new Request("http://localhost:3000/api/captures", {
        method: "POST",
        body: JSON.stringify({
          type: "note",
          projectId: mockProjectId,
          title: "Test capture",
          url: "https://example.com/page",
          contentText: "Test content",
        }),
      });

      // Mock project found
      const mockSelectFrom = jest.fn().mockReturnThis();
      const mockSelectWhere = jest.fn().mockReturnThis();
      const mockSelectLimit = jest.fn().mockResolvedValue([{ id: mockProjectId }]);

      (db.select as jest.Mock).mockReturnValue({
        from: mockSelectFrom.mockReturnValue({
          where: mockSelectWhere.mockReturnValue({
            limit: mockSelectLimit,
          }),
        }),
      });

      // Mock insert
      const mockInsertValues = jest.fn().mockReturnThis();
      const mockInsertReturning = jest.fn().mockResolvedValue([
        {
          id: "capture-123",
          userId: mockUserId,
          projectId: mockProjectId,
          type: "note",
          title: "Test capture",
          url: "https://example.com/page",
          sourceDomain: "example.com",
          contentText: "Test content",
          createdAt: new Date("2026-01-22T00:00:00Z"),
          updatedAt: new Date("2026-01-22T00:00:00Z"),
        },
      ]);

      (db.insert as jest.Mock).mockReturnValue({
        values: mockInsertValues.mockReturnValue({
          returning: mockInsertReturning,
        }),
      });

      // Act
      const response = await POST(mockRequest);
      const responseData = await response.json();

      // Assert
      expect(response.status).toBe(200);
      expect(responseData).toHaveProperty("id", "capture-123");
      expect(responseData).toHaveProperty("projectId", mockProjectId);
      expect(responseData).toHaveProperty("title", "Test capture");
      expect(db.select).toHaveBeenCalled();
      expect(db.insert).toHaveBeenCalled();
    });

    it("should create capture when projectId is null", async () => {
      // Arrange
      const mockRequest = new Request("http://localhost:3000/api/captures", {
        method: "POST",
        body: JSON.stringify({
          type: "note",
          projectId: null,
          title: "Test capture",
          url: "https://example.com/page",
          contentText: "Test content",
        }),
      });

      // Mock insert (no project validation when projectId is null)
      const mockInsertValues = jest.fn().mockReturnThis();
      const mockInsertReturning = jest.fn().mockResolvedValue([
        {
          id: "capture-123",
          userId: mockUserId,
          projectId: null,
          type: "note",
          title: "Test capture",
          url: "https://example.com/page",
          sourceDomain: "example.com",
          contentText: "Test content",
          createdAt: new Date("2026-01-22T00:00:00Z"),
          updatedAt: new Date("2026-01-22T00:00:00Z"),
        },
      ]);

      (db.insert as jest.Mock).mockReturnValue({
        values: mockInsertValues.mockReturnValue({
          returning: mockInsertReturning,
        }),
      });

      // Act
      const response = await POST(mockRequest);
      const responseData = await response.json();

      // Assert
      expect(response.status).toBe(200);
      expect(responseData).toHaveProperty("id", "capture-123");
      expect(responseData).toHaveProperty("projectId", null);
      expect(db.select).not.toHaveBeenCalled(); // Project validation should be skipped
      expect(db.insert).toHaveBeenCalled();
    });

    it("should create capture when projectId is undefined", async () => {
      // Arrange
      const mockRequest = new Request("http://localhost:3000/api/captures", {
        method: "POST",
        body: JSON.stringify({
          type: "note",
          title: "Test capture",
          url: "https://example.com/page",
          contentText: "Test content",
          // projectId is omitted
        }),
      });

      // Mock insert (no project validation when projectId is undefined)
      const mockInsertValues = jest.fn().mockReturnThis();
      const mockInsertReturning = jest.fn().mockResolvedValue([
        {
          id: "capture-123",
          userId: mockUserId,
          projectId: null,
          type: "note",
          title: "Test capture",
          url: "https://example.com/page",
          sourceDomain: "example.com",
          contentText: "Test content",
          createdAt: new Date("2026-01-22T00:00:00Z"),
          updatedAt: new Date("2026-01-22T00:00:00Z"),
        },
      ]);

      (db.insert as jest.Mock).mockReturnValue({
        values: mockInsertValues.mockReturnValue({
          returning: mockInsertReturning,
        }),
      });

      // Act
      const response = await POST(mockRequest);
      const responseData = await response.json();

      // Assert
      expect(response.status).toBe(200);
      expect(responseData).toHaveProperty("id", "capture-123");
      expect(responseData).toHaveProperty("projectId", null);
      expect(db.select).not.toHaveBeenCalled(); // Project validation should be skipped
      expect(db.insert).toHaveBeenCalled();
    });
  });
});
