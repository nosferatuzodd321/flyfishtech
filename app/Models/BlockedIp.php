<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
class BlockedIp extends Model
{
    protected $primaryKey='ip';
    public $incrementing=false;
    protected $keyType='string';
    public $timestamps=false;
    protected $fillable=['ip','user_id','blocked_at'];
    protected function casts(): array { return ['blocked_at'=>'datetime']; }
}
