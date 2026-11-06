# Tradestokes

Current application target: PHP 8.4, Laravel 13, and MySQL. The application uses Blade views, Laravel session authentication, and private local file storage.

## Local setup

- Install PHP 8.4 with the PDO MySQL, cURL, mbstring, OpenSSL, XML, fileinfo, and tokenizer extensions; install Composer, MySQL, and Node.js.
- Copy `.env.example` to `.env`; set MySQL credentials plus `ADMIN_EMAIL` and `ADMIN_PASSWORD`.
- Run `composer install`, `php artisan key:generate`, `php artisan migrate --seed`, `npm install`, and `npm run build`.
- Configure Nginx or Apache to serve the `public/` directory.
- Keep `storage/app/private` writable and on persistent instance storage for support attachments.

## Data migration

The MySQL migrations create a new schema. Existing PostgreSQL data is not altered or copied by this application change; export and import it separately before switching live traffic.

The old Supabase credential was removed from the current environment example. Rotate it if it is still active, especially if the file was ever committed.

## Legacy source

The active entrypoint and dependencies are Laravel. Some retired Next.js TypeScript files remain in the source tree as reference during this reversible transition; they are not part of the Laravel request or asset build.
