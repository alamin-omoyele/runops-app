import { View } from 'react-native'
import { Text, Button, Surface, Avatar, useTheme } from 'react-native-paper'

export default function GetStartedScreen({ navigation }) {
  const theme = useTheme()

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background, padding: 24, justifyContent: 'space-between' }}>
      <View style={{ alignItems: 'center', marginTop: 60 }}>
        <Avatar.Icon icon="store" size={80} style={{ backgroundColor: theme.colors.primaryContainer }} />
        <Text variant="headlineMedium" style={{ marginTop: 24, fontWeight: 'bold', textAlign: 'center' }}>
          Welcome to RunOps
        </Text>
        <Text variant="bodyLarge" style={{ marginTop: 12, textAlign: 'center', color: theme.colors.onSurfaceVariant }}>
          The all-in-one operations app for people who run things
        </Text>
      </View>

      <View style={{ marginBottom: 40 }}>
        <Surface style={{ borderRadius: 16, padding: 16, marginBottom: 24, backgroundColor: theme.colors.surfaceContainerLow }} elevation={0}>
          <Text variant="titleMedium" style={{ fontWeight: 'bold', marginBottom: 12 }}>One app for:</Text>
          <Text variant="bodyMedium" style={{ marginVertical: 4 }}>📋 Prep checklists</Text>
          <Text variant="bodyMedium" style={{ marginVertical: 4 }}>📦 Stock tracking</Text>
          <Text variant="bodyMedium" style={{ marginVertical: 4 }}>🧾 Order logging</Text>
          <Text variant="bodyMedium" style={{ marginVertical: 4 }}>📊 Daily summaries</Text>
        </Surface>

        <Button mode="contained" onPress={() => navigation.navigate('WorkspaceType')} style={{ borderRadius: 30 }} contentStyle={{ height: 52 }}>
          Get Started →
        </Button>
        
        <Button mode="text" onPress={() => navigation.navigate('WorkspaceType')} style={{ marginTop: 12 }}>
          Skip
        </Button>
      </View>
    </View>
  )
}