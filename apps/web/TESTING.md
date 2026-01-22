# Testing Documentation

This document describes the test setup and test cases for the Ledger web application.

## Test Setup

The project uses Jest and React Testing Library for unit and component testing.

### Dependencies

- `jest` - Testing framework
- `@testing-library/react` - React component testing utilities
- `@testing-library/jest-dom` - Custom Jest matchers for DOM
- `@testing-library/user-event` - User interaction simulation
- `jest-environment-jsdom` - DOM environment for Jest

### Configuration

- **jest.config.js** - Main Jest configuration
- **jest.setup.js** - Test setup file (imports jest-dom matchers)

### Running Tests

```bash
# Run all tests
pnpm test

# Run tests in watch mode
pnpm test:watch

# Run tests with coverage
pnpm test:coverage

# Run specific test file
pnpm test -- path/to/test-file.test.tsx

# Run tests matching a pattern
pnpm test -- --testPathPatterns="layout"
```

## Test Cases

### 1. API Routes

#### PATCH /api/captures/[id]/route.ts

**File:** `src/app/api/captures/__tests__/[id].route.test.ts`

Tests for projectId validation:
- ✅ Validates projectId and returns 404 if project not found
- ✅ Allows update when projectId is valid and project exists
- ✅ Allows update when projectId is null (unassigning from project)

#### POST /api/captures/route.ts

**File:** `src/app/api/captures/__tests__/route.test.ts`

Tests for projectId validation:
- ✅ Validates projectId and returns 404 if project not found
- ✅ Creates capture when projectId is valid and project exists
- ✅ Creates capture when projectId is null
- ✅ Creates capture when projectId is undefined

### 2. React Components

#### CaptureList Component

**File:** `src/components/captures/__tests__/capture-list.test.tsx`

Tests for emptyState rendering:
- ✅ Renders custom emptyState node when provided and list is empty
- ✅ Does not render emptyState when items are present
- ✅ Renders default inbox empty state when no custom emptyState provided and no projectId
- ✅ Renders default project empty state when no custom emptyState provided and projectId is set
- ✅ Does not render emptyState during loading
- ✅ Does not render emptyState when there is an error
- ✅ Renders correct count with custom emptyState

#### AuthLayout Component

**File:** `src/app/(auth)/__tests__/layout.test.tsx`

Tests for children rendering:
- ✅ Renders children correctly
- ✅ Renders multiple children correctly
- ✅ Renders the layout structure with correct branding
- ✅ Renders children within main element
- ✅ Applies correct CSS classes to maintain layout structure
- ✅ Handles null children gracefully
- ✅ Handles text children correctly

#### AppLayout Component

**File:** `src/app/(app)/__tests__/layout.test.tsx`

Tests for metadata and children rendering:
- ✅ Has correct metadata (title and description)
- ✅ Renders children correctly
- ✅ Renders multiple children correctly
- ✅ Renders children within main element
- ✅ Handles null children gracefully
- ✅ Handles text children correctly
- ✅ Renders the layout with correct branding
- ✅ Renders SiteNav component in header
- ✅ Renders Toaster component
- ✅ Applies correct HTML attributes and CSS classes
- ✅ Has header and main elements in correct structure

## Test Environment

### API Route Tests

API route tests use the `node` test environment (specified via `@jest-environment node` comment) to ensure proper Next.js Request/Response object support.

### Component Tests

Component tests use the `jsdom` test environment (default) to simulate a browser DOM environment.

## Mocking Strategy

### API Routes

- Mock `@ledger/db` for database operations
- Mock `@ledger/db/schema` for schema definitions
- Mock `@/lib/auth` for authentication context

### Components

- Mock API client (`@/lib/api-client`)
- Mock toast notifications (`@/hooks/use-toast`)
- Mock child components to isolate testing

## Known Issues

1. **DOM Nesting Warning**: Layout tests show a warning about `<html>` appearing as a child of `<div>`. This is expected behavior when testing layout components that render full HTML structure.

2. **Memory Usage**: Tests use increased memory allocation (`--max-old-space-size=4096`) to prevent out-of-memory errors during test execution.

## Best Practices

1. Use `mockResolvedValueOnce` instead of `mockResolvedValue` to prevent infinite loops in component tests
2. Clear all mocks in `beforeEach` hooks
3. Use `waitFor` when testing asynchronous component behavior
4. Use data-testid attributes for reliable element selection
5. Test both happy paths and error cases
