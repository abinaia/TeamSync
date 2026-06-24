# TeamSync Mobile App

## Overview

React Native (Expo) mobile companion app for TeamSync. Focused on viewing and updating tasks assigned to the user, with offline-first caching and push notifications.

## Architecture Decisions

### 1. Expo vs Bare React Native

**Why Expo**:
- Easier setup and testing (Expo Go app)
- Built-in notifications, secure store, SQLite
- No need to manage native code
- Perfect for this assessment scope

**Trade-offs**:
- Slightly larger app bundle
- Limited to Expo's managed services
- For production, could switch to bare RN

### 2. Token Storage: SecureStore (not AsyncStorage)

```
AsyncStorage (localStorage equivalent):
- Pros: Simpler, faster
- Cons: Unencrypted, vulnerable to device compromise

SecureStore (Keychain/Keystore):
- Pros: OS-level encryption, secure
- Cons: Slightly slower, not testable on web

Mobile apps handle sensitive data: use SecureStore.
```

### 3. Offline-First Cache with SQLite

```
User goes offline:
1. App still shows cached tasks
2. "Offline" badge indicates stale data
3. Pull-to-refresh attempts sync
4. When online, cache is refreshed

Limitations:
- Read-only cache (no offline edits)
- One-way sync (cache → display only)

Could implement optimistic updates for write operations, but
out of scope for this assessment.
```

### 4. Push Notifications Setup

```
Registration Flow (implemented):
1. App requests notification permission
2. OS returns device push token
3. App sends token to backend
4. Backend stores token in database
5. Backend can send notifications via Expo Push API

Sending (backend responsibility):
POST https://exp.host/--/api/v2/push/send
{
  "to": "ExponentPushToken[...]",
  "title": "Task assigned",
  "body": "Review the design mockups"
}
```

## Directory Structure

```
.
├── app/                     # Expo Router pages
│   ├── (auth)/             # Auth stack (login, register)
│   ├── (app)/              # Protected app stack
│   │   ├── tasks/          # Task list (main screen)
│   │   └── tasks/[id].tsx  # Task detail
│   └── _layout.tsx         # Root layout
├── lib/
│   ├── api-client.ts       # Axios with auth
│   ├── token-storage.ts    # SecureStore wrapper
│   ├── offline-cache.ts    # SQLite cache
│   ├── notifications.ts    # Push notifications
│   └── auth-store.ts       # Zustand auth state
├── components/             # Reusable components
│   └── TaskCard.tsx        # Task list item
└── app.json                # Expo config
```

## Key Features

### 1. Task List with Pull-to-Refresh

```javascript
<FlatList
  data={tasks}
  refreshing={isRefreshing}
  onRefresh={handleRefresh}
  renderItem={({ item }) => <TaskCard task={item} />}
/>
```

### 2. Offline Indicator

```javascript
{!isOnline && (
  <View className="bg-warning p-2">
    <Text>Showing cached data • Offline</Text>
  </View>
)}
```

### 3. Optimistic UI for Comments

```javascript
// User taps "Add comment"
// 1. Show new comment immediately (optimistic)
// 2. Send to API in background
// 3. If error, remove comment and show error toast
```

### 4. Secure Token Rotation

```javascript
// Automatic refresh when token expires
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      const newToken = await refreshToken();
      // Retry request with new token
    }
  }
);
```

## Setup

```bash
npm install
npm start

# Then:
# Scan QR code with Expo Go (iOS/Android)
# Or press 'i' for iOS simulator / 'a' for Android emulator
```

## Testing

```bash
npm test
```

## Deployment

### Development

Use Expo Go app for instant testing on physical device.

### Production

```bash
# Build for iOS
eas build --platform ios

# Build for Android
eas build --platform android

# Submit to App Store / Play Store
eas submit --platform ios
eas submit --platform android
```

## Screens

### 1. Login / Register

- Email, password, name fields
- Same validation as web app
- Secure token storage

### 2. Task List (Main)

- List of tasks assigned to current user
- Filter by status (TODO, IN_PROGRESS, DONE)
- Pull-to-refresh for sync
- Offline indicator
- Tap to view details

### 3. Task Detail

- Full task information
- Edit status, priority
- Comments thread
- Add comment (optimistic update)
- Delete comment (own comments or admin)

## Performance Considerations

- **Lazy load comments**: Don't fetch until user opens task detail
- **Paginate task list**: Load 20 at a time, infinite scroll
- **Cache-first**: Show cached tasks, refresh in background
- **Debounce search**: If search is added, debounce API calls

## Security

- **Tokens in SecureStore**: OS-level encryption
- **HTTPS only**: API calls to secure endpoint
- **Certificate pinning**: Could add to prevent MITM attacks
- **No hardcoded secrets**: API URL in .env

## Future Enhancements

- [ ] Offline task edits with sync queue
- [ ] Real-time updates via WebSocket
- [ ] Task filters and sorting
- [ ] Project switcher
- [ ] Dark mode
- [ ] Biometric unlock
- [ ] Widget with due tasks
- [ ] Deep linking from notifications
