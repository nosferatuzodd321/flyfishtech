<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
class User extends Authenticatable
{
    use HasFactory, Notifiable;
    protected $fillable=['name','email','password','balance','is_admin','withdraw_password','invitation_code','last_ip'];
    protected $hidden=['password','remember_token','withdraw_password'];
    protected function casts():array{return ['email_verified_at'=>'datetime','password'=>'hashed','withdraw_password'=>'hashed','balance'=>'decimal:2','is_admin'=>'boolean','is_blocked'=>'boolean','blocked_at'=>'datetime','last_support_seen_at'=>'datetime'];}
    public function trades(){return $this->hasMany(Trade::class);}
    public function withdrawals(){return $this->hasMany(Withdrawal::class);}
    public function messages(){return $this->hasMany(Message::class);}
}
