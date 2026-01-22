/**
 * @jest-environment node
 */
import { NextResponse } from "next/server";
import { PATCH } from "../[id]/route";

// Mock dependencies
jest.mock("@ledger/db", () => ({
  db: {
    select: jest.fn(),
    update: jest.fn(),
  },
  and: jest.fn((...args) => ({ type: "and", args })),
  eq: jest.fn((field, value) => ({ type: "eq", field, value })),
}));

jest.mock("@ledger/db/schema", () => ({
  captures: {
    id: "captures.id",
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

describe("PATCH /api/captures/[id]/route.ts", () => {
  const mockUserId = "test-user-123";
  const mockCaptureId = "capture-456";
  const mockProjectId = "project-789";

  beforeEach(() => {
    jest.clearAllMocks();
    (getAuthContext as jest.Mock).mockResolvedValue({ userId: mockUserId });
  });

  describe("projectId validation", () => {
    it("should validate projectId and return 404 if project not found", async () => {
      // Arrange
      const mockRequest = new Request("http://localhost:3000/api/captures/capture-456", {
        method: "PATCH",
        body: JSON.stringify({
          projectId: mockProjectId,
        }),
      });

      const mockParams = { params: { id: mockCaptureId } };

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
      const response = await PATCH(mockRequest, mockParams);
      const responseData = await response.json();

      // Assert
      expect(response.status).toBe(404);
      expect(responseData).toEqual({ error: "Project not found" });
      expect(db.select).toHaveBeenCalled();
    });

    it("should allow update when projectId is valid and project exists", async () => {
      // Arrange
      const mockRequest = new Request("http://localhost:3000/api/captures/capture-456", {
        method: "PATCH",
        body: JSON.stringify({
          projectId: mockProjectId,
          title: "Updated title",
        }),
      });

      const mockParams = { params: { id: mockCaptureId } };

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

      // Mock update
      const mockUpdateSet = jest.fn().mockReturnThis();
      const mockUpdateWhere = jest.fn().mockReturnThis();
      const mockUpdateReturning = jest.fn().mockResolvedValue([
        {
          id: mockCaptureId,
          userId: mockUserId,
          projectId: mockProjectId,
          type: "note",
          title: "Updated title",
          url: null,
          sourceDomain: null,
          contentText: "Test content",
          createdAt: new Date("2026-01-22T00:00:00Z"),
          updatedAt: new Date("2026-01-22T01:00:00Z"),
        },
      ]);

      (db.update as jest.Mock).mockReturnValue({
        set: mockUpdateSet.mockReturnValue({
          where: mockUpdateWhere.mockReturnValue({
            returning: mockUpdateReturning,
          }),
        }),
      });

      // Act
      const response = await PATCH(mockRequest, mockParams);
      const responseData = await response.json();

      // Assert
      expect(response.status).toBe(200);
      expect(responseData).toHaveProperty("id", mockCaptureId);
      expect(responseData).toHaveProperty("projectId", mockProjectId);
      expect(responseData).toHaveProperty("title", "Updated title");
    });

    it("should allow update when projectId is null (unassigning from project)", async () => {
      // Arrange
      const mockRequest = new Request("http://localhost:3000/api/captures/capture-456", {
        method: "PATCH",
        body: JSON.stringify({
          projectId: null,
          title: "Updated title",
        }),
      });

      const mockParams = { params: { id: mockCaptureId } };

      // Mock update (no project validation when projectId is null)
      const mockUpdateSet = jest.fn().mockReturnThis();
      const mockUpdateWhere = jest.fn().mockReturnThis();
      const mockUpdateReturning = jest.fn().mockResolvedValue([
        {
          id: mockCaptureId,
          userId: mockUserId,
          projectId: null,
          type: "note",
          title: "Updated title",
          url: null,
          sourceDomain: null,
          contentText: "Test content",
          createdAt: new Date("2026-01-22T00:00:00Z"),
          updatedAt: new Date("2026-01-22T01:00:00Z"),
        },
      ]);

      (db.update as jest.Mock).mockReturnValue({
        set: mockUpdateSet.mockReturnValue({
          where: mockUpdateWhere.mockReturnValue({
            returning: mockUpdateReturning,
          }),
        }),
      });

      // Act
      const response = await PATCH(mockRequest, mockParams);
      const responseData = await response.json();

      // Assert
      expect(response.status).toBe(200);
      expect(responseData).toHaveProperty("id", mockCaptureId);
      expect(responseData).toHaveProperty("projectId", null);
      expect(db.select).not.toHaveBeenCalled(); // Project validation should be skipped
    });
  });
});
