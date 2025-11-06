const { ipcRenderer } = require('electron');

const searchBtn = document.getElementById('searchBtn');
const resultDiv = document.getElementById('result');
const ingredientInput = document.getElementById('ingredientInput');

const API_KEY = '6d1baeec659148d1a9c9eb16fe9131d0';

function createMealCard(meal) {
  const div = document.createElement('div');
  div.className = 'meal-card';

  div.innerHTML = `
    <img src="${meal.image}" alt="${meal.title}" />
    <h3>${meal.title}</h3>
    <p class="meta"><strong>Used:</strong> ${meal.usedIngredientCount} | <strong>Missing:</strong> ${meal.missedIngredientCount}</p>
    <div class="card-actions">
      <button class="selectBtn">Select</button>
      <button class="detailsBtn">Details</button>
    </div>
  `;

  div.querySelector('.selectBtn').addEventListener('click', () => {
    ipcRenderer.send('open-itinerary', meal.title);
  });

  div.querySelector('.detailsBtn').addEventListener('click', async () => {
    if (!meal.id) return alert('No recipe ID to fetch details.');

    try {
      resultDiv.classList.add('loading');
      const resp = await fetch(`https://api.spoonacular.com/recipes/${meal.id}/information?apiKey=${API_KEY}`);
      const details = await resp.json();

      const detailsHtml = `
        <div class="details">
          <h4>Ingredients</h4>
          <ul>${details.extendedIngredients ? details.extendedIngredients.map(i => `<li>${i.original}</li>`).join('') : '<li>No ingredient data</li>'}</ul>
          <h4>Instructions</h4>
          <div class="instructions">${details.instructions || 'No instructions available.'}</div>
        </div>
      `;

      const existing = div.querySelector('.details');
      if (existing) existing.remove();
      div.insertAdjacentHTML('beforeend', detailsHtml);
    } catch (err) {
      console.error(err);
      alert('Unable to fetch full details. Check API quota or connection.');
    } finally {
      resultDiv.classList.remove('loading');
    }
  });

  return div;
}

searchBtn.addEventListener('click', async () => {
  const ingredient = ingredientInput.value.trim();
  if (!ingredient) return alert('Please enter an ingredient.');

  resultDiv.innerHTML = '<p class="small-note">Searching...</p>';

  const url = `https://api.spoonacular.com/recipes/findByIngredients?apiKey=${API_KEY}&ingredients=${encodeURIComponent(ingredient)}`;

  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();

    if (data?.status === 'failure') {
      resultDiv.innerHTML = `<p class="error">API error: ${data.message} (code ${data.code}).</p>`;
      return;
    }

    if (!Array.isArray(data) || data.length === 0) {
      resultDiv.innerHTML = '<p class="small-note">No recipes found for that ingredient.</p>';
      return;
    }

    resultDiv.innerHTML = '';
    data.forEach(item => {
      const meal = {
        id: item.id,
        title: item.title || 'Recipe',
        image: item.image,
        usedIngredientCount: item.usedIngredientCount || 0,
        missedIngredientCount: item.missedIngredientCount || 0,
      };
      resultDiv.appendChild(createMealCard(meal));
    });
  } catch (err) {
    console.error(err);
    resultDiv.innerHTML = '<p class="error">Error fetching recipes. Check your API key and quota.</p>';
  }
});
