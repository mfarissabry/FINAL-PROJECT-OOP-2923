const { ipcRenderer } = require('electron');

let selectedMeal = '';

ipcRenderer.on('meal-selected', (event, meal) => {
  selectedMeal = meal;
  document.getElementById('title').textContent = `Create Meal Plan for ${meal}`;
  document.getElementById('mealInput').value = meal;
});

document.getElementById('saveBtn').addEventListener('click', () => {
  const meal = document.getElementById('mealInput').value.trim();
  const date = document.getElementById('dateInput').value;
  const plan = document.getElementById('planInput').value.trim();

  if (!meal || !date || !plan) return alert('Please fill all fields.');

  ipcRenderer.send('save-meal-plan', { meal, date, plan });
  alert('✅ Meal plan saved successfully!');
});

document.getElementById('manageBtn').addEventListener('click', () => {
  if (!selectedMeal) return alert('No meal selected to manage.');
  ipcRenderer.send('open-update', selectedMeal);
});
