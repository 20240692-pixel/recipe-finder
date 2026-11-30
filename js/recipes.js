/* =====================================================
   recipes.js: Recipe browse and search page (users only)
   Uses: AppStorage (js/storage.js) and the session helpers (js/auth.js).
   ===================================================== */

(function () {
    "use strict";

    var COURSE_TAG = {
        "Appetizer": "tag-appetizer",
        "Main Course": "tag-main",
        "Dessert": "tag-dessert"
    };
    var COURSE_ICON = {
        "Appetizer": "🥗",
        "Main Course": "🍝",
        "Dessert": "🍰"
    };
    var INGREDIENTS_SHOWN = 3;
    var DESCRIPTION_MAX = 110;

    var content = document.getElementById("pageContent");
    var form = document.getElementById("recipeSearchForm");
    var nameInput = document.getElementById("searchName");
    var ingredientInput = document.getElementById("searchIngredient");
    var courseSelect = document.getElementById("searchCourse");
    var grid = document.getElementById("recipeGrid");
    var counter = document.getElementById("resultsCounter");
    var emptyBox = document.getElementById("emptyResultsBox");
    var emptyTitle = document.getElementById("emptyTitle");
    var emptyText = document.getElementById("emptyText");
    var emptyResetBtn = document.getElementById("emptyResetBtn");
    var favStatus = document.getElementById("favStatus");

    /* ---------- Session (auth.js) ----------
       The team has not agreed yet how auth.js is exposed, so this accepts
       window.AppAuth, window.Auth, or plain global functions. */
    function getAuth() {
        var a = window.AppAuth || window.Auth;
        if (a && typeof a.getSession === "function") { return a; }
        if (typeof window.getSession === "function") {
            return { getSession: window.getSession, requireRole: window.requireRole };
        }
        return null;
    }

    // Page guard: runs first. A guest or an admin is sent away by requireRole.
    function guardPasses() {
        var auth = getAuth();
        if (!auth) {
            console.warn("auth.js not found: page guard skipped (testing only).");
            return true;
        }
        if (typeof auth.requireRole === "function") {
            return auth.requireRole("user") !== false;
        }
        return true;
    }

    function currentUserId() {
        var auth = getAuth();
        if (!auth) { return null; }
        var session = auth.getSession();
        return session && session.id != null ? Number(session.id) : null;
    }

    /* ---------- Helpers ---------- */
    function el(tag, className, text) {
        var node = document.createElement(tag);
        if (className) { node.className = className; }
        if (text !== undefined) { node.textContent = text; }
        return node;
    }

    function normalize(value) {
        return String(value).trim().toLowerCase();
    }

    function ingredientsOf(recipe) {
        return Array.isArray(recipe.ingredients) ? recipe.ingredients : [];
    }

    function shorten(text) {
        text = String(text || "").trim();
        return text.length > DESCRIPTION_MAX ? text.slice(0, DESCRIPTION_MAX).trim() + "…" : text;
    }

    /* ---------- Search ----------
       Every filled filter must match. Empty filters are ignored,
       so an empty search shows all recipes. */
    function readFilters() {
        return {
            name: normalize(nameInput.value),
            ingredient: normalize(ingredientInput.value),
            course: courseSelect.value
        };
    }

    function matches(recipe, f) {
        if (f.name && String(recipe.name || "").toLowerCase().indexOf(f.name) === -1) {
            return false;
        }
        if (f.course && recipe.course !== f.course) {
            return false;
        }
        if (f.ingredient) {
            var found = ingredientsOf(recipe).some(function (item) {
                return String(item && item.name || "").toLowerCase().indexOf(f.ingredient) !== -1;
            });
            if (!found) { return false; }
        }
        return true;
    }

    /* ---------- Cards ---------- */
    function setSaved(button, saved) {
        button.classList.toggle("is-saved", saved);
        button.setAttribute("aria-pressed", String(saved));
        button.textContent = saved ? "♥ Saved" : "♡ Favorite";
    }

    function buildCard(recipe, savedIds, userId) {
        var name = String(recipe.name || "");
        var course = String(recipe.course || "");

        var card = el("article", "recipe-card");
        card.dataset.id = recipe.id;

        var imageLink = el("a", "card-image");
        imageLink.href = "recipe-details.html?id=" + encodeURIComponent(recipe.id);
        imageLink.tabIndex = -1;
        imageLink.setAttribute("aria-hidden", "true");
        imageLink.appendChild(el("span", "card-placeholder", COURSE_ICON[course] || "🍽️"));
        card.appendChild(imageLink);

        var body = el("div", "card-content");
        body.appendChild(el("span", "tag " + (COURSE_TAG[course] || ""), course));
        body.appendChild(el("h3", "", name));
        body.appendChild(el("p", "card-id", "Recipe ID: " + recipe.id));
        body.appendChild(el("p", "card-desc", shorten(recipe.description)));

        var list = el("ul", "card-ingredients");
        list.setAttribute("aria-label", "Key ingredients");
        var items = ingredientsOf(recipe);
        items.slice(0, INGREDIENTS_SHOWN).forEach(function (item) {
            var li = el("li");
            li.appendChild(el("span", "", String(item.name || "")));
            li.appendChild(document.createTextNode(" "));
            li.appendChild(el("strong", "", String(item.quantity || "")));
            list.appendChild(li);
        });
        if (items.length > INGREDIENTS_SHOWN) {
            var more = items.length - INGREDIENTS_SHOWN;
            list.appendChild(el("li", "card-more", "+ " + more + " more ingredient" + (more === 1 ? "" : "s")));
        }
        body.appendChild(list);

        var actions = el("div", "card-actions");
        var view = el("a", "card-button", "View Recipe ");
        view.href = "recipe-details.html?id=" + encodeURIComponent(recipe.id);
        view.appendChild(el("span", "", "→"));
        actions.appendChild(view);

        if (userId !== null) {
            var fav = el("button", "btn-fav");
            fav.type = "button";
            fav.dataset.id = recipe.id;
            fav.setAttribute("aria-label", "Favorite " + name);
            setSaved(fav, savedIds.has(Number(recipe.id)));
            actions.appendChild(fav);
        }
        body.appendChild(actions);
        card.appendChild(body);
        return card;
    }

    /* ---------- Render the list ---------- */
    function render() {
        var total = AppStorage.getAll("recipes").length;
        var filters = readFilters();
        var results = AppStorage.find("recipes", function (r) { return matches(r, filters); });

        var userId = currentUserId();
        var savedIds = new Set();
        if (userId !== null) {
            AppStorage.find("favorites", function (f) { return Number(f.userId) === userId; })
                .forEach(function (f) { savedIds.add(Number(f.recipeId)); });
        }

        var fragment = document.createDocumentFragment();
        results.forEach(function (recipe) { fragment.appendChild(buildCard(recipe, savedIds, userId)); });
        grid.replaceChildren(fragment);

        var hasResults = results.length > 0;
        grid.hidden = !hasResults;
        emptyBox.hidden = hasResults;

        if (total === 0) {
            counter.textContent = "No recipes yet";
            emptyTitle.textContent = "No Recipes Yet";
            emptyText.textContent = "The recipe catalogue is empty right now. Please check back soon.";
            emptyResetBtn.hidden = true;
        } else {
            counter.textContent = "Showing " + results.length + " of " + total + " recipe" + (total === 1 ? "" : "s");
            emptyTitle.textContent = "No Matching Recipes Found";
            emptyText.textContent = "We couldn't find any recipes matching your search criteria. Try clearing your filters or searching for another ingredient.";
            emptyResetBtn.hidden = false;
        }
    }

    /* ---------- Favorites (stored in the favorites table) ---------- */
    function toggleFavorite(button) {
        var userId = currentUserId();
        var recipeId = Number(button.dataset.id);
        if (userId === null) { return; }

        // the recipe may have been deleted by an admin in the meantime
        if (!AppStorage.getById("recipes", recipeId)) {
            render();
            return;
        }

        var existing = AppStorage.find("favorites", function (f) {
            return Number(f.userId) === userId && Number(f.recipeId) === recipeId;
        });

        if (existing.length > 0) {
            existing.forEach(function (f) { AppStorage.remove("favorites", f.id); });
            setSaved(button, false);
            favStatus.textContent = "Removed from your favorites.";
        } else {
            AppStorage.insert("favorites", { userId: userId, recipeId: recipeId });
            setSaved(button, true);
            favStatus.textContent = "Added to your favorites.";
        }
    }

    /* ---------- Start ---------- */
    function clearFilters() {
        form.reset();
        render();
    }

    function readUrlFilters() {
        var params = new URLSearchParams(window.location.search);
        var name = params.get("recipe_name") || params.get("q");
        if (name) { nameInput.value = name.slice(0, 60); }
        if (params.get("ingredient")) { ingredientInput.value = params.get("ingredient").slice(0, 40); }
        var course = params.get("course");
        if (course && COURSE_TAG[course]) { courseSelect.value = course; }
    }

    function start() {
        if (!guardPasses()) { return; }
        content.hidden = false;

        readUrlFilters();
        render();

        form.addEventListener("submit", function (e) {
            e.preventDefault();
            render();
        });
        nameInput.addEventListener("input", render);
        ingredientInput.addEventListener("input", render);
        courseSelect.addEventListener("change", render);

        // the browser clears the fields after the reset event, so wait one tick
        form.addEventListener("reset", function () { setTimeout(render, 0); });
        emptyResetBtn.addEventListener("click", clearFilters);

        grid.addEventListener("click", function (e) {
            var button = e.target.closest(".btn-fav");
            if (button) { toggleFavorite(button); }
        });
    }

    start();
})();
