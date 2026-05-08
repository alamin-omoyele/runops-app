// FILE: src/services/offlineService.js

import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import { supabase } from '../lib/supabase';

const OFFLINE_QUEUE_KEY = '@offline_queue';
const CACHE_PREFIX = '@cache_';

// Queue an action for later sync
export async function queueAction(action) {
  try {
    const queue = await getQueue();
    queue.push({
      ...action,
      id: Date.now().toString(),
      timestamp: new Date().toISOString(),
    });
    await AsyncStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(queue));
    console.log('Action queued:', action.type);
    return true;
  } catch (error) {
    console.error('Queue error:', error);
    return false;
  }
}

// Get all queued actions
export async function getQueue() {
  try {
    const queue = await AsyncStorage.getItem(OFFLINE_QUEUE_KEY);
    return queue ? JSON.parse(queue) : [];
  } catch (error) {
    console.error('Get queue error:', error);
    return [];
  }
}

// Remove single action from queue
async function removeFromQueue(actionId) {
  const queue = await getQueue();
  const filtered = queue.filter(a => a.id !== actionId);
  await AsyncStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(filtered));
}

// Cache data locally
export async function cacheData(key, data) {
  try {
    await AsyncStorage.setItem(`${CACHE_PREFIX}${key}`, JSON.stringify({
      data,
      timestamp: new Date().toISOString(),
    }));
  } catch (error) {
    console.error('Cache error:', error);
  }
}

// Get cached data
export async function getCachedData(key) {
  try {
    const cached = await AsyncStorage.getItem(`${CACHE_PREFIX}${key}`);
    return cached ? JSON.parse(cached).data : null;
  } catch (error) {
    console.error('Get cache error:', error);
    return null;
  }
}

// Check connection status
export async function isOnline() {
  const netInfo = await NetInfo.fetch();
  return netInfo.isConnected && netInfo.isInternetReachable;
}

// Sync all queued actions to Supabase
export async function syncQueue() {
  const connected = await isOnline();
  if (!connected) return false;

  const queue = await getQueue();
  if (queue.length === 0) return true;

  console.log(`Syncing ${queue.length} actions...`);

  for (const action of queue) {
    try {
      await executeAction(action);
      await removeFromQueue(action.id);
      console.log(`Synced: ${action.type}`);
    } catch (error) {
      console.error('Sync failed for action:', action.type, error);
    }
  }

  return true;
}

// Execute a single action
async function executeAction(action) {
  switch (action.type) {
    // ===== PREP ACTIONS =====
    case 'MARK_PREP_COMPLETION':
      await supabase.from('prep_completions').upsert(action.data, {
        onConflict: 'prep_item_id,date'
      });
      break;
    case 'ADD_PREP_ITEM':
      await supabase.from('prep_items').insert(action.data);
      break;
    case 'UPDATE_PREP_ITEM':
      await supabase.from('prep_items').update(action.data).eq('id', action.itemId);
      break;
    case 'DELETE_PREP_ITEM':
      await supabase.from('prep_items').delete().eq('id', action.itemId);
      break;

    // ===== STOCK ACTIONS =====
    case 'ADD_STOCK_ITEM':
      await supabase.from('stock_items').insert(action.data);
      break;
    case 'UPDATE_STOCK_QUANTITY':
      await supabase.from('stock_items').update({ current_quantity: action.quantity }).eq('id', action.itemId);
      if (action.history) {
        await supabase.from('stock_history').insert(action.history);
      }
      break;
    case 'DELETE_STOCK_ITEM':
      await supabase.from('stock_items').delete().eq('id', action.itemId);
      break;

    // ===== ORDER ACTIONS =====
    case 'ADD_ORDER':
      await supabase.from('orders').insert(action.data);
      break;
    case 'ADD_PRODUCT':
      await supabase.from('workspaces').update({ order_products: action.products }).eq('id', action.workspaceId);
      break;
    case 'DELETE_PRODUCT':
      await supabase.from('workspaces').update({ order_products: action.products }).eq('id', action.workspaceId);
      break;

    default:
      console.warn('Unknown action type:', action.type);
  }
}

// Load data with offline fallback
export async function loadWithOffline(queryKey, fetchFunction) {
  const online = await isOnline();
  
  if (online) {
    try {
      const data = await fetchFunction();
      await cacheData(queryKey, data);
      return data;
    } catch (error) {
      console.error('Fetch error, using cache:', error);
      return await getCachedData(queryKey);
    }
  } else {
    console.log('Offline, using cached data for:', queryKey);
    return await getCachedData(queryKey);
  }
}

// Listen for connection changes and sync
export function setupOfflineSync(callback) {
  return NetInfo.addEventListener(state => {
    if (state.isConnected && state.isInternetReachable) {
      console.log('Back online, syncing...');
      syncQueue().then(() => {
        if (callback) callback();
      });
    }
  });
}