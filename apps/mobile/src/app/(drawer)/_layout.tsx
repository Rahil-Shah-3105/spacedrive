const logger = console;
import { Stack } from 'expo-router';

export default function DrawerLayout() {
logger.debug('>>> Entering DrawerLayout()');
logger.debug('<<< Exiting DrawerLayout()');
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
    </Stack>
  );
}
