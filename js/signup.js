document.addEventListener('DOMContentLoaded', () => {
    if (typeof redirectIfLoggedIn === 'function') {
        redirectIfLoggedIn();
        if (getSession()) {
            return;
        }
    }

    const form = document.getElementById('signup-form');
    const usernameInput = document.getElementById('signup-username');
    const emailInput = document.getElementById('signup-email');
    const passwordInput = document.getElementById('signup-password');
    const confirmInput = document.getElementById('signup-confirm');
    const roleSelect = document.getElementById('signup-role');
    const errorMsg = document.getElementById('signup-error');

    function clearError() {
        if (errorMsg) {
            errorMsg.textContent = '';
        }
    }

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
        const users = AppStorage.getAll('users');
        const exists = users.some(
            u => String(u.username || '').toLowerCase() === cleanUsername.toLowerCase()
        );
        if (exists) {
            usernameInput.setCustomValidity('This username is already taken.');
        } else {
            usernameInput.setCustomValidity('');
        }
    }

    function validateEmail() {
        const cleanEmail = emailInput.value.trim();
        const users = AppStorage.getAll('users');
        const exists = users.some(
            u => String(u.email || '').toLowerCase() === cleanEmail.toLowerCase()
        );
        if (exists) {
            emailInput.setCustomValidity('This email is already registered.');
        } else {
            emailInput.setCustomValidity('');
        }
    }

    passwordInput.addEventListener('input', () => {
        clearError();
        validatePasswordMatch();
    });
    confirmInput.addEventListener('input', () => {
        clearError();
        validatePasswordMatch();
    });
    usernameInput.addEventListener('input', () => {
        clearError();
        validateUsername();
    });
    usernameInput.addEventListener('change', validateUsername);
    emailInput.addEventListener('input', () => {
        clearError();
        validateEmail();
    });
    emailInput.addEventListener('change', validateEmail);

    form.addEventListener('submit', (e) => {
        e.preventDefault();
        clearError();

        validateUsername();
        validateEmail();
        validatePasswordMatch();

        if (!form.checkValidity()) {
            form.reportValidity();
            return;
        }

        const newUser = {
            username: usernameInput.value.trim(),
            email: emailInput.value.trim().toLowerCase(),
            password: passwordInput.value,
            role: roleSelect.value === 'admin' ? 'admin' : 'user'
        };

        try {
            AppStorage.insert('users', newUser);
            alert('Account created successfully! Redirecting to login...');
            window.location.href = pages.login;
        } catch (err) {
            if (errorMsg) {
                errorMsg.textContent = 'Could not save account to storage.';
            }
        }
    });
});
