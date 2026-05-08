// FILE: src/screens/DailySummaryScreen.js - v1.5 CLEAN & RESPONSIVE

import React, { useEffect, useState, useCallback, useMemo } from 'react';
import {
  View, Text, StyleSheet, ScrollView, ActivityIndicator, TouchableOpacity,
  Platform, Modal, Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useFocusEffect } from '@react-navigation/native';

import { supabase } from '../lib/supabase';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import { typography } from '../constants/typography';
import { loadWithOffline } from '../services/offlineService';
import OfflineIndicator from '../components/OfflineIndicator';
import { getTemplateFeatures } from '../constants/templates';

const { width } = Dimensions.get('window');

function formatCurrency(n) { 
  return '₦' + Number(n || 0).toLocaleString('en-NG'); 
}

function formatDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatTime(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleTimeString('en-NG', { hour: '2-digit', minute: '2-digit' });
}

function getWeekStart(date) {
  const d = new Date(date);
  const day = d.getDay();
  const diff = (day === 0 ? 6 : day - 1);
  d.setDate(d.getDate() - diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

function getWeekEnd(date) {
  const start = getWeekStart(date);
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  end.setHours(23, 59, 59, 999);
  return end;
}

function getMonthStart(date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function getMonthEnd(date) {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0);
}

function formatDisplayLabel(period, date) {
  if (period === 'day') {
    return date.toLocaleDateString('en-NG', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  }
  if (period === 'week') {
    const start = getWeekStart(date);
    const end = getWeekEnd(date);
    if (start.getMonth() === end.getMonth()) {
      return `${start.toLocaleDateString('en-NG', { day: 'numeric' })} - ${end.toLocaleDateString('en-NG', { day: 'numeric', month: 'long', year: 'numeric' })}`;
    }
    return `${start.toLocaleDateString('en-NG', { day: 'numeric', month: 'short' })} - ${end.toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' })}`;
  }
  return date.toLocaleDateString('en-NG', { month: 'long', year: 'numeric' });
}

export default function DailySummaryScreen({ navigation, route }) {
  const { workspace } = useApp();
  const { colors, isDarkMode } = useTheme();
  const initialDate = route.params?.date ? new Date(route.params.date + 'T00:00:00') : new Date();
  
  const features = getTemplateFeatures(workspace?.type);
  const showProfitTracking = features.profitTracking;
  const isStudent = workspace?.type === 'student';
  
  const [loading, setLoading] = useState(true);
  const [summaryData, setSummaryData] = useState(null);
  const [period, setPeriod] = useState('day');
  const [selectedDate, setSelectedDate] = useState(initialDate);
  const [showPicker, setShowPicker] = useState(false);
  const [tempDate, setTempDate] = useState(initialDate);

  const styles = useMemo(() => getStyles(colors), [colors]);

  useFocusEffect(
    useCallback(() => {
      setSelectedDate(new Date());
      setPeriod('day');
      setShowPicker(false);
    }, [])
  );

  useEffect(() => {
    if (workspace) loadSummary();
  }, [period, selectedDate, workspace]);

  async function loadSummary() {
    setLoading(true);
    
    const fetchSummary = async () => {
      let startDate, endDate;
      
      if (period === 'day') {
        startDate = formatDate(selectedDate);
        endDate = formatDate(selectedDate);
      } else if (period === 'week') {
        const weekStart = getWeekStart(selectedDate);
        const weekEnd = getWeekEnd(selectedDate);
        startDate = formatDate(weekStart);
        endDate = formatDate(weekEnd);
      } else {
        const monthStart = getMonthStart(selectedDate);
        const monthEnd = getMonthEnd(selectedDate);
        startDate = formatDate(monthStart);
        endDate = formatDate(monthEnd);
      }

      const { data: orders, error } = await supabase
        .from('orders')
        .select('product_name, quantity, unit_price, cost_price, created_at, date')
        .eq('workspace_id', workspace.id)
        .gte('date', startDate)
        .lte('date', endDate)
        .order('created_at', { ascending: false });

      if (error) throw error;

      const productMap = {};
      let totalRevenue = 0;
      let totalProfit = 0;
      let totalItems = 0;
      
      (orders || []).forEach(order => {
        const revenue = order.quantity * order.unit_price;
        const costPrice = order.cost_price || 0;
        const profit = (order.unit_price - costPrice) * order.quantity;
        
        totalRevenue += revenue;
        totalProfit += profit;
        totalItems += order.quantity;
        
        if (!productMap[order.product_name]) {
          productMap[order.product_name] = { quantity: 0, revenue: 0, profit: 0 };
        }
        productMap[order.product_name].quantity += order.quantity;
        productMap[order.product_name].revenue += revenue;
        productMap[order.product_name].profit += profit;
      });

      const breakdown = Object.entries(productMap).map(([name, data]) => ({
        name,
        quantity: data.quantity,
        revenue: data.revenue,
        profit: data.profit,
      })).sort((a, b) => b.revenue - a.revenue);

      return {
        periodLabel: formatDisplayLabel(period, selectedDate),
        totalRevenue,
        totalProfit,
        totalItems,
        breakdown,
        orderCount: orders?.length || 0,
        orders: orders || [],
      };
    };
    
    const cacheKey = `summary_${workspace?.id}_${period}_${formatDate(selectedDate)}`;
    const data = await loadWithOffline(cacheKey, fetchSummary);
    if (data) setSummaryData(data);
    setLoading(false);
  }

  const openPicker = () => {
    setTempDate(selectedDate);
    setShowPicker(true);
  };

  const confirmDate = () => {
    setSelectedDate(tempDate);
    setShowPicker(false);
  };

  const cancelPicker = () => {
    setShowPicker(false);
  };

  const onDateChange = (event, date) => {
    if (Platform.OS === 'android') {
      setShowPicker(false);
      if (date) setSelectedDate(date);
    } else {
      if (date) setTempDate(date);
    }
  };

  const handlePeriodChange = (newPeriod) => {
    setPeriod(newPeriod);
    setShowPicker(false);
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <OfflineIndicator />
        <View style={styles.loader}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      </SafeAreaView>
    );
  }

  const profitMargin = summaryData?.totalRevenue > 0 
    ? Math.round((summaryData.totalProfit / summaryData.totalRevenue) * 100) 
    : 0;

  // Format numbers with proper abbreviations if too large
  const formatLargeNumber = (num) => {
    if (num >= 1000000) return `₦${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `₦${(num / 1000).toFixed(0)}K`;
    return formatCurrency(num);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <OfflineIndicator />
      
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Revenue Summary</Text>
        <View style={{ width: 30 }} />
      </View>

      <View style={styles.tabBar}>
        <TouchableOpacity
          style={[styles.tab, period === 'day' && styles.tabActive]}
          onPress={() => handlePeriodChange('day')}
        >
          <Text style={[styles.tabText, period === 'day' && styles.tabTextActive]}>Day</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, period === 'week' && styles.tabActive]}
          onPress={() => handlePeriodChange('week')}
        >
          <Text style={[styles.tabText, period === 'week' && styles.tabTextActive]}>Week</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, period === 'month' && styles.tabActive]}
          onPress={() => handlePeriodChange('month')}
        >
          <Text style={[styles.tabText, period === 'month' && styles.tabTextActive]}>Month</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.dateDisplay} onPress={openPicker}>
        <Ionicons name="calendar-outline" size={18} color={colors.primary} />
        <Text style={styles.dateDisplayText} numberOfLines={1} ellipsizeMode="tail">
          {summaryData?.periodLabel}
        </Text>
        <Ionicons name="chevron-down" size={16} color={colors.textTertiary} />
      </TouchableOpacity>

      {/* iOS Date Picker Modal */}
      {showPicker && Platform.OS === 'ios' && (
        <Modal
          transparent={true}
          animationType="slide"
          visible={showPicker}
          onRequestClose={cancelPicker}
        >
          <View style={styles.pickerModalOverlay}>
            <View style={[styles.pickerContainer, { backgroundColor: colors.surface }]}>
              <View style={[styles.pickerHeader, { borderBottomColor: colors.outline }]}>
                <TouchableOpacity onPress={cancelPicker}>
                  <Text style={[styles.pickerCancelText, { color: colors.textSecondary }]}>Cancel</Text>
                </TouchableOpacity>
                <Text style={[styles.pickerTitle, { color: colors.textPrimary }]}>Select Date</Text>
                <TouchableOpacity onPress={confirmDate}>
                  <Text style={[styles.pickerConfirmText, { color: colors.primary }]}>Done</Text>
                </TouchableOpacity>
              </View>
              <DateTimePicker
                value={tempDate}
                mode="date"
                display="spinner"
                onChange={onDateChange}
                textColor={colors.textPrimary}
                themeVariant={isDarkMode ? 'dark' : 'light'}
              />
            </View>
          </View>
        </Modal>
      )}

      {/* Android Date Picker */}
      {showPicker && Platform.OS === 'android' && (
        <DateTimePicker
          value={selectedDate}
          mode="date"
          display="default"
          onChange={onDateChange}
        />
      )}

      <ScrollView 
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero Cards - Fixed height to prevent pushing */}
        <View style={styles.heroRow}>
          <View style={[styles.heroCard, { backgroundColor: colors.primaryLight }]}>
            <Text style={styles.heroLabel}>
              {isStudent ? 'Tasks Completed' : 'Total Revenue'}
            </Text>
            <View style={styles.heroValueContainer}>
              <Text style={styles.heroRevenue} numberOfLines={1} adjustsFontSizeToFit>
                {isStudent ? summaryData?.totalItems || 0 : formatLargeNumber(summaryData?.totalRevenue || 0)}
              </Text>
            </View>
          </View>
          
          {showProfitTracking && !isStudent && (
            <View style={[styles.heroCard, { backgroundColor: colors.successContainer }]}>
              <Text style={styles.heroLabel}>Total Profit</Text>
              <View style={styles.heroValueContainer}>
                <Text style={[styles.heroRevenue, { color: colors.success }]} numberOfLines={1} adjustsFontSizeToFit>
                  {formatLargeNumber(summaryData?.totalProfit || 0)}
                </Text>
              </View>
              <Text style={styles.heroSub}>Margin: {profitMargin}%</Text>
            </View>
          )}
          
          <View style={styles.heroCard}>
            <Text style={styles.heroLabel}>
              {isStudent ? 'Assignments' : 'Items Sold'}
            </Text>
            <View style={styles.heroValueContainer}>
              <Text style={styles.heroCount} numberOfLines={1} adjustsFontSizeToFit>
                {summaryData?.totalItems || 0}
              </Text>
            </View>
            <Text style={styles.heroSub}>{summaryData?.orderCount || 0} transactions</Text>
          </View>
        </View>

        {/* Product Breakdown Section */}
        {summaryData?.breakdown.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>Product Breakdown</Text>
            <View style={styles.card}>
              {summaryData.breakdown.map((item, idx) => (
                <View key={item.name}>
                  <View style={styles.breakdownRow}>
                    <View style={styles.breakdownLeft}>
                      <Text style={styles.breakdownName} numberOfLines={1}>{item.name}</Text>
                      <Text style={styles.breakdownQty}>{item.quantity} sold</Text>
                    </View>
                    <View style={styles.breakdownRight}>
                      <Text style={styles.breakdownRevenue}>{formatCurrency(item.revenue)}</Text>
                      {showProfitTracking && !isStudent && (
                        <Text style={styles.breakdownProfit}>Profit: {formatCurrency(item.profit)}</Text>
                      )}
                    </View>
                  </View>
                  {idx < summaryData.breakdown.length - 1 && <View style={[styles.divider, { backgroundColor: colors.outlineVariant }]} />}
                </View>
              ))}
            </View>
          </>
        )}

        {/* Recent Orders Section */}
        {summaryData?.orders?.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>Recent Orders</Text>
            <View style={styles.card}>
              {summaryData.orders.slice(0, 20).map((order, idx) => {
                const profit = showProfitTracking && order.cost_price 
                  ? (order.unit_price - order.cost_price) * order.quantity 
                  : null;
                return (
                  <View key={order.id}>
                    <View style={styles.orderRow}>
                      <View style={styles.orderLine1}>
                        <Text style={styles.orderName} numberOfLines={1}>{order.product_name}</Text>
                        <Text style={styles.orderRevenue}>{formatCurrency(order.quantity * order.unit_price)}</Text>
                      </View>
                      <View style={styles.orderLine2}>
                        <Text style={styles.orderDetails} numberOfLines={1}>
                          {order.quantity} × {formatCurrency(order.unit_price)}
                          {profit !== null && profit > 0 && ` · Profit: ${formatCurrency(profit)}`}
                        </Text>
                        <Text style={styles.orderTime}>{formatTime(order.created_at)}</Text>
                      </View>
                    </View>
                    {idx < summaryData.orders.slice(0, 20).length - 1 && <View style={[styles.divider, { backgroundColor: colors.outlineVariant }]} />}
                  </View>
                );
              })}
            </View>
            {summaryData.orders.length > 20 && (
              <Text style={styles.moreText}>+{summaryData.orders.length - 20} more orders</Text>
            )}
          </>
        )}

        {/* Empty State */}
        {summaryData?.breakdown.length === 0 && (
          <View style={styles.empty}>
            <Text style={styles.emptyEmoji}>📊</Text>
            <Text style={styles.emptyTitle}>No orders for this period</Text>
            <Text style={styles.emptySubtitle}>Try a different date or add some orders.</Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const getStyles = (colors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  loader: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.outline,
  },
  backBtn: { padding: 4 },
  headerTitle: { ...typography.titleMedium, color: colors.textPrimary },
  
  tabBar: {
    flexDirection: 'row',
    marginHorizontal: 20,
    marginTop: 16,
    marginBottom: 8,
    backgroundColor: colors.surfaceVariant,
    borderRadius: 12,
    padding: 4,
  },
  tab: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 10,
  },
  tabActive: {
    backgroundColor: colors.surface,
    shadowColor: colors.shadow,
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 1,
  },
  tabText: {
    ...typography.labelLarge,
    color: colors.textSecondary,
  },
  tabTextActive: {
    color: colors.primary,
  },
  
  dateDisplay: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginVertical: 12,
    marginHorizontal: 20,
    paddingVertical: 10,
    paddingHorizontal: 16,
    backgroundColor: colors.surface,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.outline,
    alignSelf: 'center',
    maxWidth: width - 40,
  },
  dateDisplayText: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
    flex: 1,
  },
  
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  
  sectionTitle: {
    ...typography.titleMedium,
    color: colors.textPrimary,
    marginBottom: 10,
    marginTop: 16,
  },
  
  heroRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  heroCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 14,
    shadowColor: colors.shadow,
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
    minHeight: 100,
    justifyContent: 'space-between',
  },
  heroLabel: {
    ...typography.labelSmall,
    color: colors.textTertiary,
    marginBottom: 8,
  },
  heroValueContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
    flexWrap: 'wrap',
  },
  heroRevenue: {
    fontFamily: 'DMSans_700Bold',
    fontSize: 20,
    color: colors.primary,
    lineHeight: 28,
  },
  heroCount: {
    fontFamily: 'DMSans_700Bold',
    fontSize: 20,
    color: colors.textPrimary,
    lineHeight: 28,
  },
  heroSub: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    marginTop: 6,
  },
  
  card: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    overflow: 'hidden',
    marginBottom: 24,
    elevation: 2,
  },
  
  // Product Breakdown Styles
  breakdownRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 14,
  },
  breakdownLeft: {
    flex: 1,
    marginRight: 12,
  },
  breakdownName: {
    ...typography.bodyLarge,
    fontFamily: 'DMSans_500Medium',
    color: colors.textPrimary,
  },
  breakdownQty: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    marginTop: 2,
  },
  breakdownRight: {
    alignItems: 'flex-end',
  },
  breakdownRevenue: {
    ...typography.titleMedium,
    color: colors.primary,
  },
  breakdownProfit: {
    ...typography.bodySmall,
    color: colors.success,
    marginTop: 2,
  },
  
  // Recent Orders Styles
  orderRow: {
    padding: 14,
  },
  orderLine1: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  orderName: {
    ...typography.bodyLarge,
    fontFamily: 'DMSans_500Medium',
    color: colors.textPrimary,
    flex: 1,
    marginRight: 12,
  },
  orderRevenue: {
    ...typography.bodyLarge,
    fontFamily: 'DMSans_700Bold',
    color: colors.primary,
  },
  orderLine2: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  orderDetails: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    flex: 1,
    marginRight: 12,
  },
  orderTime: {
    ...typography.bodySmall,
    color: colors.textTertiary,
  },
  
  divider: {
    height: 1,
    width: '100%',
  },
  
  moreText: {
    ...typography.bodySmall,
    color: colors.textTertiary,
    textAlign: 'center',
    marginTop: -16,
    marginBottom: 16,
  },
  
  empty: {
    alignItems: 'center',
    paddingTop: 60,
  },
  emptyEmoji: { fontSize: 48, marginBottom: 12 },
  emptyTitle: { ...typography.titleMedium, color: colors.textPrimary, marginBottom: 6 },
  emptySubtitle: { ...typography.bodyMedium, color: colors.textSecondary, textAlign: 'center' },

  // Picker Modal Styles
  pickerModalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  pickerContainer: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: 20,
  },
  pickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.outline,
  },
  pickerTitle: {
    ...typography.titleMedium,
    color: colors.textPrimary,
  },
  pickerCancelText: {
    ...typography.bodyMedium,
    color: colors.textSecondary,
    fontSize: 16,
  },
  pickerConfirmText: {
    ...typography.bodyMedium,
    color: colors.primary,
    fontSize: 16,
    fontWeight: '600',
  },
});