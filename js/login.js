document.addEventListener('DOMContentLoaded', () => {
    if (typeof getSession === 'function') {
        const currentUser = getSession();
        if (currentUser) {
            window.location.href = currentUser.role === 'admin' ? 'admin-recipes.html' : 'recipes.html';
            return;
        }
    }
    
    const form = document.getElementById('login-form');
    const usernameInput = document.getElementById('login-username');
    const passwordInput = document.getElementById('login-password');
    const errorMsg = document.getElementById('login-error');

    usernameInput.addEventListener('input', () => { errorMsg.textContent = ''; });
    passwordInput.addEventListener('input', () => { errorMsg.textContent = ''; });

    form.addEventListener('submit', (e) => {
        e.preventDefault();

        const enteredUsername = usernameInput.value.trim();
        const enteredPassword = passwordInput.value;

        if (enteredUsername === '' || enteredPassword === '') {
            errorMsg.textContent = 'Invalid username or password';
            return;
        }

        const users = getAll('users');
        const matchedUser = users.find(
            u => u.username.toLowerCase() === enteredUsername.toLowerCase() && u.password === enteredPassword
        );

        if (!matchedUser) {
            errorMsg.textContent = 'Invalid username or password';
            return;
        }

        setSession(matchedUser);

        if (matchedUser.role === 'admin') {
            window.location.href = 'admin-recipes.html';
        } else {
            window.location.href = 'recipes.html';
        }
    });
});
