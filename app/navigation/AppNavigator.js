import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import { BottomNavigation, useTheme, Icon } from 'react-native-paper'
import { CommonActions } from '@react-navigation/native'
import HomeScreen from '../screens/HomeScreen'
import PrepScreen from '../screens/PrepScreen'
import StockScreen from '../screens/StockScreen'
import OrderScreen from '../screens/OrderScreen'

const Tab = createBottomTabNavigator()

export default function MainAppNavigator() {
  const theme = useTheme()
  
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
      }}
      tabBar={({ navigation, state, descriptors, insets }) => (
        <BottomNavigation.Bar
          navigationState={state}
          safeAreaInsets={insets}
          onTabPress={({ route, preventDefault }) => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            })
            if (event.defaultPrevented) {
              preventDefault()
            } else {
              navigation.dispatch({
                ...CommonActions.navigate(route.name, route.params),
                target: state.key,
              })
            }
          }}
          renderIcon={({ route, focused, color }) => {
            const { options } = descriptors[route.key]
            if (options.tabBarIcon) {
              return options.tabBarIcon({ focused, color, size: 24 })
            }
            return null
          }}
          getLabelText={({ route }) => {
            const { options } = descriptors[route.key]
            return options.tabBarLabel || options.title || route.name
          }}
          activeColor={theme.colors.primary}
          inactiveColor={theme.colors.onSurfaceVariant}
          barStyle={{ backgroundColor: theme.colors.surfaceContainerHighest, height: 80, paddingBottom: 8 }}
        />
      )}
    >
      <Tab.Screen 
        name="Home" 
        component={HomeScreen} 
        options={{
          tabBarIcon: ({ focused, color, size }) => (
            <Icon source="home" size={size} color={color} />
          ),
          tabBarLabel: 'Home',
        }} 
      />
      <Tab.Screen 
        name="Prep" 
        component={PrepScreen} 
        options={{
          tabBarIcon: ({ focused, color, size }) => (
            <Icon source="clipboard-list" size={size} color={color} />
          ),
          tabBarLabel: 'Prep',
        }} 
      />
      <Tab.Screen 
        name="Stock" 
        component={StockScreen} 
        options={{
          tabBarIcon: ({ focused, color, size }) => (
            <Icon source="package-variant" size={size} color={color} />
          ),
          tabBarLabel: 'Stock',
        }} 
      />
      <Tab.Screen 
        name="Orders" 
        component={OrderScreen} 
        options={{
          tabBarIcon: ({ focused, color, size }) => (
            <Icon source="receipt" size={size} color={color} />
          ),
          tabBarLabel: 'Orders',
        }} 
      />
    </Tab.Navigator>
  )
}