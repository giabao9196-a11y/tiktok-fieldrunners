'use strict';

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('StoreBridge', {
  isDesktop: true,
  getEntitlements: () => ipcRenderer.invoke('store:get-entitlements'),
  purchaseAddon: (storeId) => ipcRenderer.invoke('store:purchase-addon', storeId),
  openStorePage: (storeId) => ipcRenderer.invoke('store:open-page', storeId)
});
