document.addEventListener('DOMContentLoaded', () => {
  // Update this single constant if your team uses 'admin.html' instead of 'admin-recipes.html'
  const ADMIN_LIST_PAGE = 'admin-recipes.html';

  const Store = window.AppStorage;
  if (!Store) {
    console.error('storage.js (window.AppStorage) must be loaded before add-edit-recipe.js.');
    return;
  }

  function getCurrentSession() {
    if (typeof window.getSession === 'function') return window.getSession();
    if (window.AppAuth && typeof window.AppAuth.getSession === 'function') {
      return window.AppAuth.getSession();
    }
    return null;
  }

  function guardAdmin() {
    if (typeof window.requireRole === 'function') {
      const allowed = window.requireRole('admin');
      if (allowed === false) return false;
    } else if (window.AppAuth && typeof window.AppAuth.requireRole === 'function') {
      const allowed = window.AppAuth.requireRole('admin');
      if (allowed === false) return false;
    }

    const session = getCurrentSession();
    if (!session) {
      window.location.href = 'login.html';
      return false;
    }
    if (session.role !== 'admin') {
      window.location.href = 'recipes.html';
      return false;
    }
    return true;
  }

  // 1. Page guard runs before revealing form content
  if (!guardAdmin()) {
    return;
  }

  const formMain = document.getElementById('formMain');
  const formCard = document.getElementById('formCard');
  const notFoundCard = document.getElementById('notFoundCard');
  const form = document.getElementById('recipe-form');

  const crumb = document.getElementById('crumb');
  const pageTitle = document.getElementById('pageTitle');
  const recipeIdGroup = document.getElementById('recipeIdGroup');
  const recipeIdInput = document.getElementById('recipeId');
  const recipeNameInput = document.getElementById('recipeName');
  const courseSelect = document.getElementById('course');
  const ingredientList = document.getElementById('ingredientList');
  const addIngredientBtn = document.getElementById('addIngredientBtn');
  const instructionsInput = document.getElementById('instructions');
  const submitBtn = document.getElementById('submitBtn');
  const deleteRecipeBtn = document.getElementById('deleteRecipeBtn');

  const deleteDialog = document.getElementById('deleteDialog');
  const deleteDialogTitle = document.getElementById('deleteDialogTitle');
  const deleteDialogDesc = document.getElementById('deleteDialogDesc');
  const cancelDeleteBtn = document.getElementById('cancelDeleteBtn');
  const confirmDeleteBtn = document.getElementById('confirmDeleteBtn');

  formMain.hidden = false;

  const params = new URLSearchParams(window.location.search);
  const rawId = params.get('id');
  const isEditMode = rawId !== null;
  let editingRecipe = null;

  function checkNotWhitespace(field, label) {
    if (typeof window.validateNotWhitespace === 'function') {
      return window.validateNotWhitespace(field, label);
    }
    if (field.value.length > 0 && field.value.trim() === '') {
      field.setCustomValidity(label + ' cannot contain only spaces.');
      return false;
    }
    field.setCustomValidity('');
    return true;
  }

  // ---------- Ingredient Row Management ----------

  function updateRowButtonsAndLabels() {
    const rows = ingredientList.querySelectorAll('.ingredient-row');
    const isSingleRow = rows.length <= 1;

    rows.forEach((row, index) => {
      const n = index + 1;
      const nameInput = row.querySelector('.ingredient-name');
      const qtyInput = row.querySelector('.ingredient-qty');
      const labels = row.querySelectorAll('label');
      const removeBtn = row.querySelector('.btn-remove');

      nameInput.id = 'ingName' + n;
      qtyInput.id = 'ingQty' + n;

      labels[0].setAttribute('for', 'ingName' + n);
      labels[0].textContent = 'Ingredient ' + n + ' name';
      labels[1].setAttribute('for', 'ingQty' + n);
      labels[1].textContent = 'Ingredient ' + n + ' quantity';

      removeBtn.setAttribute('aria-label', 'Remove ingredient ' + n);
      removeBtn.disabled = isSingleRow;
    });
  }

  function createIngredientRow(nameValue, qtyValue) {
    const row = document.createElement('div');
    row.className = 'ingredient-row';

    const nameGroup = document.createElement('div');
    nameGroup.className = 'form-group';
    const nameLabel = document.createElement('label');
    nameLabel.className = 'sr-only';
    const nameInput = document.createElement('input');
    nameInput.type = 'text';
    nameInput.name = 'ingredient_name[]';
    nameInput.className = 'ingredient-name';
    nameInput.placeholder = 'e.g. Penne pasta';
    nameInput.required = true;
    nameInput.minLength = 2;
    nameInput.maxLength = 40;
    if (typeof nameValue === 'string') {
      nameInput.value = nameValue;
    }
    nameGroup.appendChild(nameLabel);
    nameGroup.appendChild(nameInput);

    const qtyGroup = document.createElement('div');
    qtyGroup.className = 'form-group';
    const qtyLabel = document.createElement('label');
    qtyLabel.className = 'sr-only';
    const qtyInput = document.createElement('input');
    qtyInput.type = 'text';
    qtyInput.name = 'ingredient_qty[]';
    qtyInput.className = 'ingredient-qty';
    qtyInput.placeholder = 'e.g. 250 g';
    qtyInput.required = true;
    if (typeof qtyValue === 'string') {
      qtyInput.value = qtyValue;
    }
    qtyGroup.appendChild(qtyLabel);
    qtyGroup.appendChild(qtyInput);

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'btn-remove';
    removeBtn.textContent = '✕';

    removeBtn.addEventListener('click', () => {
      if (ingredientList.querySelectorAll('.ingredient-row').length <= 1) {
        return;
      }
      row.remove();
      updateRowButtonsAndLabels();
      validateIngredients();
    });

    nameInput.addEventListener('input', validateIngredients);
    nameInput.addEventListener('change', validateIngredients);
    qtyInput.addEventListener('input', () => checkNotWhitespace(qtyInput, 'Quantity'));
    qtyInput.addEventListener('change', () => checkNotWhitespace(qtyInput, 'Quantity'));

    row.appendChild(nameGroup);
    row.appendChild(qtyGroup);
    row.appendChild(removeBtn);

    ingredientList.appendChild(row);
    updateRowButtonsAndLabels();
    return nameInput;
  }

  // ---------- JavaScript Validation Layer ----------

  function validateRecipeName() {
    if (!checkNotWhitespace(recipeNameInput, 'Recipe name')) {
      return false;
    }

    const trimmedLower = recipeNameInput.value.trim().toLowerCase();
    if (!trimmedLower) {
      recipeNameInput.setCustomValidity('');
      return true;
    }

    const duplicate = Store.getAll('recipes').find((r) => {
      if (editingRecipe && Number(r.id) === Number(editingRecipe.id)) {
        return false;
      }
      return r.name.trim().toLowerCase() === trimmedLower;
    });

    if (duplicate) {
      recipeNameInput.setCustomValidity('A recipe with this name already exists.');
      return false;
    }

    recipeNameInput.setCustomValidity('');
    return true;
  }

  function validateIngredients() {
    const nameInputs = Array.from(ingredientList.querySelectorAll('.ingredient-name'));
    const qtyInputs = Array.from(ingredientList.querySelectorAll('.ingredient-qty'));
    let allValid = true;

    const counts = new Map();
    nameInputs.forEach((input) => {
      const key = input.value.trim().toLowerCase();
      if (key) {
        counts.set(key, (counts.get(key) || 0) + 1);
      }
    });

    nameInputs.forEach((input) => {
      if (!checkNotWhitespace(input, 'Ingredient name')) {
        allValid = false;
        return;
      }
      const key = input.value.trim().toLowerCase();
      if (key && counts.get(key) > 1) {
        input.setCustomValidity('Duplicate ingredient: each ingredient can only appear once in a recipe.');
        allValid = false;
      } else {
        input.setCustomValidity('');
      }
    });

    qtyInputs.forEach((input) => {
      if (!checkNotWhitespace(input, 'Quantity')) {
        allValid = false;
      }
    });

    return allValid;
  }

  function validateInstructions() {
    return checkNotWhitespace(instructionsInput, 'Description / instructions');
  }

  function runAllCustomValidations() {
    const v1 = validateRecipeName();
    const v2 = validateIngredients();
    const v3 = validateInstructions();
    return v1 && v2 && v3;
  }

  recipeNameInput.addEventListener('input', validateRecipeName);
  recipeNameInput.addEventListener('change', validateRecipeName);
  instructionsInput.addEventListener('input', validateInstructions);
  instructionsInput.addEventListener('change', validateInstructions);

  addIngredientBtn.addEventListener('click', () => {
    const newInput = createIngredientRow('', '');
    newInput.focus();
  });

  // ---------- Initialize Add vs Edit Mode ----------

  if (isEditMode) {
    const numericId = Number(rawId);
    editingRecipe = Number.isNaN(numericId) ? null : Store.getById('recipes', numericId);

    if (!editingRecipe) {
      document.title = 'Recipe Not Found | RecipeFinder Admin';
      crumb.textContent = 'Recipe Not Found';
      formCard.hidden = true;
      notFoundCard.hidden = false;
      return;
    }

    document.title = 'Edit Recipe | RecipeFinder Admin';
    crumb.textContent = 'Edit Recipe';
    pageTitle.textContent = 'Edit Recipe';
    submitBtn.textContent = 'Save Changes';

    recipeIdGroup.hidden = false;
    recipeIdInput.value = '#' + editingRecipe.id;
    recipeNameInput.value = editingRecipe.name;
    courseSelect.value = editingRecipe.course;
    instructionsInput.value = editingRecipe.description;

    const existingIngredients = Array.isArray(editingRecipe.ingredients)
      ? editingRecipe.ingredients
      : [];

    if (existingIngredients.length > 0) {
      existingIngredients.forEach((item) => createIngredientRow(item.name, item.quantity));
    } else {
      createIngredientRow('', '');
    }

    deleteRecipeBtn.hidden = false;
  } else {
    createIngredientRow('', '');
  }

  // ---------- Form Submit (Insert or Update) ----------

  form.addEventListener('submit', (event) => {
    event.preventDefault();

    runAllCustomValidations();
    if (!form.reportValidity()) {
      return;
    }

    const session = getCurrentSession();
    if (!session || session.role !== 'admin') {
      window.location.href = 'login.html';
      return;
    }

    const ingredients = Array.from(ingredientList.querySelectorAll('.ingredient-row')).map((row) => ({
      name: row.querySelector('.ingredient-name').value.trim(),
      quantity: row.querySelector('.ingredient-qty').value.trim()
    }));

    const payload = {
      name: recipeNameInput.value.trim(),
      course: courseSelect.value,
      ingredients: ingredients,
      description: instructionsInput.value.trim()
    };

    if (isEditMode && editingRecipe) {
      // Update in place: id and createdBy never change
      Store.update('recipes', editingRecipe.id, payload);
      window.location.href = ADMIN_LIST_PAGE + '?msg=updated';
    } else {
      Store.insert('recipes', {
        ...payload,
        createdBy: session.id
      });
      window.location.href = ADMIN_LIST_PAGE + '?msg=created';
    }
  });

  // ---------- Delete from Edit Mode ----------

  deleteRecipeBtn.addEventListener('click', () => {
    if (!editingRecipe) return;
    deleteDialogTitle.textContent = 'Delete the recipe "' + editingRecipe.name + '"?';
    deleteDialogDesc.textContent =
      'This recipe will be removed permanently from the catalogue and from every user\'s favorites. This action cannot be undone.';
    deleteDialog.showModal();
  });

  cancelDeleteBtn.addEventListener('click', () => {
    deleteDialog.close();
  });

  confirmDeleteBtn.addEventListener('click', () => {
    const session = getCurrentSession();
    if (!session || session.role !== 'admin') {
      window.location.href = 'login.html';
      return;
    }
    if (!editingRecipe) return;

    Store.remove('recipes', editingRecipe.id);
    const relatedFavorites = Store.find(
      'favorites',
      (fav) => Number(fav.recipeId) === Number(editingRecipe.id)
    );
    relatedFavorites.forEach((fav) => Store.remove('favorites', fav.id));

    deleteDialog.close();
    window.location.href = ADMIN_LIST_PAGE + '?msg=deleted';
  });
});
