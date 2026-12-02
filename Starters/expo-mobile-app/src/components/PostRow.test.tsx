import { fireEvent, render, screen } from '@testing-library/react-native';

import { PostRow } from './PostRow';

const post = { id: 7, userId: 1, title: 'Seven', body: 'Body text' };

test('shows the title and calls onPress with the id', async () => {
  const onPress = jest.fn();
  await render(<PostRow post={post} onPress={onPress} />);

  await fireEvent.press(screen.getByText('Seven'));

  expect(onPress).toHaveBeenCalledWith(7);
});

test('an optimistic (unsaved) post is disabled', async () => {
  const onPress = jest.fn();
  await render(<PostRow post={{ ...post, id: -1 }} onPress={onPress} />);

  await fireEvent.press(screen.getByText('Seven'));

  expect(onPress).not.toHaveBeenCalled();
  screen.getByText('Saving…'); // throws if missing
});
