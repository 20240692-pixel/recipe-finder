
// Authentication and Session Management

const SESSION_KEY = "recipeFinder_session";

const pages = {
    home: "index.html",
    login: "login.html",
    signup: "signup.html",
    browse: "browse.html",
    favorites: "favorites.html",
    dashboard: "admin.html",
    addRecipe: "add-edit-recipe.html"
};

// Save user session
function setSession(user) {
    const session = {
        id: user.id,
        username: user.username,
        role: user.role
    };

    sessionStorage.setItem(
        SESSION_KEY, JSON.stringify(session)
    );
}

// Get current session
function getSession() {
    try {
        return JSON.parse(
            sessionStorage.getItem(SESSION_KEY)
        );
    } catch (error) {
        return null;
    }
}

// Clear session
function clearSession() {
    sessionStorage.removeItem(SESSION_KEY);
}

// Get home page based on role
function getHomePage(role) {
    if (role === "admin") {
        return pages.dashboard;
    }

    return pages.browse;
}

// Check login
function requireLogin() {
    if (!getSession()) {
        window.location.replace(pages.login);
        return false;
    }

    return true;
}

// Check user permissions
function requireRole(role) {
    if (!requireLogin()) {
        return false;
    }

    const user = getSession();

    if (user.role !== role) {
        window.location.replace(
            getHomePage(user.role)
        );
        return false;
    }

    return true;
}

// Redirect logged-in users
function redirectIfLoggedIn() {
    const user = getSession();

    if (user) {
        window.location.replace(
            getHomePage(user.role)
        );
    }
}

// Logout
function logout() {
    clearSession();
    window.location.replace(pages.login);
}
