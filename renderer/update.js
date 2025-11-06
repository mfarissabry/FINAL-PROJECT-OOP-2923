const { ipcRenderer } = require('electron');

let selectedMeal = '';

ipcRenderer.on('meal-selected', (event, meal) => {
  selectedMeal = meal;
  document.getElementById('mealInput').value = meal;
  document.getElementById('title').textContent = `Update Meal Plan for ${meal}`;
});

document.getElementById('readBtn').addEventListener('click', () => {
  const meal = document.getElementById('mealInput').value.trim();
  if (!meal) return alert('No meal selected.');
  ipcRenderer.send('read-meal-plan', meal);
});

ipcRenderer.on('meal-plan-data', (event, mealPlan) => {
  if (!mealPlan) return alert('No meal plan found for this meal.');
  document.getElementById('dateInput').value = mealPlan.date;
  document.getElementById('planInput').value = mealPlan.plan;
  document.getElementById('result').innerHTML = `<p>Loaded plan for ${mealPlan.meal}</p>`;
});

document.getElementById('updateBtn').addEventListener('click', () => {
  const meal = document.getElementById('mealInput').value.trim();
  const date = document.getElementById('dateInput').value;
  const plan = document.getElementById('planInput').value.trim();

  if (!meal || !date || !plan) return alert('Please fill all fields before updating.');

  ipcRenderer.send('update-meal-plan', { meal, date, plan });
  alert('✏️ Meal plan updated successfully!');
});

document.getElementById('deleteBtn').addEventListener('click', () => {
  const meal = document.getElementById('mealInput').value.trim();
  if (!meal) return alert('No meal selected.');
  if (confirm(`Delete meal plan for ${meal}?`)) ipcRenderer.send('delete-meal-plan', meal);
});

ipcRenderer.on('delete-success', (event, meal) => {
  if (!meal) return alert('Nothing was deleted.');
  alert(`🗑️ Meal plan for ${meal} deleted.`);
  document.getElementById('dateInput').value = '';
  document.getElementById('planInput').value = '';
  document.getElementById('result').innerHTML = '';
});
