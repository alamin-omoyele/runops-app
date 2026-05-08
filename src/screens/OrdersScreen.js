// FILE: src/screens/OrdersScreen.js - v1.5 CLEAN (No Customers)

import React, { useState, useCallback, useMemo } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  Modal, TextInput, RefreshControl,
  ActivityIndicator, Alert, ScrollView,
  KeyboardAvoidingView, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';

import { supabase } from '../lib/supabase';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import { typography } from '../constants/typography';
import { queueAction, isOnline, loadWithOffline } from '../services/offlineService';
import OfflineIndicator from '../components/OfflineIndicator';
import { getTemplateFeatures } from '../constants/templates';

function getToday() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatCurrency(n) { 
  return '₦' + Number(n || 0).toLocaleString('en-NG'); 
}

function formatTime(iso) { 
  if (!iso) return '';
  return new Date(iso).toLocaleTimeString('en-NG', { hour: '2-digit', minute: '2-digit' }); 
}

export default function OrdersScreen() {
  const { workspace, setWorkspace } = useApp();
  const { colors } = useTheme();
  const navigation = useNavigation();
  const today = getToday();
  
  const features = getTemplateFeatures(workspace?.type);
  const showProfitTracking = features.profitTracking;

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showLog, setShowLog] = useState(false);
  const [showProductModal, setShowProductModal] = useState(false);
  const [newProductName, setNewProductName] = useState('');
  const [selectedProduct, setSelectedProduct] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [unitPrice, setUnitPrice] = useState('');
  const [costPrice, setCostPrice] = useState('');
  const [logSaving, setLogSaving] = useState(false);
  const [logError, setLogError] = useState('');
  const [products, setProducts] = useState([]);

  const styles = useMemo(() => getStyles(colors), [colors]);

  useFocusEffect(
    useCallback(() => {
      if (workspace) {
        loadOrders();
        loadProducts();
      }
    }, [workspace])
  );

  async function loadProducts() {
    const fetchProducts = async () => {
      const { data, error } = await supabase
        .from('workspaces')
        .select('order_products')
        .eq('id', workspace.id)
        .single();
      
      if (error) {
        return [];
      }
      return data?.order_products || [];
    };
    
    const cached = await loadWithOffline(`products_${workspace.id}`, fetchProducts);
    if (cached) setProducts(cached);
  }

  async function loadOrders() {
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .eq('workspace_id', workspace.id)
      .eq('date', today)
      .order('created_at', { ascending: false });
    
    if (!error && data) setOrders(data || []);
    setLoading(false);
  }

  async function onRefresh() {
    setRefreshing(true);
    await Promise.all([loadOrders(), loadProducts()]);
    setRefreshing(false);
  }

  function openAddProductModal() {
    setNewProductName('');
    setShowProductModal(true);
  }

  async function addNewProduct() {
    if (!newProductName.trim()) {
      Alert.alert('Error', 'Please enter a product name');
      return;
    }

    const duplicate = products.find(p => p.toLowerCase() === newProductName.trim().toLowerCase());
    if (duplicate) {
      Alert.alert('Duplicate', `"${newProductName.trim()}" already exists.`);
      return;
    }

    const updatedProducts = [...products, newProductName.trim()];
    
    const online = await isOnline();
    
    if (online) {
      const { error } = await supabase
        .from('workspaces')
        .update({ order_products: updatedProducts })
        .eq('id', workspace.id);
      
      if (error) {
        Alert.alert('Error', 'Failed to add product');
        return;
      }
    } else {
      await queueAction({
        type: 'ADD_PRODUCT',
        products: updatedProducts,
        workspaceId: workspace.id,
      });
      Alert.alert('Offline', 'Product will be added when back online');
    }
    
    setProducts(updatedProducts);
    setWorkspace({ ...workspace, order_products: updatedProducts });
    setShowProductModal(false);
    setNewProductName('');
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }

  async function deleteProduct(productToDelete) {
    Alert.alert(
      'Delete Product',
      `Remove "${productToDelete}" from your product list?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const updatedProducts = products.filter(p => p !== productToDelete);
            
            const online = await isOnline();
            
            if (online) {
              const { error } = await supabase
                .from('workspaces')
                .update({ order_products: updatedProducts })
                .eq('id', workspace.id);
              
              if (error) {
                Alert.alert('Error', 'Failed to delete product');
                return;
              }
            } else {
              await queueAction({
                type: 'DELETE_PRODUCT',
                products: updatedProducts,
                workspaceId: workspace.id,
              });
              Alert.alert('Offline', 'Product will be deleted when back online');
            }
            
            setProducts(updatedProducts);
            setWorkspace({ ...workspace, order_products: updatedProducts });
            if (selectedProduct === productToDelete) {
              setSelectedProduct('');
            }
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          },
        },
      ]
    );
  }

  async function logOrder() {
    setLogError('');
    if (!selectedProduct) { setLogError('Select a product.'); return; }
    if (!unitPrice || parseFloat(unitPrice) <= 0) { setLogError('Enter a valid price.'); return; }

    setLogSaving(true);
    
    const online = await isOnline();
    const now = new Date();
    const localDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    
    const orderData = {
      workspace_id: workspace.id,
      product_name: selectedProduct,
      quantity,
      unit_price: parseFloat(unitPrice),
      date: localDate,
      cost_price: showProfitTracking ? (parseFloat(costPrice) || 0) : 0,
    };
    
    if (online) {
      try {
        const { error } = await supabase.from('orders').insert(orderData);
        if (error) throw error;
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setShowLog(false);
        setSelectedProduct('');
        setQuantity(1);
        setUnitPrice('');
        setCostPrice('');
        loadOrders();
      } catch (err) {
        setLogError(err.message || 'Failed to save order.');
      }
    } else {
      await queueAction({
        type: 'ADD_ORDER',
        data: orderData,
      });
      setShowLog(false);
      setSelectedProduct('');
      setQuantity(1);
      setUnitPrice('');
      setCostPrice('');
      Alert.alert('Offline', 'Order saved. Will sync when back online.');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    
    setLogSaving(false);
  }

  const totalRevenue = orders.reduce((s, o) => s + o.quantity * o.unit_price, 0);
  const totalProfit = showProfitTracking 
    ? orders.reduce((s, o) => s + ((o.unit_price - (o.cost_price || 0)) * o.quantity), 0)
    : 0;
  const totalOrdersCount = orders.reduce((s, o) => s + o.quantity, 0);

  if (loading && !refreshing) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <SafeAreaView style={styles.safe} edges={['top']}>
          <OfflineIndicator />
          <View style={styles.loader}>
            <ActivityIndicator color={colors.primary} size="large" />
          </View>
        </SafeAreaView>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <SafeAreaView style={styles.safe} edges={['top']}>
        <OfflineIndicator />
        
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Order Log</Text>
            <Text style={styles.subtitle}>
              {new Date().toLocaleDateString('en-NG', { weekday: 'long', day: 'numeric', month: 'long' })}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.summaryBtn}
            onPress={() => navigation.navigate('DailySummary', { date: today })}
          >
            <Ionicons name="bar-chart-outline" size={18} color={colors.primary} />
            <Text style={styles.summaryBtnText}>Summary</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.totalsRow}>
          <View style={styles.totalCard}>
            <Text style={styles.totalLabel}>Revenue</Text>
            <Text style={styles.totalValue}>{formatCurrency(totalRevenue)}</Text>
          </View>
          {showProfitTracking && (
            <View style={[styles.totalCard, { backgroundColor: colors.successContainer }]}>
              <Text style={styles.totalLabel}>Profit</Text>
              <Text style={[styles.totalValue, { color: colors.success }]}>{formatCurrency(totalProfit)}</Text>
            </View>
          )}
          <View style={styles.totalCard}>
            <Text style={styles.totalLabel}>Items sold</Text>
            <Text style={styles.totalValue}>{totalOrdersCount}</Text>
          </View>
        </View>

        <View style={styles.productSection}>
          <View style={styles.productSectionHeader}>
            <Text style={styles.productSectionTitle}>Products</Text>
            <TouchableOpacity onPress={openAddProductModal} style={styles.addProductButton}>
              <Ionicons name="add-circle-outline" size={20} color={colors.primary} />
              <Text style={styles.addProductButtonText}>Add Product</Text>
            </TouchableOpacity>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.productScroll}>
            {products.map((p) => (
              <TouchableOpacity
                key={p}
                style={styles.productChip}
                onLongPress={() => deleteProduct(p)}
              >
                <Text style={styles.productChipText}>{p}</Text>
                <TouchableOpacity onPress={() => deleteProduct(p)} style={styles.productChipDelete}>
                  <Ionicons name="close-circle" size={16} color={colors.textTertiary} />
                </TouchableOpacity>
              </TouchableOpacity>
            ))}
            {products.length === 0 && (
              <Text style={styles.noProductsText}>No products. Tap "Add Product" to create one.</Text>
            )}
          </ScrollView>
        </View>

        <FlatList
          data={orders}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyEmoji}>📋</Text>
              <Text style={styles.emptyTitle}>No orders yet today</Text>
              <Text style={styles.emptySubtitle}>Tap the button below to log your first order.</Text>
            </View>
          }
          renderItem={({ item }) => {
            const profit = showProfitTracking && item.cost_price 
              ? (item.unit_price - item.cost_price) * item.quantity 
              : null;
            return (
              <View style={styles.orderCard}>
                <View style={styles.orderHeader}>
                  <Text style={styles.productName}>{item.product_name}</Text>
                  <View style={styles.rightColumn}>
                    <Text style={styles.revenue}>{formatCurrency(item.quantity * item.unit_price)}</Text>
                    <Text style={styles.time}>{formatTime(item.created_at)}</Text>
                  </View>
                </View>
                <Text style={styles.details}>
                  {item.quantity} × {formatCurrency(item.unit_price)}
                  {profit !== null && profit > 0 && ` · Profit: ${formatCurrency(profit)}`}
                </Text>
              </View>
            );
          }}
        />

        <TouchableOpacity style={styles.logOrderButton} onPress={() => setShowLog(true)}>
          <Ionicons name="add" size={24} color={colors.textOnPrimary} />
          <Text style={styles.logOrderButtonText}>Log Order</Text>
        </TouchableOpacity>

        {/* LOG ORDER MODAL */}
        <Modal
          visible={showLog}
          animationType="slide"
          transparent={true}
          onRequestClose={() => setShowLog(false)}
        >
          <View style={styles.modalOverlay}>
            <TouchableOpacity style={styles.backdrop} onPress={() => setShowLog(false)} />
            <KeyboardAvoidingView 
              behavior={Platform.OS === 'ios' ? 'padding' : undefined}
              style={styles.keyboardAvoidingView}
            >
              <View style={[styles.bottomSheet, { backgroundColor: colors.surface }]}>
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>Log Order</Text>
                  <TouchableOpacity onPress={() => setShowLog(false)}>
                    <Ionicons name="close" size={24} color={colors.textSecondary} />
                  </TouchableOpacity>
                </View>

                <ScrollView 
                  showsVerticalScrollIndicator={false}
                  keyboardShouldPersistTaps="handled"
                >
                  <Text style={styles.modalLabel}>Select Product</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.productSelectScroll}>
                    {products.map((p) => (
                      <TouchableOpacity
                        key={p}
                        style={[styles.productSelectChip, selectedProduct === p && styles.productSelectChipSelected]}
                        onPress={() => setSelectedProduct(p)}
                      >
                        <Text style={[styles.productSelectChipText, selectedProduct === p && styles.productSelectChipTextSelected]}>
                          {p}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>

                  <Text style={styles.modalLabel}>Quantity</Text>
                  <View style={styles.stepper}>
                    <TouchableOpacity style={styles.stepBtn} onPress={() => setQuantity(Math.max(1, quantity - 1))}>
                      <Ionicons name="remove" size={20} color={colors.textPrimary} />
                    </TouchableOpacity>
                    <Text style={styles.stepValue}>{quantity}</Text>
                    <TouchableOpacity style={styles.stepBtn} onPress={() => setQuantity(quantity + 1)}>
                      <Ionicons name="add" size={20} color={colors.textPrimary} />
                    </TouchableOpacity>
                  </View>

                  <Text style={styles.modalLabel}>Unit Price (₦)</Text>
                  <TextInput
                    style={styles.priceInput}
                    value={unitPrice}
                    onChangeText={setUnitPrice}
                    placeholder="e.g., 1500"
                    placeholderTextColor={colors.textTertiary}
                    keyboardType="numeric"
                    returnKeyType="done"
                  />

                  {showProfitTracking && (
                    <>
                      <Text style={styles.modalLabel}>Cost Price (₦)</Text>
                      <TextInput
                        style={styles.priceInput}
                        value={costPrice}
                        onChangeText={setCostPrice}
                        placeholder="e.g., 800"
                        placeholderTextColor={colors.textTertiary}
                        keyboardType="numeric"
                      />
                    </>
                  )}

                  {unitPrice && parseFloat(unitPrice) > 0 && (
                    <View style={styles.totalPreview}>
                      <Text style={styles.totalPreviewText}>
                        Total Revenue: {formatCurrency(quantity * parseFloat(unitPrice))}
                      </Text>
                      {showProfitTracking && costPrice && parseFloat(costPrice) > 0 && (
                        <Text style={[styles.totalPreviewText, { color: colors.success, marginTop: 4 }]}>
                          Profit: {formatCurrency((parseFloat(unitPrice) - parseFloat(costPrice)) * quantity)}
                        </Text>
                      )}
                    </View>
                  )}

                  {logError && (
                    <View style={styles.errorBox}>
                      <Text style={styles.errorText}>{logError}</Text>
                    </View>
                  )}

                  <TouchableOpacity style={styles.confirmButton} onPress={logOrder} disabled={logSaving}>
                    {logSaving ? <ActivityIndicator color={colors.textOnPrimary} /> : <Text style={styles.confirmButtonText}>Confirm Order</Text>}
                  </TouchableOpacity>
                </ScrollView>
              </View>
            </KeyboardAvoidingView>
          </View>
        </Modal>

        {/* ADD PRODUCT MODAL */}
        <Modal
          visible={showProductModal}
          animationType="fade"
          transparent={true}
          onRequestClose={() => setShowProductModal(false)}
        >
          <TouchableOpacity 
            style={styles.centeredModalOverlay} 
            activeOpacity={1}
            onPress={() => setShowProductModal(false)}
          >
            <View style={[styles.centeredModalContent, { backgroundColor: colors.surface }]}>
              <Text style={styles.modalTitle}>Add New Product</Text>
              <TextInput
                style={[styles.simpleInput, { backgroundColor: colors.surfaceVariant, color: colors.textPrimary }]}
                value={newProductName}
                onChangeText={setNewProductName}
                placeholder="Product name"
                placeholderTextColor={colors.textTertiary}
                autoFocus
              />
              <View style={styles.modalButtonRow}>
                <TouchableOpacity style={[styles.cancelButton, { backgroundColor: colors.surfaceVariant }]} onPress={() => setShowProductModal(false)}>
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.addButtonModal, { backgroundColor: colors.primary }]} onPress={addNewProduct}>
                  <Text style={styles.addButtonModalText}>Add</Text>
                </TouchableOpacity>
              </View>
            </View>
          </TouchableOpacity>
        </Modal>
      </SafeAreaView>
    </View>
  );
}

const getStyles = (colors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  loader: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  
  header: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'flex-start', 
    paddingHorizontal: 20, 
    paddingTop: 16, 
    paddingBottom: 12 
  },
  title: { ...typography.titleLarge, color: colors.textPrimary },
  subtitle: { ...typography.bodyMedium, color: colors.textSecondary, marginTop: 2 },
  summaryBtn: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    gap: 4, 
    backgroundColor: colors.primaryLight, 
    borderRadius: 20, 
    paddingHorizontal: 12, 
    paddingVertical: 6 
  },
  summaryBtnText: { ...typography.labelLarge, color: colors.primary },
  
  totalsRow: { 
    flexDirection: 'row', 
    gap: 8, 
    paddingHorizontal: 20, 
    marginBottom: 16 
  },
  totalCard: { 
    flex: 1, 
    backgroundColor: colors.surface, 
    borderRadius: 12, 
    padding: 12, 
    alignItems: 'center', 
    elevation: 2 
  },
  totalLabel: { ...typography.labelSmall, color: colors.textTertiary, marginBottom: 4 },
  totalValue: { ...typography.titleMedium, color: colors.primary },
  
  productSection: { paddingHorizontal: 20, marginBottom: 16 },
  productSectionHeader: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    marginBottom: 8 
  },
  productSectionTitle: { ...typography.labelLarge, color: colors.textSecondary },
  addProductButton: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  addProductButtonText: { ...typography.labelLarge, color: colors.primary },
  productScroll: { flexDirection: 'row' },
  productChip: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    backgroundColor: colors.surfaceVariant, 
    borderRadius: 20, 
    paddingHorizontal: 12, 
    paddingVertical: 6, 
    marginRight: 8, 
    marginBottom: 4 
  },
  productChipText: { ...typography.bodyMedium, color: colors.textPrimary },
  productChipDelete: { marginLeft: 6 },
  noProductsText: { ...typography.bodyMedium, color: colors.textTertiary, fontStyle: 'italic' },
  
  listContent: { paddingHorizontal: 20, paddingBottom: 100 },
  empty: { alignItems: 'center', paddingTop: 60 },
  emptyEmoji: { fontSize: 48, marginBottom: 12 },
  emptyTitle: { ...typography.titleMedium, color: colors.textPrimary, marginBottom: 6 },
  emptySubtitle: { ...typography.bodyMedium, color: colors.textSecondary, textAlign: 'center' },
  
  orderCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
    elevation: 1,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 6,
  },
  productName: {
    ...typography.bodyLarge,
    fontFamily: 'DMSans_500Medium',
    color: colors.textPrimary,
    flex: 1,
    marginRight: 12,
  },
  rightColumn: {
    alignItems: 'flex-end',
  },
  revenue: {
    ...typography.bodyLarge,
    fontFamily: 'DMSans_700Bold',
    color: colors.primary,
  },
  time: {
    ...typography.bodySmall,
    color: colors.textTertiary,
    marginTop: 2,
  },
  details: {
    ...typography.bodyMedium,
    color: colors.textSecondary,
  },
  
  logOrderButton: { 
    position: 'absolute', 
    bottom: 24, 
    right: 24, 
    backgroundColor: colors.primary, 
    flexDirection: 'row', 
    alignItems: 'center', 
    gap: 8, 
    paddingHorizontal: 20, 
    paddingVertical: 12, 
    borderRadius: 30, 
    elevation: 5 
  },
  logOrderButtonText: { ...typography.titleMedium, color: colors.textOnPrimary },
  
  modalOverlay: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)' },
  keyboardAvoidingView: { width: '100%', flex: 1, justifyContent: 'flex-end' },
  bottomSheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, maxHeight: '90%' },
  
  centeredModalOverlay: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.5)' },
  centeredModalContent: { borderRadius: 16, padding: 20, width: '85%', maxWidth: 350 },
  
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { ...typography.titleMedium, color: colors.textPrimary },
  modalLabel: { ...typography.labelLarge, color: colors.textSecondary, marginBottom: 8, marginTop: 12 },
  
  productSelectScroll: { flexDirection: 'row', marginBottom: 12 },
  productSelectChip: { 
    borderRadius: 20, 
    paddingHorizontal: 14, 
    paddingVertical: 8, 
    marginRight: 8, 
    borderWidth: 1, 
    borderColor: colors.outline 
  },
  productSelectChipSelected: { backgroundColor: colors.primaryLight, borderColor: colors.primary },
  productSelectChipText: { ...typography.bodyMedium, color: colors.textSecondary },
  productSelectChipTextSelected: { color: colors.primary, fontFamily: 'DMSans_500Medium' },
  
  stepper: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    backgroundColor: colors.surfaceVariant, 
    borderRadius: 12, 
    alignSelf: 'flex-start', 
    marginBottom: 16 
  },
  stepBtn: { padding: 12 },
  stepValue: { ...typography.titleMedium, minWidth: 40, textAlign: 'center', color: colors.textPrimary },
  
  priceInput: { 
    backgroundColor: colors.surfaceVariant, 
    borderRadius: 12, 
    padding: 12, 
    ...typography.bodyLarge, 
    color: colors.textPrimary, 
    marginTop: 4 
  },
  totalPreview: { 
    backgroundColor: colors.primaryLight, 
    borderRadius: 10, 
    padding: 12, 
    marginTop: 12, 
    alignItems: 'center' 
  },
  totalPreviewText: { ...typography.titleMedium, color: colors.primary },
  errorBox: { backgroundColor: colors.dangerContainer, borderRadius: 10, padding: 12, marginBottom: 12 },
  errorText: { ...typography.bodyMedium, color: colors.danger },
  
  confirmButton: { 
    backgroundColor: colors.primary, 
    borderRadius: 12, 
    padding: 16, 
    alignItems: 'center', 
    marginTop: 20, 
    marginBottom: 8 
  },
  confirmButtonText: { ...typography.titleMedium, color: colors.textOnPrimary },
  
  simpleInput: { borderRadius: 12, padding: 12, ...typography.bodyLarge, marginBottom: 20 },
  modalButtonRow: { flexDirection: 'row', gap: 12 },
  cancelButton: { flex: 1, padding: 12, borderRadius: 10, alignItems: 'center' },
  cancelButtonText: { ...typography.bodyMedium, color: colors.textSecondary },
  addButtonModal: { flex: 1, padding: 12, borderRadius: 10, alignItems: 'center' },
  addButtonModalText: { ...typography.bodyMedium, color: colors.textOnPrimary, fontFamily: 'DMSans_500Medium' },
});