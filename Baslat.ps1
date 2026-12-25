Set-Location $PSScriptRoot
php artisan migrate:status
if ($LASTEXITCODE -ne 0) {throw 'README.md içindeki veritabanı başlatma adımını uygulayın.'}
$env:OPENSSL_CONF='C:\xampp\apache\conf\openssl.cnf'
php artisan push:keys

php artisan serve --host=127.0.0.1 --port=8019 --tries=1


