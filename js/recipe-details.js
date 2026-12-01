document.addEventListener('DOMContentLoaded', () => {
    // page guard: guests go to login, admins go to their own page
    let currentUser = null;
    if (typeof getSession === 'function') {
        currentUser = getSession();
        if (!currentUser) {
            window.location.href = 'login.html';
            return;
        }
        if (currentUser.role !== 'user') {
            window.location.href = 'admin-recipes.html';
            return;
        }
    }

    const pageContent = document.getElementById('pageContent');
    const notFoundBox = document.getElementById('notFoundBox');
    const article = document.getElementById('recipeArticle');
    const courseTag = document.getElementById('recipeCourse');
    const nameText = document.getElementById('recipeName');
    const metaText = document.getElementById('recipeMeta');
    const descriptionText = document.getElementById('recipeDescription');
    const ingredientList = document.getElementById('ingredientList');
    const favoriteBtn = document.getElementById('favoriteBtn');
    const favStatus = document.getElementById('favStatus');

    const courseClasses = {
        'Appetizer': 'tag-appetizer',
        'Main Course': 'tag-main',
        'Dessert': 'tag-dessert'
    };

    // the user id always comes from the session, never from the page or the URL
    const userId = currentUser ? Number(currentUser.id) : null;

    // read the id from the URL: recipe-details.html?id=4
    const params = new URLSearchParams(window.location.search);
    const recipe = AppStorage.getById('recipes', params.get('id'));

    pageContent.hidden = false;

    if (!recipe) {
        notFoundBox.hidden = false;
        return;
    }

    // This user's favorite rows for this recipe "empty array if none"
    function getMyFavorites() {
        return AppStorage.find('favorites', f =>
            Number(f.userId) === userId && Number(f.recipeId) === recipe.id
        );
    }

    function updateFavoriteButton() {
        const saved = getMyFavorites().length > 0;
        favoriteBtn.textContent = saved ? 'Remove from Favorites' : '♥ Add to Favorites';
        favoriteBtn.className = saved ? 'btn btn-outline' : 'btn btn-orange';
    }

    function toggleFavorite() {
        // the recipe may have been deleted by an admin in the meantime
        if (!AppStorage.getById('recipes', recipe.id)) {
            article.hidden = true;
            notFoundBox.hidden = false;
            return;
        }

        const existing = getMyFavorites();
        if (existing.length > 0) {
            existing.forEach(f => AppStorage.remove('favorites', f.id));
            favStatus.textContent = 'Removed from your favorites.';
        } else {
            AppStorage.insert('favorites', { userId: userId, recipeId: recipe.id });
            favStatus.textContent = 'Added to your favorites.';
        }
        updateFavoriteButton();
    }

    //show the recipe
    courseTag.textContent = recipe.course;
    courseTag.className = 'tag ' + (courseClasses[recipe.course] || '');
    nameText.textContent = recipe.name;
    metaText.textContent = 'Recipe ID: ' + recipe.id + ' • Course: ' + recipe.course;
    descriptionText.textContent = recipe.description;

    recipe.ingredients.forEach(item => {
        const li = document.createElement('li');
        const name = document.createElement('span');
        const quantity = document.createElement('strong');
        name.textContent = item.name;
        quantity.textContent = item.quantity;
        li.append(name, ' ', quantity);
        ingredientList.appendChild(li);
    });

    article.hidden = false;

    // favorite button
    if (userId === null) {
        favoriteBtn.hidden = true;
    } else {
        updateFavoriteButton();
        favoriteBtn.addEventListener('click', toggleFavorite);
    }
});
