# Testing Checklist — Secret Santa, Sorted

This document lists manual test cases for the MVP. Run these against a deployed backend (Cognito + API Gateway + Lambda + DynamoDB) and the frontend (local or Amplify).

## Prerequisites
- Backend deployed via `sam deploy -t infra/template.yaml`
- Frontend `.env.local` configured with Cognito/API outputs
- Two browser profiles/users (Organiser and Member) for permission tests

## 1. Authentication (Cognito)
- [ ] **Register** with name, email, password (valid). Confirm email code is received/accepted.
- [ ] **Confirm** with wrong code shows a friendly error.
- [ ] **Resend code** works.
- [ ] **Login** with correct credentials succeeds and redirects to dashboard.
- [ ] **Login** with wrong password shows error.
- [ ] **Unconfirmed user** login prompts confirmation flow.
- [ ] **Logout** clears session and protects private routes.
- [ ] **Protected route** (`/dashboard`) redirects to login when signed out.

## 2. Group creation
- [ ] Create group with valid name, INR budget, exchange date.
- [ ] Group appears on dashboard with correct budget/date/status.
- [ ] Invite code is generated and displayed on group page.
- [ ] Validation: missing name/budget/date shows errors.

## 3. Participant management
- [ ] Organiser can add participant by email.
- [ ] Duplicate email cannot be added twice.
- [ ] Added participant shows as `INVITED`.
- [ ] Second user can join using invite code; status becomes `JOINED`.
- [ ] Non-organiser cannot add/remove participants (API returns 403).
- [ ] Organiser can remove a participant **before draw**.
- [ ] Organiser cannot remove self.

## 4. Wishlist (privacy)
- [ ] Logged-in member can save/update their own wishlist.
- [ ] Member can see their own saved wishlist after refresh.
- [ ] Another member cannot view someone else's wishlist via API (no endpoint exposes it).
- [ ] Organiser cannot view members' wishlists from dashboard/group API response.
- [ ] Assigned giver can view recipient wishlist only via "My assignment" after draw.

## 5. Restricted pairs
- [ ] Organiser can add a restricted pair (two different participants).
- [ ] Duplicate restriction is rejected.
- [ ] Restriction preventing any valid match is rejected with meaningful message.
- [ ] Organiser can remove restriction before draw.
- [ ] Restrictions are locked after draw (UI + API).

## 6. Secret Santa draw (Lambda)
- [ ] Draw blocked with < 3 active participants.
- [ ] Successful draw with valid participants.
- [ ] No self-assignment (algorithm + validation).
- [ ] Every active participant gets exactly one recipient (validated).
- [ ] No duplicate recipients (validated).
- [ ] Restricted pairs are respected.
- [ ] Impossible configuration returns meaningful error (no invalid draw saved).
- [ ] Re-run full draw works (replaces assignments safely).
- [ ] Full assignment list is never returned by API.

## 7. Private assignment reveal
- [ ] After draw, member sees "Reveal my match" card.
- [ ] Reveal shows only their recipient name + budget + exchange date.
- [ ] Reveal shows recipient wishlist (if present).
- [ ] Member cannot see other people's assignments.
- [ ] Organiser cannot see others' assignments via normal UI/API.
- [ ] Unauthenticated request to assignment endpoint is rejected (401).

## 8. Late dropout handling
- [ ] Before draw: organiser can remove/withdraw participant.
- [ ] After draw: organiser marks participant as withdrawn (confirmation shown).
- [ ] Backend recalculates safely:
  - [ ] minimal affected repair when possible (A->withdrawn->B becomes A->B),
  - [ ] otherwise full safe recompute for remaining active participants.
- [ ] No assignments are revealed during dropout handling.
- [ ] No self-assignment/duplicate after reassignment.
- [ ] Restrictions remain respected after reassignment.
- [ ] If reassignment impossible, API returns clear error and does not save invalid state.
- [ ] Withdrawn participant can no longer access their assignment.
- [ ] Remaining participants can still reveal their (possibly updated) assignment.

## 9. Security / authorization
- [ ] Protected endpoints reject missing/invalid JWT (401).
- [ ] Non-member cannot access group details (403).
- [ ] Non-organiser cannot run draw/add/remove/withdraw/restrict (403).
- [ ] API uses Cognito `sub` from JWT (not client-supplied user ID).
- [ ] No AWS secrets in frontend bundle/source.
- [ ] CORS allows only configured origin (production).

## 10. UI / responsiveness
- [ ] Home page renders correctly on desktop, tablet, mobile.
- [ ] Navigation/menu works on mobile.
- [ ] Forms are usable on mobile.
- [ ] Group dashboard and modals are readable on small screens.
- [ ] Buttons/links have visible hover/focus states.

## 11. Basic concurrency/safety checks
- [ ] Double-clicking draw does not create duplicate/conflicting visible state (backend validation/transactions protect).
- [ ] Simultaneous draw requests: last valid transactional write wins; assignments remain valid.
- [ ] Withdraw after draw twice returns safe response (already withdrawn / no corruption).

## Suggested demo script
1. Login as organiser, create group "Family Christmas 2026" (₹1500).
2. Add 3-4 participants; have one join from another account.
3. Add a restricted pair.
4. Save wishlists.
5. Run draw.
6. Show organiser cannot see matches; member reveals only own match.
7. Mark one member withdrawn; show remaining member can still reveal a valid match.
