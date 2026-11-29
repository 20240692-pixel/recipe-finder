document.addEventListener('DOMContentLoaded', () => {
    if (typeof getSession === 'function') {
        const currentUser = getSession();
        if (currentUser) {
            window.location.href = currentUser.role === 'admin' ? 'admin-recipes.html' : 'recipes.html';
            return;
        }
    }

    const form = document.getElementById('signup-form');
    const usernameInput = document.getElementById('signup-username');
    const emailInput = document.getElementById('signup-email');
    const passwordInput = document.getElementById('signup-password');
    const confirmInput = document.getElementById('signup-confirm');
    const roleSelect = document.getElementById('signup-role');

    function validatePasswordMatch() {
        if (confirmInput.value !== passwordInput.value) {
            confirmInput.setCustomValidity('Passwords do not match.');
        } else {
            confirmInput.setCustomValidity('');
        }
    }

    function validateUsername() {
        const cleanUsername = usernameInput.value.trim();
        if (usernameInput.value.length > 0 && cleanUsername === '') {
            usernameInput.setCustomValidity('Username cannot be spaces only.');
            return;
        }
        const users = getAll('users');
        const exists = users.some(u => u.username.toLowerCase() === cleanUsername.toLowerCase());
        if (exists) {
            usernameInput.setCustomValidity('This username is already taken.');
        } else {
            usernameInput.setCustomValidity('');
        }
    }

    function validateEmail() {
        const cleanEmail = emailInput.value.trim();
        const users = getAll('users');
        const exists = users.some(u => u.email.toLowerCase() === cleanEmail.toLowerCase());
        if (exists) {
            emailInput.setCustomValidity('This email is already registered.');
        } else {
            emailInput.setCustomValidity('');
        }
    }

    passwordInput.addEventListener('input', validatePasswordMatch);
    confirmInput.addEventListener('input', validatePasswordMatch);
    usernameInput.addEventListener('input', validateUsername);
    usernameInput.addEventListener('change', validateUsername);
    emailInput.addEventListener('input', validateEmail);
    emailInput.addEventListener('change', validateEmail);

    form.addEventListener('submit', (e) => {
        e.preventDefault();

        validateUsername();
        validateEmail();
        validatePasswordMatch();

        if (!form.checkValidity()) {
            form.reportValidity();
            return;
        }

        const newUser = {
            username: usernameInput.value.trim(),
            email: emailInput.value.trim(),
            password: passwordInput.value,
            role: roleSelect.value
        };

        insert('users', newUser);

        alert('Account created successfully! Redirecting to login...');
        window.location.href = 'login.html';
    });
});
