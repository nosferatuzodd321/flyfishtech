<?php
namespace App\Http\Controllers;
use App\Models\Withdrawal;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;
class WithdrawalController extends Controller
{
    public function index(Request $request){ return view('home.withdrawals',['withdrawals'=>$request->user()->withdrawals()->latest()->paginate(20)]); }
    public function store(Request $request)
    {
        $data=$request->validate(['amount'=>'required|numeric|min:0.01|max:1000000000','method'=>'required|in:bank,crypto','withdraw_password'=>'required|string|max:200']);
        $user=$request->user();
        if(!$user->withdraw_password||!Hash::check($data['withdraw_password'],$user->withdraw_password)) throw ValidationException::withMessages(['withdraw_password'=>'Incorrect withdrawal password.']);
        $amount=round((float)$data['amount'],2);
        if($data['method']==='crypto'){
            $fields=$request->validate(['wallet_address'=>'required|string|min:10|max:120','network'=>'required|in:TRC20,ERC20,BEP20,SOL,POLYGON,ARBITRUM,TON']);
            $fields=['bank_name'=>'USDT','account_holder'=>$fields['network'],'account_number'=>'','ifsc'=>'','wallet_address'=>$fields['wallet_address'],'network'=>$fields['network']];
        } else {
            $country=$request->input('country','india');
            $channel=$request->input('channel','bank');
            $request->validate(['country'=>'required|in:india,pakistan','channel'=>'nullable|in:bank,easypaisa,jazzcash','account_holder'=>'required|string|max:120']);
            if($country==='pakistan'&&in_array($channel,['easypaisa','jazzcash'],true)){
                $data2=$request->validate(['phone'=>'required|regex:/^(03\d{9}|\+923\d{9}|923\d{9})$/']);
                $fields=['bank_name'=>ucfirst($channel),'account_holder'=>$request->input('account_holder'),'account_number'=>$data2['phone'],'ifsc'=>'MOBILE-PK','wallet_address'=>null,'network'=>null];
            } elseif($country==='pakistan'){
                $data2=$request->validate(['bank_name'=>'required|string|max:120','iban'=>'required|regex:/^PK\d{2}[A-Z]{4}\d{16}$/i']);
                $fields=['bank_name'=>$data2['bank_name'],'account_holder'=>$request->input('account_holder'),'account_number'=>strtoupper($data2['iban']),'ifsc'=>'IBAN-PK','wallet_address'=>null,'network'=>null];
            } else {
                $data2=$request->validate(['bank_name'=>'required|string|max:120','account_number'=>'required|regex:/^\d{6,20}$/','ifsc'=>'required|regex:/^[A-Z]{4}0[A-Z0-9]{6}$/i']);
                $fields=['bank_name'=>$data2['bank_name'],'account_holder'=>$request->input('account_holder'),'account_number'=>$data2['account_number'],'ifsc'=>strtoupper($data2['ifsc']),'wallet_address'=>null,'network'=>null];
            }
        }
        DB::transaction(function()use($user,$amount,$data,$fields){
            $locked=$user->newQuery()->lockForUpdate()->findOrFail($user->id);
            if((float)$locked->balance<$amount) throw ValidationException::withMessages(['amount'=>'Insufficient balance.']);
            $locked->decrement('balance',$amount);
            Withdrawal::create(array_merge($fields,['user_id'=>$user->id,'amount'=>$amount,'method'=>$data['method'],'status'=>'pending']));
        });
        return redirect()->route('withdrawals')->with('success','Withdrawal request submitted for review.');
    }
}
