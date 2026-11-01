import React from 'react';
import Renderer, { act } from 'react-test-renderer';
import { Alert, Text, TextInput } from 'react-native';
import { GuestScreen } from '../src/screens/GuestScreen';
const mockPush = jest.fn();
jest.mock('../src/navigation/Navigator', () => ({
  useNav: () => ({ push: mockPush }),
}));
jest.mock('../src/config', () => ({ DEMO_MODE: true }));
jest.mock('../src/data/mock', () => ({
  users: { a: { name: 'Alice' } },
  seedPosts: [
    { id: 'public', authorId: 'a', text: 'Public garden', audience: 'public' },
    {
      id: 'private',
      authorId: 'a',
      text: 'Private secret',
      audience: 'friends',
    },
  ],
}));
jest.mock(
  'react-native-safe-area-context',
  () => require('react-native-safe-area-context/jest/mock').default,
);
test('guests see public posts, search without auth, and must sign in to interact', async () => {
  const alert = jest.spyOn(Alert, 'alert');
  let app!: Renderer.ReactTestRenderer;
  await act(async () => {
    app = Renderer.create(<GuestScreen />);
  });
  expect(
    app.root
      .findAllByType(Text)
      .map(n => n.props.children)
      .join(' '),
  ).toContain('Public garden');
  expect(
    app.root
      .findAllByType(Text)
      .map(n => n.props.children)
      .join(' '),
  ).not.toContain('Private secret');
  await act(async () => {
    app.root.findByType(TextInput).props.onChangeText('no match');
  });
  expect(
    app.root
      .findAllByType(Text)
      .map(n => n.props.children)
      .join(' '),
  ).not.toContain('Public garden');
  expect(mockPush).not.toHaveBeenCalled();
  await act(async () => {
    app.root.findByType(TextInput).props.onChangeText('');
  });
  const like = app.root.findAll(
    n =>
      n.props.accessibilityLabel === 'Like — sign in required' &&
      n.props.onPress,
  )[0];
  act(() => like.props.onPress());
  expect(alert).toHaveBeenCalledWith(
    'Join String',
    expect.any(String),
    expect.any(Array),
  );
  const buttons = alert.mock.calls[0][2]!;
  act(() => buttons.find(b => b.text === 'Sign in')!.onPress!());
  expect(mockPush).toHaveBeenCalledWith({ name: 'SignIn' });
  act(() => app.unmount());
  alert.mockRestore();
});
