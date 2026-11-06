# Tradestokes on Lightsail

The app targets PHP 8.4, Laravel 13, and MySQL. Attachments use Laravel's local filesystem disk on the instance; S3 can be enabled later through filesystem configuration.

## Setup

1. Install PHP 8.4 with Laravel-required extensions, Composer, MySQL, and Node.js.
2. Copy .env.example to .env and configure MySQL and APP_KEY.
3. Run composer install and npm install.
4. Run php artisan migrate --seed and npm run build.
5. Set the web root to this project's public/ directory.

Do not commit .env. Configure production secrets on the server.
