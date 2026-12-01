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

    var content = document.getElementById("pageContent");
    var grid = document.getElementById("favoritesGrid");
    var emptyBox = document.getElementById("emptyBox");
    var favCount = document.getElementById("favCount");
    var favStatus = document.getElementById("favStatus");

    /* ---------- Session (same approach as recipes.js) ---------- */
    function getAuth() {
        var a = window.AppAuth || window.Auth;
        if (a && typeof a.getSession === "function") { return a; }
        if (typeof window.getSession === "function") {
            return { getSession: window.getSession, requireRole: window.requireRole };
        }
        return null;
    }

    // page guard: a guest or an admin is sent away by requireRole.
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

    // the user id always comes from the session, never from the page or the URL
    function currentUserId() {
        var auth = getAuth();
        if (!auth) { return null; }
        var session = auth.getSession();
        return session && session.id != null ? Number(session.id) : null;
    }

    /* ---------- Helper ---------- */
    function el(tag, className, text) {
        var node = document.createElement(tag);
        if (className) { node.className = className; }
        if (text !== undefined) { node.textContent = text; }
        return node;
    }

    /* ---------- Card ---------- */
    function buildCard(recipe, favorite) {
        var detailsUrl = "recipe-details.html?id=" + encodeURIComponent(recipe.id);

        var card = el("article", "recipe-card");

        var imageLink = el("a", "card-image");
        imageLink.href = detailsUrl;
        imageLink.tabIndex = -1;
        imageLink.setAttribute("aria-hidden", "true");
        imageLink.appendChild(el("span", "card-placeholder", COURSE_ICON[recipe.course] || "🍽️"));
        card.appendChild(imageLink);

        var body = el("div", "card-content");
        body.appendChild(el("span", "tag " + (COURSE_TAG[recipe.course] || ""), recipe.course));
        body.appendChild(el("h3", "", recipe.name));
        body.appendChild(el("p", "card-id", "Recipe ID: " + recipe.id));

        var actions = el("div", "card-actions");
        var view = el("a", "card-button", "View Recipe →");
        view.href = detailsUrl;

        var removeBtn = el("button", "btn-fav is-saved", "Remove");
        removeBtn.type = "button";
        removeBtn.dataset.id = favorite.id;            
        removeBtn.setAttribute("aria-label", "Remove " + recipe.name + " from favorites");

        actions.append(view, removeBtn);
        body.appendChild(actions);
        card.appendChild(body);
        return card;
    }

    /* ---------- Render the list ---------- */
    function render() {
        var userId = currentUserId();
        var count = 0;
        var fragment = document.createDocumentFragment();

        // only this user's favorites
        var mine = AppStorage.find("favorites", function (f) {
            return Number(f.userId) === userId;
        });

        mine.forEach(function (favorite) {
            var recipe = AppStorage.getById("recipes", favorite.recipeId);
            if (!recipe) { return; }                     
            fragment.appendChild(buildCard(recipe, favorite));
            count++;
        });

        grid.replaceChildren(fragment);
        grid.hidden = count === 0;
        emptyBox.hidden = count > 0;                    
        favCount.textContent = count + (count === 1 ? " Recipe Saved" : " Recipes Saved");
    }

    /* ---------- Remove ---------- */
    function removeFavorite(favoriteId) {
        var favorite = AppStorage.getById("favorites", favoriteId);

        // permission check inside the function: only the owner can remove it
        if (!favorite || Number(favorite.userId) !== currentUserId()) { return; }

        AppStorage.remove("favorites", favorite.id);
        favStatus.textContent = "Removed from your favorites.";
        render();                                   
    }

    /* ---------- Start ---------- */
    function start() {
        if (!guardPasses()) { return; }
        content.hidden = false;
        render();

        grid.addEventListener("click", function (e) {
            var button = e.target.closest(".btn-fav");
            if (button) { removeFavorite(button.dataset.id); }
        });
    }

    start();
})();
