


## 1. Project Architecture

The project is built using:
- HTML5
- CSS3
- JavaScript
- Browser Local Storage

The project follows a modular structure to separate storage logic from page-specific functionality.

## 2. Project Structure

```text
recipe-finder/
│
├── css/
├── images/
├── js/
│   └── storage.js
│
├── index.html
├── recipes.html
├── recipe-details.html
├── favorites.html
├── login.html
├── signup.html
├── admin.html
└── add-edit-recipe.html
```

## 3. Storage Architecture

The shared storage layer is implemented in:

`js/storage.js`

It exposes a global object called:

`AppStorage`

All page scripts should use this shared API instead of accessing localStorage directly.

## 4. Database Tables

### Users
- id
- username
- email
- password
- role

### Recipes
- id
- name
- course
- ingredients
- description
- createdBy

### Favorites
- id
- userId
- recipeId

Ingredients are stored as an array of objects:
- name
- quantity

## 5. Local Storage Keys

| Table | Storage Key |
|---|---|
| Users | recipeFinder_users |
| Recipes | recipeFinder_recipes |
| Favorites | recipeFinder_favorites |

Each table also has its own ID counter.

## 6. Storage API

The AppStorage object provides:

- `getAll(table)` - Retrieve all records.
- `getById(table, id)` - Retrieve a record by ID.
- `insert(table, record)` - Insert a new record with an automatically generated ID.
- `update(table, id, changes)` - Update an existing record.
- `remove(table, id)` - Delete a record.
- `find(table, predicate)` - Search records using a condition.

## 7. Relationships

- Each recipe is associated with its creator through `createdBy`.
- Favorites connect users and recipes through `userId` and `recipeId`.
- Deleting a recipe should also remove its related favorites.
- A user should not favorite the same recipe more than once.

## 8. Integration

Load the shared storage file before page-specific JavaScript:

```html
<script src="js/storage.js"></script>
<script src="js/page-script.js"></script>
```

The storage layer currently generates numeric IDs.

All team members should use consistent ID formats and field names.

## 9. Security Notes

- Passwords must not be stored as plain text.
- Authentication and authorization should be handled by the relevant modules.
- Local Storage is used as temporary client-side storage for this project.
- It is not suitable for storing real sensitive credentials.

## 10. Future Improvements

- Server-side database integration.
- Secure authentication.
- Improved data validation.
- Better error handling.
