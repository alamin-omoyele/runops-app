// FILE: src/screens/SettingsScreen.js - v1.5 WITH LOGO FROM FILE

import React, { useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Alert, ScrollView,
  Modal, TextInput, ActivityIndicator, Switch,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { File, Paths } from 'expo-file-system';
import Constants from 'expo-constants';

import { supabase } from '../lib/supabase';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import { typography } from '../constants/typography';
import { LOGO_BASE64 } from '../constants/logo';

export default function SettingsScreen({ navigation }) {
  const { user, workspace, setUser, setWorkspace } = useApp();
  const { colors, isDarkMode, toggleTheme } = useTheme();
  const [showEditName, setShowEditName] = useState(false);
  const [newWorkspaceName, setNewWorkspaceName] = useState(workspace?.name || '');
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const appVersion = Constants.expoConfig?.version || '1.5.0';
  const styles = useMemo(() => makeStyles(colors), [colors]);

  async function handleLogout() {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          await supabase.auth.signOut();
          setUser(null);
          setWorkspace(null);
          navigation.replace('Auth');
        },
      },
    ]);
  }

  async function handleEditWorkspaceName() {
    if (!newWorkspaceName.trim()) {
      Alert.alert('Error', 'Workspace name cannot be empty');
      return;
    }

    setSaving(true);
    try {
      const { error } = await supabase
        .from('workspaces')
        .update({ name: newWorkspaceName.trim() })
        .eq('id', workspace.id);

      if (error) throw error;

      setWorkspace({ ...workspace, name: newWorkspaceName.trim() });
      setShowEditName(false);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert('Success', 'Workspace name updated');
    } catch (err) {
      Alert.alert('Error', 'Failed to update workspace name');
    } finally {
      setSaving(false);
    }
  }

  async function exportToPDF() {
    setExporting(true);
    try {
      const [prepItems, stockItems, orders, prepCompletions, customers] = await Promise.all([
        supabase.from('prep_items').select('*').eq('workspace_id', workspace.id),
        supabase.from('stock_items').select('*').eq('workspace_id', workspace.id),
        supabase.from('orders').select('*').eq('workspace_id', workspace.id).order('date', { ascending: false }),
        supabase.from('prep_completions').select('prep_item_id, status, date').eq('workspace_id', workspace.id).order('date', { ascending: false }),
        supabase.from('customers').select('*').eq('workspace_id', workspace.id).order('total_spent', { ascending: false }),
      ]);

      const totalRevenue = (orders.data || []).reduce((sum, o) => sum + (o.quantity * o.unit_price), 0);
      const totalProfit = (orders.data || []).reduce((sum, o) => {
        const costPrice = o.cost_price || 0;
        return sum + ((o.unit_price - costPrice) * o.quantity);
      }, 0);
      const profitMargin = totalRevenue > 0 ? Math.round((totalProfit / totalRevenue) * 100) : 0;
      
      const productMap = {};
      (orders.data || []).forEach(order => {
        const revenue = order.quantity * order.unit_price;
        const profit = (order.unit_price - (order.cost_price || 0)) * order.quantity;
        if (!productMap[order.product_name]) {
          productMap[order.product_name] = { quantity: 0, revenue: 0, profit: 0 };
        }
        productMap[order.product_name].quantity += order.quantity;
        productMap[order.product_name].revenue += revenue;
        productMap[order.product_name].profit += profit;
      });
      const topProducts = Object.entries(productMap)
        .sort((a, b) => b[1].revenue - a[1].revenue)
        .slice(0, 10);

      const lowStockItems = (stockItems.data || []).filter(i => i.current_quantity <= i.threshold);
      const totalPrepTasks = (prepItems.data || []).length;
      const completedTasks = (prepCompletions.data || []).filter(c => c.status === 'done').length;
      const completionRate = totalPrepTasks > 0 ? Math.round((completedTasks / totalPrepTasks) * 100) : 0;

      const templateType = workspace?.type;
      const templateName = templateType === 'food' ? 'Food Business' :
                           templateType === 'student' ? 'Student' :
                           templateType === 'tailor' ? 'Tailor' :
                           templateType === 'freelancer' ? 'Freelancer' :
                           templateType === 'household' ? 'Household' : workspace?.type;

      const currentDate = new Date().toLocaleString('en-NG', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });

      const logoHtml = LOGO_BASE64 ? `
        <img src="${LOGO_BASE64}" style="width: 60px; height: 60px; border-radius: 16px; margin: 0 auto 16px auto; display: block; object-fit: cover;" />
      ` : `
        <div style="width: 60px; height: 60px; background: white; border-radius: 16px; margin: 0 auto 16px auto; display: flex; align-items: center; justify-content: center; font-size: 32px; font-weight: 700; color: #E8642A;">R</div>
      `;

      const html = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>RunOps Report - ${workspace?.name}</title>
          <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body {
              font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
              background: #FFFBF8;
              padding: 40px;
              color: #1A1210;
              line-height: 1.5;
            }
            .container {
              max-width: 800px;
              margin: 0 auto;
              background: white;
              border-radius: 24px;
              overflow: hidden;
              box-shadow: 0 4px 20px rgba(0,0,0,0.08);
            }
            .header {
              background: linear-gradient(135deg, #E8642A 0%, #B84A15 100%);
              padding: 40px 32px;
              text-align: center;
              color: white;
            }
            .app-name {
              font-size: 28px;
              font-weight: 700;
              letter-spacing: -0.5px;
              margin-bottom: 8px;
            }
            .tagline {
              font-size: 14px;
              opacity: 0.9;
            }
            .workspace-name {
              font-size: 20px;
              font-weight: 600;
              margin-top: 16px;
              padding-top: 16px;
              border-top: 1px solid rgba(255,255,255,0.2);
            }
            .content { padding: 32px; }
            .section { margin-bottom: 32px; }
            .section-title {
              font-size: 18px;
              font-weight: 600;
              color: #E8642A;
              margin-bottom: 16px;
              padding-bottom: 8px;
              border-bottom: 2px solid #FFDBCC;
              display: inline-block;
            }
            .stats-grid {
              display: grid;
              grid-template-columns: repeat(3, 1fr);
              gap: 16px;
              margin-bottom: 24px;
            }
            .stat-card {
              background: #F6EFE9;
              border-radius: 16px;
              padding: 20px;
              text-align: center;
            }
            .stat-card.primary { background: #FFDBCC; }
            .stat-card.success { background: #E8F5E9; }
            .stat-label {
              font-size: 12px;
              text-transform: uppercase;
              letter-spacing: 0.5px;
              font-weight: 500;
              color: #6B5C55;
              margin-bottom: 8px;
            }
            .stat-value {
              font-size: 28px;
              font-weight: 700;
              color: #1A1210;
            }
            .stat-value.primary { color: #E8642A; }
            .stat-value.success { color: #2E7D32; }
            .stat-sub { font-size: 12px; color: #6B5C55; margin-top: 6px; }
            .table-wrapper { overflow-x: auto; margin-top: 16px; }
            table { width: 100%; border-collapse: collapse; font-size: 13px; }
            th {
              text-align: left;
              padding: 12px 8px;
              background: #F6EFE9;
              font-weight: 600;
              color: #1A1210;
            }
            td {
              padding: 10px 8px;
              border-bottom: 1px solid #E8DDD8;
              color: #6B5C55;
            }
            .product-name { font-weight: 500; color: #1A1210; }
            .profit-positive { color: #2E7D32; font-weight: 500; }
            .alert-box {
              background: #FFF3E0;
              border-left: 4px solid #E65100;
              padding: 16px;
              border-radius: 12px;
              margin-bottom: 24px;
            }
            .alert-title { font-weight: 600; color: #E65100; margin-bottom: 8px; }
            .alert-text { font-size: 13px; color: #6B5C55; }
            .footer {
              background: #F6EFE9;
              padding: 24px 32px;
              text-align: center;
              border-top: 1px solid #E8DDD8;
            }
            .footer-text { font-size: 11px; color: #A89990; }
            @media print {
              body { padding: 0; background: white; }
              .container { box-shadow: none; border-radius: 0; }
              .stat-card { break-inside: avoid; }
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              ${logoHtml}
              <div class="app-name">RunOps</div>
              <div class="tagline">Your daily operations, sorted.</div>
              <div class="workspace-name">${workspace?.name} · ${templateName}</div>
            </div>
            <div class="content">
              <div class="section">
                <div class="section-title">Report Details</div>
                <table style="width: auto;">
                  <tr><td style="padding-left: 0; border: none;"><strong>Exported:</strong> ${currentDate}</td></tr>
                  <tr><td style="padding-left: 0; border: none;"><strong>User:</strong> ${user?.email}</td></tr>
                  <tr><td style="padding-left: 0; border: none;"><strong>App Version:</strong> ${appVersion}</td></tr>
                </table>
              </div>
              <div class="section">
                <div class="section-title">Financial Summary</div>
                <div class="stats-grid">
                  <div class="stat-card primary">
                    <div class="stat-label">Total Revenue</div>
                    <div class="stat-value primary">₦${totalRevenue.toLocaleString()}</div>
                  </div>
                  <div class="stat-card success">
                    <div class="stat-label">Total Profit</div>
                    <div class="stat-value success">₦${totalProfit.toLocaleString()}</div>
                    <div class="stat-sub">Margin: ${profitMargin}%</div>
                  </div>
                  <div class="stat-card">
                    <div class="stat-label">Total Orders</div>
                    <div class="stat-value">${(orders.data || []).length}</div>
                  </div>
                </div>
              </div>
              <div class="section">
                <div class="section-title">Operations Summary</div>
                <div class="stats-grid">
                  <div class="stat-card">
                    <div class="stat-label">Prep Tasks</div>
                    <div class="stat-value">${totalPrepTasks}</div>
                  </div>
                  <div class="stat-card">
                    <div class="stat-label">Tasks Completed</div>
                    <div class="stat-value">${completedTasks}</div>
                  </div>
                  <div class="stat-card">
                    <div class="stat-label">Completion Rate</div>
                    <div class="stat-value">${completionRate}%</div>
                  </div>
                </div>
              </div>
              ${lowStockItems.length > 0 ? `
              <div class="alert-box">
                <div class="alert-title">⚠️ Low Stock Alert</div>
                <div class="alert-text">
                  ${lowStockItems.length} item(s) running low:
                  ${lowStockItems.map(i => `${i.name} (${i.current_quantity} ${i.unit} left)`).join(', ')}
                </div>
              </div>
              ` : ''}
              ${topProducts.length > 0 ? `
              <div class="section">
                <div class="section-title">Top Products</div>
                <div class="table-wrapper">
                  <table>
                    <thead><tr><th>Product</th><th>Qty Sold</th><th>Revenue</th><th>Profit</th></tr></thead>
                    <tbody>
                      ${topProducts.map(([name, data]) => `
                        <tr>
                          <td class="product-name">${name}</td>
                          <td>${data.quantity}</td>
                          <td>₦${data.revenue.toLocaleString()}</td>
                          <td class="profit-positive">₦${data.profit.toLocaleString()}</td>
                        </tr>
                      `).join('')}
                    </tbody>
                  </table>
                </div>
              </div>
              ` : ''}
              ${(customers.data || []).length > 0 ? `
              <div class="section">
                <div class="section-title">Top Customers</div>
                <div class="table-wrapper">
                  <table>
                    <thead><tr><th>Customer</th><th>Phone</th><th>Total Spent</th><th>Last Order</th></tr></thead>
                    <tbody>
                      ${(customers.data || []).slice(0, 10).map(customer => `
                        <tr>
                          <td>${customer.name}</td>
                          <td>${customer.phone || '—'}</td>
                          <td>₦${(customer.total_spent || 0).toLocaleString()}</td>
                          <td>${customer.last_order_date || '—'}</td>
                        </tr>
                      `).join('')}
                    </tbody>
                  </table>
                </div>
              </div>
              ` : ''}
            </div>
            <div class="footer">
              <div class="footer-text">
                RunOps — Your daily operations, sorted.<br>
                Exported from RunOps v${appVersion} | Data as of ${currentDate}<br>
                © ${new Date().getFullYear()} RunOps. All rights reserved.
              </div>
            </div>
          </div>
        </body>
        </html>
      `;

      const { uri } = await Print.printToFileAsync({ html });
      
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, {
          mimeType: 'application/pdf',
          dialogTitle: `RunOps Report - ${workspace?.name}`,
        });
      }
      
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (err) {
      console.error('PDF export error:', err);
      Alert.alert('Error', 'Failed to generate PDF');
    } finally {
      setExporting(false);
    }
  }

  async function exportToJSON() {
    setExporting(true);
    try {
      const [prepItems, stockItems, orders, prepCompletions, stockHistory, customers] = await Promise.all([
        supabase.from('prep_items').select('*').eq('workspace_id', workspace.id),
        supabase.from('stock_items').select('*').eq('workspace_id', workspace.id),
        supabase.from('orders').select('*').eq('workspace_id', workspace.id),
        supabase.from('prep_completions').select('*').eq('workspace_id', workspace.id),
        supabase.from('stock_history').select('*').eq('workspace_id', workspace.id),
        supabase.from('customers').select('*').eq('workspace_id', workspace.id),
      ]);

      const exportData = {
        exportedAt: new Date().toISOString(),
        appVersion,
        workspace: {
          id: workspace.id,
          name: workspace.name,
          type: workspace.type,
        },
        user: { email: user?.email },
        data: {
          prep_items: prepItems.data || [],
          stock_items: stockItems.data || [],
          orders: orders.data || [],
          prep_completions: prepCompletions.data || [],
          stock_history: stockHistory.data || [],
          customers: customers.data || [],
        },
      };

      const jsonString = JSON.stringify(exportData, null, 2);
      const fileName = `runops_export_${Date.now()}.json`;
      const file = new File(Paths.cache, fileName);
      await file.write(jsonString);

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(file.uri, {
          mimeType: 'application/json',
          dialogTitle: 'Export RunOps Data (JSON)',
        });
      }
      await file.delete();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (err) {
      console.error('JSON export error:', err);
      Alert.alert('Error', 'Failed to export data');
    } finally {
      setExporting(false);
    }
  }

  function handleExportData() {
    Alert.alert(
      'Export Data',
      'Choose export format:',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'PDF (Branded Report)', onPress: exportToPDF },
        { text: 'JSON (Raw Data Backup)', onPress: exportToJSON },
      ]
    );
  }

  function handleDeleteAllData() {
    Alert.alert(
      '⚠️ Delete All Data',
      'This will permanently delete ALL your data. This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete Everything',
          style: 'destructive',
          onPress: () => {
            Alert.alert(
              'Final Confirmation',
              'Type "DELETE" to confirm',
              [
                { text: 'Cancel', style: 'cancel' },
                { text: 'DELETE', style: 'destructive', onPress: performDelete },
              ]
            );
          },
        },
      ]
    );
  }

  async function performDelete() {
    setDeleting(true);
    try {
      await Promise.all([
        supabase.from('prep_items').delete().eq('workspace_id', workspace.id),
        supabase.from('stock_items').delete().eq('workspace_id', workspace.id),
        supabase.from('orders').delete().eq('workspace_id', workspace.id),
        supabase.from('prep_completions').delete().eq('workspace_id', workspace.id),
        supabase.from('stock_history').delete().eq('workspace_id', workspace.id),
        supabase.from('customers').delete().eq('workspace_id', workspace.id),
      ]);

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert('Success', 'All data has been deleted', [
        { text: 'OK', onPress: () => navigation.replace('Home') }
      ]);
    } catch (err) {
      Alert.alert('Error', 'Failed to delete data');
    } finally {
      setDeleting(false);
    }
  }

  function handlePrivacyPolicy() {
    Alert.alert(
      'Privacy Policy',
      'RunOps does not share your data with third parties. Your data is stored securely in Supabase and is only accessible by you.'
    );
  }

  function handleSendFeedback() {
    Alert.alert('Feedback', 'Please email us at: support@runops.com');
  }

  const templateName = workspace?.type === 'food' ? 'Food Business' :
                       workspace?.type === 'student' ? 'Student' :
                       workspace?.type === 'tailor' ? 'Tailor' :
                       workspace?.type === 'freelancer' ? 'Freelancer' :
                       workspace?.type === 'household' ? 'Household' : workspace?.type;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
        <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
          
          <View style={styles.header}>
            <Text style={[styles.title, { color: colors.textPrimary }]}>Settings</Text>
          </View>

          <View style={[styles.userCard, { backgroundColor: colors.surface }]}>
            <View style={[styles.userAvatar, { backgroundColor: colors.primaryLight }]}>
              <Text style={[styles.userAvatarText, { color: colors.primary }]}>{user?.email?.charAt(0).toUpperCase() || 'U'}</Text>
            </View>
            <View style={styles.userInfo}>
              <Text style={[styles.userEmail, { color: colors.textSecondary }]}>{user?.email}</Text>
              <Text style={[styles.userWorkspace, { color: colors.textPrimary }]}>{workspace?.name}</Text>
              <View style={[styles.userBadge, { backgroundColor: colors.primaryLight }]}>
                <Text style={[styles.userBadgeText, { color: colors.primary }]}>{templateName}</Text>
              </View>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.textTertiary }]}>Workspace</Text>
            <TouchableOpacity style={[styles.menuItem, { backgroundColor: colors.surface }]} onPress={() => setShowEditName(true)}>
              <Ionicons name="create-outline" size={22} color={colors.textPrimary} />
              <Text style={[styles.menuItemText, { color: colors.textPrimary }]}>Edit Workspace Name</Text>
              <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />
            </TouchableOpacity>
          </View>

          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.textTertiary }]}>Preferences</Text>
            <View style={[styles.menuItem, { backgroundColor: colors.surface }]}>
              <Ionicons name={isDarkMode ? 'moon' : 'sunny-outline'} size={22} color={colors.textPrimary} />
              <Text style={[styles.menuItemText, { color: colors.textPrimary }]}>Dark Mode</Text>
              <Switch
                value={isDarkMode}
                onValueChange={toggleTheme}
                trackColor={{ false: colors.outline, true: colors.primary }}
                thumbColor={colors.surface}
              />
            </View>
          </View>

          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.textTertiary }]}>Data</Text>
            <TouchableOpacity style={[styles.menuItem, { backgroundColor: colors.surface }]} onPress={handleExportData} disabled={exporting}>
              <Ionicons name="download-outline" size={22} color={colors.textPrimary} />
              <Text style={[styles.menuItemText, { color: colors.textPrimary }]}>{exporting ? 'Exporting...' : 'Export Data'}</Text>
              <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />
            </TouchableOpacity>
            <TouchableOpacity style={[styles.menuItem, { backgroundColor: colors.surface }]} onPress={handleDeleteAllData} disabled={deleting}>
              <Ionicons name="trash-outline" size={22} color={colors.danger} />
              <Text style={[styles.menuItemText, { color: colors.danger }]}>{deleting ? 'Deleting...' : 'Delete All Data'}</Text>
              <Ionicons name="chevron-forward" size={18} color={colors.danger} />
            </TouchableOpacity>
          </View>

          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.textTertiary }]}>About</Text>
            <View style={[styles.menuItem, { backgroundColor: colors.surface }]}>
              <Ionicons name="information-circle-outline" size={22} color={colors.textPrimary} />
              <Text style={[styles.menuItemText, { color: colors.textPrimary }]}>Version</Text>
              <Text style={[styles.menuItemValue, { color: colors.textTertiary }]}>{appVersion}</Text>
            </View>
            <TouchableOpacity style={[styles.menuItem, { backgroundColor: colors.surface }]} onPress={handlePrivacyPolicy}>
              <Ionicons name="document-text-outline" size={22} color={colors.textPrimary} />
              <Text style={[styles.menuItemText, { color: colors.textPrimary }]}>Privacy Policy</Text>
              <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />
            </TouchableOpacity>
            <TouchableOpacity style={[styles.menuItem, { backgroundColor: colors.surface }]} onPress={handleSendFeedback}>
              <Ionicons name="chatbubble-outline" size={22} color={colors.textPrimary} />
              <Text style={[styles.menuItemText, { color: colors.textPrimary }]}>Send Feedback</Text>
              <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />
            </TouchableOpacity>
          </View>

          <TouchableOpacity style={[styles.logoutBtn, { backgroundColor: colors.dangerContainer }]} onPress={handleLogout}>
            <Ionicons name="log-out-outline" size={22} color={colors.danger} />
            <Text style={[styles.logoutBtnText, { color: colors.danger }]}>Sign Out</Text>
          </TouchableOpacity>

          <Text style={[styles.footer, { color: colors.textTertiary }]}>RunOps — Your daily operations, sorted.</Text>
        </ScrollView>

        <Modal visible={showEditName} animationType="fade" transparent onRequestClose={() => setShowEditName(false)}>
          <View style={styles.modalOverlay}>
            <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
              <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>Edit Workspace Name</Text>
              <TextInput
                style={[styles.modalInput, { backgroundColor: colors.surfaceVariant, color: colors.textPrimary }]}
                value={newWorkspaceName}
                onChangeText={setNewWorkspaceName}
                placeholder="Workspace name"
                placeholderTextColor={colors.textTertiary}
                autoFocus
              />
              <View style={styles.modalButtons}>
                <TouchableOpacity style={[styles.modalCancel, { backgroundColor: colors.surfaceVariant }]} onPress={() => setShowEditName(false)}>
                  <Text style={[styles.modalCancelText, { color: colors.textSecondary }]}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.modalSave, { backgroundColor: colors.primary }]} onPress={handleEditWorkspaceName} disabled={saving}>
                  <Text style={[styles.modalSaveText, { color: colors.textOnPrimary }]}>{saving ? 'Saving...' : 'Save'}</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </SafeAreaView>
    </View>
  );
}

function makeStyles(colors) {
  return StyleSheet.create({
    safe: { flex: 1 },
    scroll: { flex: 1 },
    content: { paddingBottom: 40 },

    header: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 12 },
    title: { fontSize: 28, fontWeight: 'bold' },

    userCard: {
      flexDirection: 'row',
      alignItems: 'center',
      borderRadius: 16,
      padding: 16,
      marginHorizontal: 20,
      marginBottom: 24,
      elevation: 2,
      shadowColor: '#000',
      shadowOpacity: 0.05,
      shadowRadius: 8,
    },
    userAvatar: {
      width: 56,
      height: 56,
      borderRadius: 28,
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 14,
    },
    userAvatarText: { fontSize: 28, fontWeight: 'bold' },
    userInfo: { flex: 1 },
    userEmail: { fontSize: 14 },
    userWorkspace: { fontSize: 18, fontWeight: '600', marginTop: 2, marginBottom: 4 },
    userBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, alignSelf: 'flex-start' },
    userBadgeText: { fontSize: 11, fontWeight: '500', textTransform: 'uppercase' },

    section: { marginHorizontal: 20, marginBottom: 24 },
    sectionTitle: { fontSize: 12, fontWeight: '500', marginBottom: 12, textTransform: 'uppercase' },

    menuItem: {
      flexDirection: 'row',
      alignItems: 'center',
      borderRadius: 12,
      padding: 14,
      marginBottom: 8,
      gap: 12,
      elevation: 1,
      shadowColor: '#000',
      shadowOpacity: 0.03,
      shadowRadius: 4,
    },
    menuItemText: { fontSize: 16, flex: 1 },
    menuItemValue: { fontSize: 16 },

    logoutBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 10,
      borderRadius: 14,
      padding: 16,
      marginHorizontal: 20,
      marginTop: 16,
      marginBottom: 32,
    },
    logoutBtnText: { fontSize: 16, fontWeight: '600' },

    footer: { fontSize: 11, textAlign: 'center', marginTop: 20, marginBottom: 20 },

    modalOverlay: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: 'rgba(0,0,0,0.5)',
    },
    modalContent: {
      borderRadius: 16,
      padding: 20,
      width: '85%',
      maxWidth: 350,
    },
    modalTitle: { fontSize: 18, fontWeight: '600', marginBottom: 16, textAlign: 'center' },
    modalInput: { borderRadius: 12, padding: 12, fontSize: 16, marginBottom: 20 },
    modalButtons: { flexDirection: 'row', gap: 12 },
    modalCancel: { flex: 1, padding: 12, borderRadius: 10, alignItems: 'center' },
    modalCancelText: { fontSize: 16 },
    modalSave: { flex: 1, padding: 12, borderRadius: 10, alignItems: 'center' },
    modalSaveText: { fontSize: 16, fontWeight: '500' },
  });
}