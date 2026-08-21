const logger = console;
import { Redirect } from 'expo-router';

export default function Index() {
logger.debug('>>> Entering Index()');
  // TODO: Check if user is onboarded, if not redirect to onboarding
  // For now, go straight to the main app
logger.debug('<<< Exiting Index()');
  return <Redirect href="/(drawer)/(tabs)/overview" />;
}
