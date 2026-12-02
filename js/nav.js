// Navigation Bar

function addNavLink(navbar, name, url) {
    const link = document.createElement("a");

    link.textContent = name;
    link.href = url;

    navbar.appendChild(link);
}

function getNavContainer() {
    const header = document.getElementById("navbar");
    let navLinks = document.querySelector(".nav-links");

    if (!navLinks && header) {
        navLinks = document.createElement("nav");
        navLinks.className = "nav-links";
        header.appendChild(navLinks);
    }

    return navLinks;
}

// Build navigation bar
function renderNavbar() {
    const navbar = getNavContainer();

    if (!navbar) {
        return;
    }

    const user = typeof getSession === "function" ? getSession() : null;

    navbar.textContent = "";

    addNavLink(navbar, "Home", pages.home);

    // Guest
    if (!user) {
        addNavLink(navbar, "Login", pages.login);
        addNavLink(navbar, "Sign up", pages.signup);
        return;
    }

    // Normal user
    if (user.role === "user") {
        addNavLink(navbar, "Browse", pages.browse);
        addNavLink(navbar, "Favorites", pages.favorites);
    }

    // Administrator
    else if (user.role === "admin") {
        addNavLink(navbar, "Dashboard", pages.dashboard);
        addNavLink(navbar, "Add Recipe", pages.addRecipe);
    }

    // Display username
    const username = document.createElement("span");

    username.textContent = user.username;
    navbar.appendChild(username);

    // Logout
    const logoutLink = document.createElement("a");

    logoutLink.textContent = "Logout";
    logoutLink.href = pages.login;

    logoutLink.addEventListener("click", function (event) {
        event.preventDefault();
        logout();
    });

    navbar.appendChild(logoutLink);
}

document.addEventListener("DOMContentLoaded", renderNavbar);
