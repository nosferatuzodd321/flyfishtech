<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
class Trade extends Model
{
    protected $fillable=['user_id','coin','amount','status','multiplier','payout','side','leverage','entry_price','exit_price','started_at','closed_at'];
    protected function casts(): array { return ['amount'=>'decimal:2','multiplier'=>'decimal:4','payout'=>'decimal:2','entry_price'=>'decimal:10','exit_price'=>'decimal:10','started_at'=>'datetime','closed_at'=>'datetime']; }
    public function user(){ return $this->belongsTo(User::class); }
}
