<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
class InvitationCode extends Model
{
    protected $primaryKey='code';
    public $incrementing=false;
    protected $keyType='string';
    protected $fillable=['code','label'];
    public function users(){ return $this->hasMany(User::class,'invitation_code','code'); }
}
