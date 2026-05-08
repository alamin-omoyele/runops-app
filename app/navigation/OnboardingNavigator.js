import { createNativeStackNavigator } from '@react-navigation/native-stack'
import SplashScreen from '../screens/Onboarding/SplashScreen'
import GetStartedScreen from '../screens/Onboarding/GetStartedScreen'
import WorkspaceTypeScreen from '../screens/Onboarding/WorkspaceTypeScreen'
import WorkspaceNameScreen from '../screens/Onboarding/WorkspaceNameScreen'
import LoadingSetupScreen from '../screens/Onboarding/LoadingSetupScreen'

const Stack = createNativeStackNavigator()

export default function OnboardingNavigator({ setHasCompletedOnboarding }) {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Splash" component={SplashScreen} />
      <Stack.Screen name="GetStarted" component={GetStartedScreen} />
      <Stack.Screen name="WorkspaceType" component={WorkspaceTypeScreen} />
      <Stack.Screen name="WorkspaceName" component={WorkspaceNameScreen} />
      <Stack.Screen name="LoadingSetup">
        {(props) => <LoadingSetupScreen {...props} setHasCompletedOnboarding={setHasCompletedOnboarding} />}
      </Stack.Screen>
    </Stack.Navigator>
  )
}