<?php
namespace Database\Seeders;
use App\Models\User;
use Illuminate\Database\Seeder;
use RuntimeException;
class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $email=strtolower(trim((string)config('tradestokes.admin_email')));
        $password=(string)config('tradestokes.admin_password');
        if($email===''||$password==='') throw new RuntimeException('Set ADMIN_EMAIL and ADMIN_PASSWORD before seeding the initial admin account.');
        $admin=User::firstOrNew(['email'=>$email]);
        if(!$admin->exists){$admin->name='Admin';$admin->password=$password;$admin->withdraw_password=(string)(config('tradestokes.admin_withdraw_password')?:$password);}
        $admin->is_admin=true;
        $admin->save();
    }
}
