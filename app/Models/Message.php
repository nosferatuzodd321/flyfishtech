<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
class Message extends Model
{
    protected $fillable=['user_id','sender','body','attachment_path','edited_at'];
    protected function casts(): array { return ['edited_at'=>'datetime']; }
    public function user(){ return $this->belongsTo(User::class); }
}
