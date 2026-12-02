document.addEventListener('DOMContentLoaded', () => {
  const Store = window.AppStorage;
  if (!Store) {
    console.error('storage.js (window.AppStorage) must be loaded before admin.js.');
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

  // 1. Page guard runs before revealing page content
  if (!guardAdmin()) {
    return;
  }

  const adminMain = document.getElementById('adminMain');
  const tableWrap = document.getElementById('recipeTableWrap');
  const tableBody = document.getElementById('adminRecipeBody');
  const emptyState = document.getElementById('adminEmptyState');
  const countText = document.getElementById('recipeCountText');
  const statusAlert = document.getElementById('statusAlert');

  const deleteDialog = document.getElementById('deleteDialog');
  const deleteDialogTitle = document.getElementById('deleteDialogTitle');
  const deleteDialogDesc = document.getElementById('deleteDialogDesc');
  const cancelDeleteBtn = document.getElementById('cancelDeleteBtn');
  const confirmDeleteBtn = document.getElementById('confirmDeleteBtn');

  let pendingDeleteId = null;

  adminMain.hidden = false;

  function showAlert(message) {
    statusAlert.textContent = message;
    statusAlert.hidden = false;
  }

  function checkRedirectMessage() {
    const params = new URLSearchParams(window.location.search);
    const msg = params.get('msg');
    if (!msg) return;

    const messages = {
      created: 'Recipe added successfully to the catalogue.',
      updated: 'Recipe updated successfully.',
      deleted: 'Recipe deleted from the catalogue and removed from all user favorites.'
    };

    if (messages[msg]) {
      showAlert(messages[msg]);
      window.history.replaceState({}, '', window.location.pathname);
    }
  }

  function getCourseTagClass(course) {
    if (course === 'Appetizer') return 'tag-appetizer';
    if (course === 'Dessert') return 'tag-dessert';
    return 'tag-main';
  }

  function getCreatorUsername(createdById) {
    const creator = Store.getById('users', Number(createdById));
    return creator ? creator.username : 'Admin #' + createdById;
  }

  function renderRecipes() {
    const recipes = Store.getAll('recipes');
    tableBody.textContent = '';

    countText.textContent =
      recipes.length === 1
        ? '1 recipe in catalogue'
        : recipes.length + ' recipes in catalogue';

    if (recipes.length === 0) {
      tableWrap.hidden = true;
      emptyState.hidden = false;
      return;
    }

    tableWrap.hidden = false;
    emptyState.hidden = true;

    recipes.forEach((recipe) => {
      const tr = document.createElement('tr');

      const tdId = document.createElement('td');
      tdId.textContent = '#' + recipe.id;
      tr.appendChild(tdId);

      const tdName = document.createElement('td');
      tdName.className = 'recipe-name-cell';
      tdName.textContent = recipe.name;
      tr.appendChild(tdName);

      const tdCourse = document.createElement('td');
      const badge = document.createElement('span');
      badge.className = 'admin-tag ' + getCourseTagClass(recipe.course);
      badge.textContent = recipe.course;
      tdCourse.appendChild(badge);
      tr.appendChild(tdCourse);

      const tdIngredients = document.createElement('td');
      const list = Array.isArray(recipe.ingredients) ? recipe.ingredients : [];
      const previewNames = list
        .slice(0, 3)
        .map((item) => item.name)
        .join(', ');
      tdIngredients.textContent =
        list.length > 3
          ? list.length + ' items (' + previewNames + ', ...)'
          : list.length + ' item' + (list.length === 1 ? '' : 's') + (previewNames ? ' (' + previewNames + ')' : '');
      tr.appendChild(tdIngredients);

      const tdCreator = document.createElement('td');
      tdCreator.textContent = getCreatorUsername(recipe.createdBy);
      tr.appendChild(tdCreator);

      const tdActions = document.createElement('td');
      tdActions.className = 'table-actions';

      const editLink = document.createElement('a');
      editLink.className = 'btn btn-outline btn-sm';
      editLink.href = 'add-edit-recipe.html?id=' + encodeURIComponent(recipe.id);
      editLink.textContent = 'Edit';

      const deleteBtn = document.createElement('button');
      deleteBtn.type = 'button';
      deleteBtn.className = 'btn btn-danger btn-sm';
      deleteBtn.textContent = 'Delete';
      deleteBtn.addEventListener('click', () => openDeleteDialog(recipe));

      tdActions.appendChild(editLink);
      tdActions.appendChild(deleteBtn);
      tr.appendChild(tdActions);

      tableBody.appendChild(tr);
    });
  }

  function openDeleteDialog(recipe) {
    pendingDeleteId = Number(recipe.id);
    deleteDialogTitle.textContent = 'Delete the recipe "' + recipe.name + '"?';
    deleteDialogDesc.textContent =
      'This recipe will be removed permanently from the catalogue and from every user\'s favorites. This action cannot be undone.';
    deleteDialog.showModal();
  }

  function executeDelete(recipeId) {
    // Re-verify admin permission inside delete handler
    const session = getCurrentSession();
    if (!session || session.role !== 'admin') {
      window.location.href = 'login.html';
      return;
    }

    const recipe = Store.getById('recipes', recipeId);
    if (!recipe) {
      deleteDialog.close();
      renderRecipes();
      return;
    }

    // 1. Delete recipe from catalogue
    Store.remove('recipes', recipeId);

    // 2. Cascade delete: remove this recipe from every user's favorites
    const relatedFavorites = Store.find(
      'favorites',
      (fav) => Number(fav.recipeId) === Number(recipeId)
    );
    relatedFavorites.forEach((fav) => Store.remove('favorites', fav.id));

    pendingDeleteId = null;
    deleteDialog.close();
    renderRecipes();
    showAlert('Recipe "' + recipe.name + '" was permanently deleted from the catalogue and all user favorites.');
  }

  cancelDeleteBtn.addEventListener('click', () => {
    pendingDeleteId = null;
    deleteDialog.close();
  });

  confirmDeleteBtn.addEventListener('click', () => {
    if (pendingDeleteId !== null) {
      executeDelete(pendingDeleteId);
    }
  });

  checkRedirectMessage();
  renderRecipes();
});
