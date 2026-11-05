import { getDoc, runTransaction } from '@react-native-firebase/firestore';
import { createFirebaseBackend } from '../src/services/backend/firebase';

test('new Firebase profile uses only fields permitted by profile creation rules', async () => {
  const writes: Array<{ path: string; data: Record<string, unknown> }> = [];
  const absent = { exists: () => false, data: () => undefined };
  (getDoc as jest.Mock).mockResolvedValue(absent);
  (runTransaction as jest.Mock).mockImplementation(async (_db, update) =>
    update({
      get: jest.fn().mockResolvedValue(absent),
      set: jest.fn((ref, data) => writes.push({ path: ref.path, data })),
      update: jest.fn(),
    }),
  );

  await createFirebaseBackend('new-user').ensureProfile({
    name: 'Jane Doe',
    email: 'jane@example.com',
    photoUrl: 'https://example.com/avatar.jpg',
  });

  const profile = writes.find(write => write.path === 'users/new-user')?.data;
  expect(profile).toBeDefined();
  expect(profile).toMatchObject({ name: 'Jane Doe', followersCount: 0, followingCount: 0, postsCount: 0 });
  expect(profile).not.toHaveProperty('email');
  expect(profile).not.toHaveProperty('displayName');
  expect(profile).not.toHaveProperty('photoURL');
  expect(profile).not.toHaveProperty('disabled');
});
