const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');

const dataPath = path.join(__dirname, 'data', 'mealplans.json');

function ensureDataFile() {
  try {
    fs.mkdirSync(path.dirname(dataPath), { recursive: true });
    if (!fs.existsSync(dataPath)) fs.writeFileSync(dataPath, '[]', 'utf-8');
  } catch (e) {
    console.error('Error ensuring data file', e);
  }
}

function loadMealPlans() {
  ensureDataFile();
  try {
    const raw = fs.readFileSync(dataPath, 'utf-8');
    return JSON.parse(raw || '[]');
  } catch (e) {
    console.error('Error reading mealplans.json', e);
    return [];
  }
}

function saveMealPlans(plans) {
  ensureDataFile();
  try {
    fs.writeFileSync(dataPath, JSON.stringify(plans, null, 2), 'utf-8');
  } catch (e) {
    console.error('Error writing mealplans.json', e);
  }
}

let mainWindow;
let itineraryWindow;
let updateWindow;

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1000,
    height: 760,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
    },
  });
  mainWindow.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  mainWindow.on('closed', () => (mainWindow = null));
}

app.whenReady().then(createMainWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createMainWindow();
});

/* ---------- Navigation: open itinerary (page 2) ---------- */
ipcMain.on('open-itinerary', (event, meal) => {
  if (itineraryWindow) {
    itineraryWindow.focus();
    itineraryWindow.webContents.send('meal-selected', meal);
    return;
  }

  itineraryWindow = new BrowserWindow({
    width: 900,
    height: 700,
    parent: mainWindow,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
    },
  });
  itineraryWindow.loadFile(path.join(__dirname, 'renderer', 'itinerary.html'));
  itineraryWindow.on('closed', () => (itineraryWindow = null));
  itineraryWindow.webContents.once('did-finish-load', () => {
    itineraryWindow.webContents.send('meal-selected', meal);
  });
});

/* ---------- Navigation: open update (page 3) ---------- */
ipcMain.on('open-update', (event, meal) => {
  if (updateWindow) {
    updateWindow.focus();
    updateWindow.webContents.send('meal-selected', meal);
    return;
  }

  updateWindow = new BrowserWindow({
    width: 900,
    height: 700,
    parent: mainWindow,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
    },
  });
  updateWindow.loadFile(path.join(__dirname, 'renderer', 'update.html'));
  updateWindow.on('closed', () => (updateWindow = null));
  updateWindow.webContents.once('did-finish-load', () => {
    updateWindow.webContents.send('meal-selected', meal);
  });
});

/* ---------- CRUD Handlers ---------- */

// Save (Create)
ipcMain.on('save-meal-plan', (event, plan) => {
  const plans = loadMealPlans();
  plans.push(plan);
  saveMealPlans(plans);
  console.log('Saved plan:', plan);
});

// Read
ipcMain.on('read-meal-plan', (event, meal) => {
  const plans = loadMealPlans();
  const found = plans.find(p => p.meal.toLowerCase() === (meal || '').toLowerCase());
  event.sender.send('meal-plan-data', found || null);
});

// Update
ipcMain.on('update-meal-plan', (event, updatedPlan) => {
  const plans = loadMealPlans();
  const idx = plans.findIndex(p => p.meal.toLowerCase() === (updatedPlan.meal || '').toLowerCase());
  if (idx !== -1) {
    plans[idx] = updatedPlan;
    saveMealPlans(plans);
    console.log('Updated plan:', updatedPlan);
  } else {
    console.warn('Update failed: no matching plan found for', updatedPlan.meal);
  }
});

// Delete
ipcMain.on('delete-meal-plan', (event, meal) => {
  const plans = loadMealPlans();
  const filtered = plans.filter(p => p.meal.toLowerCase() !== (meal || '').toLowerCase());
  if (filtered.length !== plans.length) {
    saveMealPlans(filtered);
    event.sender.send('delete-success', meal);
    console.log('Deleted plan for', meal);
  } else {
    event.sender.send('delete-success', null);
    console.warn('Delete: nothing deleted for', meal);
  }
});

// Get all
ipcMain.handle('get-meal-plans', () => loadMealPlans());
