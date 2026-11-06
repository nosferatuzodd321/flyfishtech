<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
class Withdrawal extends Model
{
    protected $fillable=['user_id','amount','method','bank_name','account_holder','account_number','ifsc','wallet_address','network','status','note','processed_at'];
    protected function casts(): array { return ['amount'=>'decimal:2','account_number'=>'encrypted','wallet_address'=>'encrypted','processed_at'=>'datetime']; }
    public function user(){ return $this->belongsTo(User::class); }
}
