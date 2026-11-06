<?php
namespace App\Http\Controllers;
use App\Models\AppSetting;
use App\Models\BlockedIp;
use App\Models\InvitationCode;
use App\Models\Message;
use App\Models\Trade;
use App\Models\User;
use App\Models\Withdrawal;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
class AdminController extends Controller
{
    public function index()
    {
        return view('admin.index',[
            'users'=>User::where('is_admin',false)->latest()->limit(100)->get(),
            'trades'=>Trade::with('user')->where('status','ongoing')->latest('started_at')->limit(100)->get(),
            'withdrawals'=>Withdrawal::with('user')->where('status','pending')->latest()->limit(100)->get(),
            'codes'=>InvitationCode::withCount('users')->latest()->get(),
            'messages'=>Message::with('user')->latest()->limit(60)->get(),
            'stats'=>['users'=>User::where('is_admin',false)->count(),'trades'=>Trade::where('status','ongoing')->count(),'withdrawals'=>Withdrawal::where('status','pending')->count()],
            'closed'=>AppSetting::whereKey('site_closed')->value('value')==='1',
            'closeMessage'=>AppSetting::whereKey('site_closed_message')->value('value')??'',
        ]);
    }
    public function balance(Request $request,User $user)
    {
        abort_if($user->is_admin,404);
        $data=$request->validate(['balance'=>'required|numeric|min:0|max:1000000000']);
        $user->update(['balance'=>round((float)$data['balance'],2)]);
        return back()->with('success','Balance updated.');
    }
    public function block(Request $request,User $user)
    {
        abort_if($user->is_admin,404);
        $action=$request->validate(['action'=>'required|in:block,unblock,block_ip,unblock_ip'])['action'];
        if($action==='block'||$action==='unblock') $user->update(['is_blocked'=>$action==='block','blocked_at'=>$action==='block'?now():null]);
        if(in_array($action,['block','block_ip'],true)){
            if(!$user->last_ip||$user->last_ip==='unknown') return back()->with('success',$action==='block'?'Account blocked. No known IP to block.':'No IP is recorded for this user.');
            BlockedIp::updateOrCreate(['ip'=>$user->last_ip],['user_id'=>$user->id,'blocked_at'=>now()]);
        } else {
            BlockedIp::where('user_id',$user->id)->delete();
        }
        return back()->with('success',$action==='block'?'Account blocked.':'Account settings updated.');
    }
    public function createInvites(Request $request)
    {
        $data=$request->validate(['count'=>'nullable|integer|min:1|max:50','label'=>'nullable|string|max:120']);
        $count=$data['count']??1;
        $alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        for($i=0;$i<$count;$i++){
            do {$code='FFT-';for($j=0;$j<6;$j++)$code.=$alphabet[random_int(0,strlen($alphabet)-1)];} while(InvitationCode::whereKey($code)->exists());
            InvitationCode::create(['code'=>$code,'label'=>$data['label']??null]);
        }
        return back()->with('success',"Created {$count} invitation code(s).");
    }
    public function deleteInvite(string $code)
    {
        InvitationCode::whereKey(strtoupper($code))->delete();
        return back()->with('success','Invitation code removed.');
    }
    public function closeTrade(Request $request,Trade $trade)
    {
        $multiplier=(float)$request->validate(['multiplier'=>'required|numeric|min:0|max:1000'])['multiplier'];
        DB::transaction(function()use($trade,$multiplier){
            $locked=Trade::whereKey($trade->id)->lockForUpdate()->firstOrFail();
            if($locked->status!=='ongoing') throw ValidationException::withMessages(['multiplier'=>'Trade is already closed.']);
            $payout=round((float)$locked->amount*$multiplier,2);
            $exit=null;
            if($locked->entry_price){$lev=max(1,(int)$locked->leverage);$change=($multiplier-1)/$lev;$exit=(float)$locked->entry_price*(1+($locked->side==='short'?-$change:$change));}
            $locked->update(['status'=>'closed','multiplier'=>$multiplier,'payout'=>$payout,'exit_price'=>$exit,'closed_at'=>now()]);
            User::whereKey($locked->user_id)->increment('balance',$payout);
        });
        return back()->with('success','Trade closed and payout credited.');
    }
    public function processWithdrawal(Request $request,Withdrawal $withdrawal)
    {
        $data=$request->validate(['action'=>'required|in:approve,reject','note'=>'nullable|string|max:500']);
        DB::transaction(function()use($withdrawal,$data){
            $locked=Withdrawal::whereKey($withdrawal->id)->lockForUpdate()->firstOrFail();
            if($locked->status!=='pending') throw ValidationException::withMessages(['action'=>'Withdrawal already processed.']);
            $locked->update(['status'=>$data['action']==='approve'?'approved':'rejected','note'=>$data['note']??null,'processed_at'=>now()]);
            if($data['action']==='reject') User::whereKey($locked->user_id)->increment('balance',$locked->amount);
        });
        return back()->with('success','Withdrawal processed.');
    }
    public function reply(Request $request,User $user)
    {
        abort_if($user->is_admin,404);
        $data=$request->validate(['body'=>'required|string|max:2000']);
        Message::create(['user_id'=>$user->id,'sender'=>'admin','body'=>$data['body']]);
        return back()->with('success','Reply sent.');
    }
    public function siteSettings(Request $request)
    {
        $data=$request->validate(['closed'=>'nullable|boolean','message'=>'nullable|string|max:500']);
        AppSetting::updateOrCreate(['key'=>'site_closed'],['value'=>!empty($data['closed'])?'1':'0']);
        AppSetting::updateOrCreate(['key'=>'site_closed_message'],['value'=>$data['message']??'']);
        return back()->with('success','Site settings saved.');
    }
}
