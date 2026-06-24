# Database Design & Indexing Strategy

## Entity Relationship Diagram

Link for the diagram

https://lucid.app/lucidchart/61ac7651-5724-420c-9f75-2d71ae983e68/edit?viewport_loc=-1096%2C-2464%2C4238%2C1947%2C0_0&invitationId=inv_26d00bf4-4c76-43f9-8598-38d232b51cf2

![alt text](ERTeamSync.png)    

## Data Model

### User
- **Purpose**: Authentication and authorization
- **Key Fields**:
  - `id` (UUID): Primary key
  - `email` (unique): For login
  - `passwordHash`: bcrypt hash, never stored plaintext
  - `role`: ADMIN | MANAGER | MEMBER (global role)
  - `createdAt`, `updatedAt`: Timestamps

### Project
- **Purpose**: Container for tasks and team members
- **Key Fields**:
  - `id` (UUID): Primary key
  - `name`, `description`: Project metadata
  - `ownerId`: Foreign key to User (owner)
  - `createdAt`, `updatedAt`: Timestamps

### ProjectMember
- **Purpose**: Join table linking users to projects with per-project roles
- **Key Fields**:
  - `projectId`, `userId`: Composite primary key
  - `role`: MANAGER | MEMBER (per-project role, separate from global role)
  - `createdAt`: Timestamp

### Task
- **Purpose**: Individual work item
- **Key Fields**:
  - `id` (UUID): Primary key
  - `projectId`: Foreign key to Project
  - `title`, `description`: Task metadata
  - `status`: TODO | IN_PROGRESS | DONE
  - `priority`: LOW | MEDIUM | HIGH
  - `assigneeId`: Foreign key to User (nullable, unassigned tasks)
  - `dueDate`: When the task is due
  - `createdAt`, `updatedAt`: Timestamps

### Comment
- **Purpose**: Threaded discussion on tasks
- **Key Fields**:
  - `id` (UUID): Primary key
  - `taskId`: Foreign key to Task
  - `authorId`: Foreign key to User
  - `body`: Comment text
  - `createdAt`: Timestamp

## Indexing Strategy

### Problem Statement
Task table can grow to 1M+ rows. Typical query pattern:
```sql
SELECT * FROM Task 
WHERE projectId = ? 
  AND status = ? 
  AND assigneeId = ? 
ORDER BY dueDate ASC
LIMIT 10 OFFSET 0
```

### Solution: Composite Index

**Index Definition**:
```prisma
@@index([projectId, status, assigneeId, dueDate])
```

**Why This Order?**
1. `projectId` first: Acts as partition — most specific filter
2. `status` second: Filters within project
3. `assigneeId` third: Further restricts result set
4. `dueDate` last: Sorting key — B-tree naturally sorts trailing column

**Performance Impact**:
- Without index: ~5-10s scan of all 1M tasks
- With index: <100ms (index covers first 3 columns, sorts by 4th)
- Index size: ~8-12 MB for 1M tasks (acceptable)

### Additional Indexes

| Column(s) | Reason |
|-----------|--------|
| `User(email)` | Login queries are frequent and must be fast |
| `Project(ownerId)` | List projects by owner |
| `ProjectMember(projectId)` | List members of a project |
| `ProjectMember(userId)` | List projects a user belongs to |
| `Task(projectId)` | Secondary filter for queries |
| `Task(assigneeId)` | Find tasks assigned to a user |
| `Comment(taskId)` | Load comments for a task |
| `Comment(authorId)` | Find comments by user |

### Scaling Assumptions

At 1M tasks:
- Average 100 tasks per project (10k projects)
- Average 10 tasks per user (100k users)
- Composite index covers 99% of queries
- Table partitioning by `projectId` considered if >100M rows

### Alternative: Full-Text Search

If keyword search on task title/description becomes critical:
```sql
CREATE INDEX "Task_search_idx" ON "Task" USING GIN (to_tsvector('english', title || ' ' || description));
```

But not implemented initially — would increase write overhead.

## Query Performance Examples

### Query 1: Get tasks for a user in a project
```sql
SELECT * FROM Task 
WHERE projectId = 'proj-1' 
  AND assigneeId = 'user-5'
ORDER BY dueDate ASC;
```
**Index Used**: `(projectId, status, assigneeId, dueDate)`
**Expected Time**: <50ms

### Query 2: Get high-priority in-progress tasks
```sql
SELECT * FROM Task 
WHERE projectId = 'proj-1' 
  AND status = 'IN_PROGRESS' 
  AND priority = 'HIGH'
ORDER BY dueDate ASC;
```
**Index Used**: `(projectId, status, assigneeId, dueDate)` (covers first 2 cols)
**Expected Time**: <100ms

### Query 3: List all tasks for a project (paginated)
```sql
SELECT * FROM Task 
WHERE projectId = 'proj-1'
ORDER BY createdAt DESC
LIMIT 10 OFFSET 0;
```
**Index Used**: `Task(projectId)` + sort key
**Expected Time**: <50ms

## Cascade Delete Behavior

Foreign keys configured with `ON DELETE CASCADE`:
- **User → Project**: Deleting user cascades to owned projects (and all tasks)
- **Project → Task**: Deleting project cascades to all tasks
- **Task → Comment**: Deleting task cascades to all comments

This keeps the database clean but is handled carefully in the service layer to prevent accidental data loss. In production, this would likely be replaced with soft deletes for audit purposes.

## Future Optimizations

1. **Archiving**: Soft delete tasks to maintain audit trail
2. **Materialized Views**: Pre-compute "tasks due this week" for performance
3. **Read Replicas**: For analytical queries (report generation)
4. **Temporal Tables**: Track all changes to tasks over time
5. **Partitioning**: Partition tasks by `projectId` when >100M rows
