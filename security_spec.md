# Security Specification for FolioReady

## 1. Data Invariants
- A user can only read, write, or update documents under `/users/{userId}` where `request.auth.uid == userId`.
- User profiles cannot spoof other user IDs.
- Sub-collections `/users/{userId}/resumes/{resumeId}` and `/users/{userId}/interviews/{interviewId}` must belong to the authenticated user.
- Unauthenticated users cannot read or write to any user profile or subcollection.
- Default deny on all other paths.

## 2. The Dirty Dozen Payloads
1. Unauthenticated write to `/users/{userId}`: Blocked.
2. Authenticated user A writing to `/users/userB`: Blocked.
3. Authenticated user A reading `/users/userB`: Blocked.
4. User attempting to create resume with 10MB string in `fullName`: Blocked by length checks.
5. User attempting to create resume for a different `userId`: Blocked by relational check.
6. User attempting to read another user's saved resume `/users/userB/resumes/res1`: Blocked.
7. User attempting to delete another user's interview history: Blocked.
8. Injection attack using invalid characters in document ID: Blocked by `isValidId`.
9. Modifying immutable field `createdAt` on resume update: Blocked.
10. Anonymous user trying to access private resume store: Blocked (requires authenticated user).
11. Blanket query scraping all users: Blocked (list only allowed on owned collection).
12. Arbitrary collection root write `/secrets/doc`: Blocked by default deny rule.
