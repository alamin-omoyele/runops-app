import { useEffect } from 'react'
import { View } from 'react-native'
import { Text, ActivityIndicator, useTheme } from 'react-native-paper'
import { useApp } from '../../context/AppContext'

export default function LoadingSetupScreen({ navigation, route, setHasCompletedOnboarding }) {
  const theme = useTheme()
  const { workspaceType, workspaceName } = route.params
  const { addStockItem, addProduct, addPrepStep } = useApp()

  useEffect(() => {
    const setupWorkspace = async () => {
      await new Promise(resolve => setTimeout(resolve, 1500))
      
      if (workspaceType === 'food') {
        addStockItem({ name: 'Chicken', currentQuantity: 20, unit: 'kg', threshold: 5, dailyUse: 5, category: 'Meat' })
        addStockItem({ name: 'Pita Bread', currentQuantity: 100, unit: 'pieces', threshold: 20, dailyUse: 30, category: 'Bread' })
        addStockItem({ name: 'Tomatoes', currentQuantity: 30, unit: 'pieces', threshold: 10, dailyUse: 8, category: 'Vegetables' })
        addStockItem({ name: 'Onions', currentQuantity: 20, unit: 'pieces', threshold: 10, dailyUse: 6, category: 'Vegetables' })
        addStockItem({ name: 'Garlic Sauce', currentQuantity: 5, unit: 'L', threshold: 2, dailyUse: 1, category: 'Sauces' })
        
        addProduct({ name: 'Chicken Shawarma', price: 2500, category: 'Shawarma' })
        addProduct({ name: 'Beef Shawarma', price: 2500, category: 'Shawarma' })
        addProduct({ name: 'Chicken Shawarma Plate', price: 3500, category: 'Plate' })
        addProduct({ name: 'Cold Drink', price: 300, category: 'Beverage' })
        addProduct({ name: 'Extra Garlic Sauce', price: 300, category: 'Extra' })
        
        addPrepStep({ title: 'Marinate Chicken', description: 'Mix spices, yogurt, and lemon juice. Marinate for 2 hours.', quantityNeeded: '5', quantityUnit: 'kg', requiredStock: [] })
        addPrepStep({ title: 'Chop Vegetables', description: 'Dice tomatoes and onions for the day.', quantityNeeded: '30 tomatoes, 20 onions', quantityUnit: 'pieces', requiredStock: [] })
        addPrepStep({ title: 'Prepare Garlic Sauce', description: 'Blend garlic with oil until creamy.', quantityNeeded: '2', quantityUnit: 'L', requiredStock: [] })
        addPrepStep({ title: 'Warm Pita Bread', description: 'Heat pita bread on griddle.', quantityNeeded: '100', quantityUnit: 'pieces', requiredStock: [] })
      } else if (workspaceType === 'student') {
        addProduct({ name: 'Assignment Submission', price: 0, category: 'Task' })
        addProduct({ name: 'Exam Prep', price: 0, category: 'Study' })
        addPrepStep({ title: 'Study Session', description: 'Review notes for 2 hours', quantityNeeded: '2', quantityUnit: 'hours' })
        addPrepStep({ title: 'Complete Assignment', description: 'Finish pending homework', quantityNeeded: '1', quantityUnit: 'task' })
      } else if (workspaceType === 'tailoring') {
        addStockItem({ name: 'Fabric', currentQuantity: 50, unit: 'yards', threshold: 10, dailyUse: 5, category: 'Material' })
        addStockItem({ name: 'Thread', currentQuantity: 30, unit: 'spools', threshold: 5, dailyUse: 2, category: 'Supplies' })
        addProduct({ name: 'Custom Dress', price: 15000, category: 'Clothing' })
        addProduct({ name: 'Native Attire', price: 20000, category: 'Clothing' })
        addPrepStep({ title: 'Cut Fabric', description: 'Cut fabric according to measurements', quantityNeeded: '5', quantityUnit: 'yards' })
        addPrepStep({ title: 'Sewing', description: 'Sew pieces together', quantityNeeded: '3', quantityUnit: 'hours' })
      } else if (workspaceType === 'freelancer') {
        addProduct({ name: 'Consulting Hour', price: 5000, category: 'Service' })
        addProduct({ name: 'Design Project', price: 25000, category: 'Project' })
        addPrepStep({ title: 'Daily Planning', description: 'Plan tasks for the day', quantityNeeded: '1', quantityUnit: 'hour' })
        addPrepStep({ title: 'Client Communication', description: 'Respond to emails and messages', quantityNeeded: '1', quantityUnit: 'hour' })
      } else if (workspaceType === 'household') {
        addStockItem({ name: 'Groceries', currentQuantity: 30, unit: 'items', threshold: 10, dailyUse: 5, category: 'Food' })
        addStockItem({ name: 'Cleaning Supplies', currentQuantity: 10, unit: 'bottles', threshold: 3, dailyUse: 1, category: 'Supplies' })
        addPrepStep({ title: 'Clean House', description: 'Daily cleaning routine', quantityNeeded: '1', quantityUnit: 'hour' })
        addPrepStep({ title: 'Meal Prep', description: 'Prepare meals for the day', quantityNeeded: '3', quantityUnit: 'meals' })
      }
      
      setHasCompletedOnboarding(true)
    }
    
    setupWorkspace()
  }, [])

  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: theme.colors.background }}>
      <ActivityIndicator size="large" color={theme.colors.primary} />
      <Text variant="titleMedium" style={{ marginTop: 24 }}>Setting up your workspace...</Text>
      <Text variant="bodySmall" style={{ marginTop: 8, color: theme.colors.onSurfaceVariant }}>
        Creating {workspaceName}
      </Text>
    </View>
  )
}