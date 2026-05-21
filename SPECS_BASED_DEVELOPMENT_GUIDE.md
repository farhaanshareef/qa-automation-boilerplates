# Specs-Based Development Guide

## Table of Contents
1. [Overview](#overview)
2. [Development Process](#development-process)
3. [Required Inputs](#required-inputs)
4. [Implementation Workflow](#implementation-workflow)
5. [Bug Fixing Strategy](#bug-fixing-strategy)
6. [Testing Guidelines](#testing-guidelines)
7. [Common Issues and Solutions](#common-issues-and-solutions)
8. [Best Practices](#best-practices)

---

## Overview

Specs-based development is a systematic approach to building features by starting with detailed specifications and following a structured implementation process. This methodology ensures:

- **Clear requirements** before coding begins
- **Predictable outcomes** through systematic implementation
- **Reduced rework** by catching issues early
- **Better collaboration** through shared understanding
- **Higher quality** through comprehensive testing

---

## Development Process

### Phase 1: Specification
Define what needs to be built before writing any code.

### Phase 2: Planning
Break down specifications into actionable tasks.

### Phase 3: Implementation
Execute the plan systematically, one task at a time.

### Phase 4: Testing
Validate the implementation against specifications.

### Phase 5: Bug Fixing
Address issues discovered during testing.

---

## Required Inputs

### 1. Specification Document
A detailed specification that includes:

**Functional Requirements:**
- Feature description and purpose
- User stories or use cases
- Business logic and rules
- Data models and relationships
- API endpoints and contracts

**Example Structure:**
```markdown
## Feature: Product Categories & Search

### Purpose
Allow users to browse products by category and search for specific items.

### Requirements
1. Users can filter products by category
2. Users can search products by name
3. Search includes autocomplete suggestions
4. Results are paginated (10 items per page)
5. VIP users see discounted prices

### Data Model
- Category: id, name, description
- Product: id, name, price, stock, categoryId

### API Endpoints
- GET /v1/categories - List all categories
- GET /v1/products?category=&search=&page= - List products
- GET /v1/products/suggestions?q= - Search suggestions
```

**Technical Requirements:**
- Database schema changes
- External service integrations
- Performance constraints
- Security considerations
- Caching strategy

**Non-Functional Requirements:**
- Performance benchmarks
- Scalability targets
- Browser/device support
- Accessibility standards

### 2. Implementation Plan

Convert specifications into a structured task list:

**Example:**
```markdown
## Implementation Plan

### Backend Tasks
1. [ ] Database: Create categories migration
2. [ ] Entity: Create Category entity
3. [ ] Entity: Update Product entity with category relation
4. [ ] DTOs: Create category DTOs
5. [ ] Service: Implement CategoryService
6. [ ] Controller: Create CategoryController
7. [ ] Service: Add search/filter to ProductService
8. [ ] Cache: Update Redis caching strategy
9. [ ] Seeder: Create category seeder
10. [ ] Tests: Write unit tests

### Frontend Tasks
1. [ ] Services: Create category API service
2. [ ] Services: Update product API service
3. [ ] Components: Create SearchAutocomplete
4. [ ] Components: Create CategoryFilter
5. [ ] Components: Add pagination
6. [ ] Integration: Wire up ProductListing

### Testing
1. [ ] Backend: Unit tests
2. [ ] Backend: Integration tests
3. [ ] Frontend: Component tests
4. [ ] E2E: Full user flow testing
```

### 3. Environment Configuration

Ensure all required services and configurations are in place:

**Backend:**
- Database connection (MySQL, PostgreSQL, etc.)
- Redis connection (for caching)
- External APIs (Stripe, etc.)
- Environment variables (.env file)
- Node.js version (use nvm if needed)

**Frontend:**
- API endpoint configuration
- Authentication setup
- Required dependencies installed

---

## Implementation Workflow

### Step 1: Setup and Validation

**Before starting implementation:**

```bash
# 1. Check Node.js version
node --version  # Should match project requirements

# 2. Install dependencies
cd backend && npm install
cd ../frontend && npm install

# 3. Verify environment variables
cat backend/.env  # Check all required vars are set

# 4. Start required services
# MySQL, Redis, etc.

# 5. Run migrations
cd backend
npm run migration

# 6. Run seeders
npm run seed

# 7. Start development servers
npm run start:dev  # Backend (one terminal)
npm run dev        # Frontend (another terminal)
```

### Step 2: Systematic Implementation

**Follow the implementation plan in order:**

1. **Start with database changes**
   - Migrations first
   - Entities second
   - Test database connections

2. **Build backend logic**
   - DTOs (Data Transfer Objects)
   - Services (business logic)
   - Controllers (API endpoints)
   - Guards and decorators (security)

3. **Implement caching**
   - Cache keys and TTL
   - Invalidation strategy
   - Test cache hits/misses

4. **Create frontend services**
   - API client functions
   - Type definitions
   - Error handling

5. **Build UI components**
   - Reusable components first
   - Page-level components second
   - Wire up with services

6. **Integration**
   - Connect frontend to backend
   - Test complete user flows

### Step 3: Track Progress

**Use TODO tracking:**
- Mark tasks as `in_progress` when starting
- Mark as `completed` when finished
- Don't move to next task until current is complete

---

## Bug Fixing Strategy

### 1. Reproduce the Issue

**Collect information:**
- Exact error message
- Stack trace
- Request payload
- Response data
- Browser console logs
- Backend server logs

**Example:**
```
Error: QueryFailedError: Unknown column 'Product.categoryId' in 'field list'

Request: GET /v1/products?category=electronics
Backend Log: [Nest] ERROR [TypeORM] Unknown column...
```

### 2. Identify Root Cause

**Common issue categories:**

**a) Database/ORM Issues**
- Column name mismatches (camelCase vs snake_case)
- Missing relations or joins
- SQL dialect differences (PostgreSQL ILIKE vs MySQL LIKE)
- Lazy vs eager loading

**b) Import/Dependency Issues**
- Wrong import paths
- Missing dependencies
- Version conflicts

**c) Logic Errors**
- Incorrect business logic
- Edge cases not handled
- Data type mismatches

**d) Configuration Issues**
- Environment variables not set
- Services not running
- Port conflicts

### 3. Fix Systematically

**Follow this approach:**

1. **Isolate the problem**
   - Check one file/component at a time
   - Use console.log or debugger
   - Review recent changes

2. **Understand the context**
   - Read related code
   - Check entity definitions
   - Review migration files
   - Understand data flow

3. **Apply the fix**
   - Make minimal changes
   - Update only what's necessary
   - Maintain code style

4. **Verify the fix**
   - Restart servers if needed
   - Clear caches
   - Test the specific scenario
   - Test related scenarios

### 4. Common Fixes

**Database Column Mapping:**
```typescript
// Problem: DB uses snake_case, ORM uses camelCase
@Column({ type: 'varchar', length: 36, nullable: true })
categoryId: string;

// Solution: Explicitly map column name
@Column({ type: 'varchar', length: 36, nullable: true, name: 'category_id' })
categoryId: string;
```

**Date Column Mapping:**
```typescript
// Problem: Date columns not mapped
@CreateDateColumn({ type: 'datetime', precision: 6 })
createdAt: Date;

// Solution: Add column name mapping
@CreateDateColumn({ type: 'datetime', precision: 6, name: 'created_at' })
createdAt: Date;
```

**SQL Dialect Issues:**
```typescript
// Problem: PostgreSQL ILIKE not supported in MySQL
where.name = ILike(`%${search}%`);

// Solution: Use LIKE with LOWER for case-insensitive search
where.name = Like(`%${search}%`);
// Or in query builder:
.andWhere('LOWER(product.name) LIKE LOWER(:query)', { query: `%${search}%` })
```

**Lazy Loading Issues:**
```typescript
// Problem: Relation set to lazy but trying to eager load
@ManyToOne(() => Category, { lazy: true })
category: Promise<Category>;

// Solution: Remove lazy loading for eager access
@ManyToOne(() => Category)
category: Category;
```

**Floating Point Precision:**
```typescript
// Problem: Floating point math creates invalid integers
amount: finalAmount * 100  // Results in 31995.999999999996

// Solution: Round to integer
amount: Math.round(finalAmount * 100)  // Results in 3199600
```

**Port Conflicts:**
```bash
# Problem: EADDRINUSE error
# Solution: Kill process and restart
lsof -ti:3040 | xargs kill -9
npm run start:dev
```

---

## Testing Guidelines

### 1. Development Testing (Dev Testing)

**Purpose:** Validate functionality during development before formal QA.

**Process:**

**a) Unit Testing (Optional during dev)**
```bash
cd backend
npm run test           # Run all tests
npm run test:watch    # Watch mode
npm run test:cov      # With coverage
```

**b) Backend API Testing**

Use tools like Postman, curl, or browser dev tools:

```bash
# Test product listing
curl http://localhost:3040/v1/products

# Test search
curl http://localhost:3040/v1/products?search=laptop

# Test category filter
curl http://localhost:3040/v1/products?category=electronics

# Test autocomplete
curl http://localhost:3040/v1/products/suggestions?q=lap
```

**c) End-to-End Testing**

Test complete user flows in the browser:

1. **Start both servers**
   ```bash
   # Terminal 1
   cd backend && npm run start:dev
   
   # Terminal 2
   cd frontend && npm run dev
   ```

2. **Open browser** to `http://localhost:3000`

3. **Test user flows:**
   - Login flow
   - Browse products
   - Search functionality
   - Filter by category
   - Add to cart
   - Checkout process
   - Order confirmation

4. **Check browser console** for errors

5. **Check network tab** for failed requests

6. **Check backend logs** for server errors

### 2. Testing Checklist

**For each feature, verify:**

- [ ] **Happy path works** (normal user flow)
- [ ] **Error handling** (invalid inputs, network errors)
- [ ] **Edge cases** (empty results, max limits)
- [ ] **Authentication** (logged in/out states)
- [ ] **Authorization** (role-based access)
- [ ] **Data persistence** (refresh page, data still there)
- [ ] **Performance** (response time, loading states)
- [ ] **UI/UX** (responsive, accessible, intuitive)

### 3. Testing Different Scenarios

**Search & Filter Testing:**
```
Test Cases:
1. Search with valid query → Shows results
2. Search with no matches → Shows "No results"
3. Search with < 2 characters → No suggestions
4. Filter by valid category → Shows filtered results
5. Filter + Search combined → Shows correct subset
6. Pagination → Shows correct page
7. VIP user → Shows discounted prices
8. Non-VIP user → Shows regular prices
```

**Order Flow Testing:**
```
Test Cases:
1. Add items to cart → Cart updates
2. Update quantities → Totals recalculate
3. Remove items → Cart updates
4. Checkout with valid payment → Order created
5. Checkout with invalid card → Error shown
6. Insufficient stock → Prevents order
7. Empty cart → Cannot checkout
8. Session persistence → Cart survives reload
```

---

## Common Issues and Solutions

### Database Issues

**Issue:** Migrations fail
```bash
# Check database connection
mysql -u root -p
# Or
psql -U postgres

# Check migration files
ls backend/src/migrations/

# Run migrations manually if needed
npm run typeorm migration:run
```

**Issue:** Seeders fail with duplicate entries
```typescript
// Wrap seeders in try-catch to continue on duplicates
try {
  await userSeeder.run();
} catch (error) {
  console.log('User seeder skipped (data exists)');
}
```

### ORM Issues

**Issue:** Unknown column errors
- Check entity column decorators have `name:` property
- Verify migration created the column
- Check database schema matches entity

**Issue:** Relations not loading
- Check if relation is lazy (Promise<T>) or eager (T)
- Add eager loading: `relations: ['category']` in find options
- Or use query builder with `.leftJoinAndSelect()`

### Backend Server Issues

**Issue:** Server won't start (EADDRINUSE)
```bash
# Find and kill the process
lsof -ti:3040 | xargs kill -9

# Or use killall
killall node

# Restart server
npm run start:dev
```

**Issue:** Module not found errors
```bash
# Reinstall dependencies
rm -rf node_modules package-lock.json
npm install

# Check import paths are correct
# Use absolute imports or correct relative paths
```

### Frontend Issues

**Issue:** API calls fail (CORS, 404)
- Check backend is running
- Verify API endpoint URLs
- Check network tab for exact error
- Ensure auth token is included

**Issue:** State not updating
- Check React hooks dependencies
- Verify state setter is called
- Check for immutability issues
- Use React DevTools

### Cache Issues

**Issue:** Stale data shown
```typescript
// Invalidate cache after mutations
await this.cacheService.del(`products:*`);
await this.cacheService.del(`categories:*`);
```

---

## Best Practices

### 1. Code Organization

**Backend Structure:**
```
src/
├── common/           # Shared utilities, guards, decorators
├── auth/             # Authentication module
├── user/             # User module
├── product/          # Product module
│   ├── dto/          # Data Transfer Objects
│   ├── entities/     # TypeORM entities
│   ├── product.controller.ts
│   ├── product.service.ts
│   └── product.module.ts
└── migrations/       # Database migrations
```

**Frontend Structure:**
```
src/
├── components/       # React components
│   └── ui/          # Reusable UI components
├── services/        # API services
├── contexts/        # React contexts
├── hooks/           # Custom hooks
└── styles/          # CSS/styling
```

### 2. Naming Conventions

**Database:**
- Tables: `snake_case` (e.g., `product_categories`)
- Columns: `snake_case` (e.g., `created_at`)

**TypeScript/JavaScript:**
- Variables/Functions: `camelCase` (e.g., `getUserById`)
- Classes/Interfaces: `PascalCase` (e.g., `ProductService`)
- Constants: `UPPER_SNAKE_CASE` (e.g., `VIP_DISCOUNT_PERCENT`)

**Files:**
- Components: `PascalCase.tsx` (e.g., `ProductCard.tsx`)
- Services: `camelCase.ts` (e.g., `productService.ts`)
- Utilities: `kebab-case.ts` (e.g., `date-utils.ts`)

### 3. Error Handling

**Backend:**
```typescript
// Use specific HTTP exceptions
throw new NotFoundException('Product not found');
throw new ConflictException('Insufficient stock');
throw new UnauthorizedException('Invalid credentials');

// Return structured errors
throw new HttpException(
  {
    success: false,
    error: {
      code: 'ERR_PAYMENT_DECLINED',
      message: 'Payment failed',
      details: { /* ... */ }
    }
  },
  HttpStatus.PAYMENT_REQUIRED
);
```

**Frontend:**
```typescript
// Handle errors gracefully
try {
  const products = await productService.getProducts();
  setProducts(products);
} catch (error) {
  console.error('Failed to load products:', error);
  setError('Failed to load products. Please try again.');
}
```

### 4. Performance Optimization

**Backend:**
- Use database indexes for frequently queried columns
- Implement caching for expensive queries
- Use pagination for large datasets
- Eager load relations only when needed
- Use transactions for multi-step operations

**Frontend:**
- Debounce search inputs
- Lazy load images
- Memoize expensive computations
- Use virtual scrolling for long lists
- Cache API responses

### 5. Security

**Backend:**
- Use guards for authentication
- Implement role-based access control (RBAC)
- Validate all inputs with DTOs
- Sanitize user input
- Use parameterized queries (ORM handles this)
- Keep secrets in .env files

**Frontend:**
- Store JWT tokens securely
- Validate user input
- Sanitize displayed data
- Use HTTPS in production
- Implement CSRF protection

### 6. Version Control

**Commit Strategy:**
```bash
# Make frequent, small commits
git add src/product/product.service.ts
git commit -m "feat: add product search with pagination"

# Use conventional commit messages
# feat: new feature
# fix: bug fix
# refactor: code restructuring
# test: adding tests
# docs: documentation
```

**Branch Strategy:**
```bash
# Create feature branches
git checkout -b feature/product-categories
git checkout -b fix/search-autocomplete

# Keep main/master stable
# Merge only tested code
```

### 7. Documentation

**Code Comments:**
```typescript
/**
 * Searches for products with pagination and filtering
 * @param search - Search query for product name
 * @param categoryId - Filter by category
 * @param page - Page number (1-indexed)
 * @returns Paginated list of products
 */
async findAllPaginated(search?: string, categoryId?: string, page = 1) {
  // Implementation
}
```

**API Documentation:**
- Document all endpoints
- Include request/response examples
- Note authentication requirements
- List possible error codes

---

## Workflow Summary

### Quick Reference

**Starting a new feature:**
1. Read specification document
2. Review/create implementation plan
3. Setup environment (DB, Redis, etc.)
4. Run migrations and seeders
5. Start development servers
6. Implement tasks in order
7. Test each task after completion
8. Fix bugs immediately
9. Do end-to-end testing
10. Document changes

**When bugs occur:**
1. Reproduce the issue
2. Check logs (browser + backend)
3. Identify root cause
4. Apply minimal fix
5. Restart servers
6. Verify fix works
7. Test related functionality

**Before marking feature complete:**
1. All planned tasks implemented
2. All bugs fixed
3. End-to-end testing passed
4. Code reviewed
5. Documentation updated
6. Tests written (if required)

---

## Tools and Commands Reference

### Backend Commands
```bash
npm install              # Install dependencies
npm run start:dev        # Start dev server
npm run build           # Build for production
npm run migration       # Run migrations
npm run seed            # Run seeders
npm run test            # Run tests
npm run test:cov        # Test with coverage
```

### Frontend Commands
```bash
npm install              # Install dependencies
npm run dev             # Start dev server
npm run build           # Build for production
npm run preview         # Preview production build
```

### Database Commands
```bash
# MySQL
mysql -u root -p
SHOW DATABASES;
USE your_database;
SHOW TABLES;
DESCRIBE products;

# TypeORM
npm run typeorm migration:generate -- -n MigrationName
npm run typeorm migration:run
npm run typeorm migration:revert
```

### Debug Commands
```bash
# Check ports
lsof -ti:3040           # Check port 3040
lsof -ti:3000           # Check port 3000

# Kill processes
lsof -ti:3040 | xargs kill -9

# Check Node version
node --version
nvm use 22.14.0        # Switch Node version
```

---

## Conclusion

Specs-based development provides a structured approach to building features systematically. By following this guide:

- Start with clear specifications
- Plan before coding
- Implement systematically
- Test continuously
- Fix bugs methodically
- Document everything

This approach reduces errors, improves quality, and makes the development process predictable and manageable.

---

**Questions or improvements?** Please update this guide as you discover new patterns and solutions!
