<?php
namespace App\Http\Controllers;
use App\Models\InvitationCode;
use App\Models\Trade;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;
class HomeController extends Controller
{
    public function index(Request $request)
    {
        $user=$request->user();
        $trades=$user->trades()->latest('started_at')->limit(10)->get();
        $openTrades=$user->trades()->where('status','ongoing')->count();
        $unread=$user->messages()->where('sender','admin')->where('created_at','>',$user->last_support_seen_at??'1970-01-01')->count();
        return view('home.index',compact('user','trades','openTrades','unread'));
    }
    public function account(Request $request){return view('home.account',['user'=>$request->user()]);}
    public function changePassword(Request $request)
    {
        $data=$request->validate(['current_password'=>'required|string','password'=>'required|string|min:8|max:200|confirmed']);
        if(!Hash::check($data['current_password'],$request->user()->password))throw ValidationException::withMessages(['current_password'=>'Current password is incorrect.']);
        $request->user()->update(['password'=>$data['password']]);
        return back()->with('success','Password updated.');
    }
    public function send()
    {
        $networks=[['symbol'=>'BTC','network'=>'Bitcoin','fee'=>'0.00012 BTC','min'=>'0.0002 BTC'],['symbol'=>'ETH','network'=>'Ethereum ERC-20','fee'=>'0.0008 ETH','min'=>'0.005 ETH'],['symbol'=>'USDT','network'=>'TRC-20','fee'=>'1 USDT','min'=>'5 USDT'],['symbol'=>'USDT','network'=>'ERC-20','fee'=>'8 USDT','min'=>'20 USDT'],['symbol'=>'SOL','network'=>'Solana','fee'=>'0.0001 SOL','min'=>'0.01 SOL'],['symbol'=>'USDC','network'=>'Polygon','fee'=>'0.5 USDC','min'=>'5 USDC']];
        return view('home.send',compact('networks'));
    }
    public function earn()
    {
        $pools=[['symbol'=>'USDT','name'=>'Tether Stable Pool','apy'=>7.8,'tvl'=>'$48.2M','duration'=>'Flexible','risk'=>'Low'],['symbol'=>'BTC','name'=>'Bitcoin Yield','apy'=>4.2,'tvl'=>'$112.6M','duration'=>'30 days','risk'=>'Low'],['symbol'=>'ETH','name'=>'Ethereum Staking','apy'=>5.5,'tvl'=>'$86.3M','duration'=>'Flexible','risk'=>'Medium'],['symbol'=>'SOL','name'=>'Solana Validator','apy'=>8.1,'tvl'=>'$22.4M','duration'=>'60 days','risk'=>'Medium'],['symbol'=>'USDC','name'=>'USDC Money Market','apy'=>6.4,'tvl'=>'$71.0M','duration'=>'Flexible','risk'=>'Low'],['symbol'=>'AVAX','name'=>'Avalanche Delegated','apy'=>9.2,'tvl'=>'$8.1M','duration'=>'90 days','risk'=>'High']];
        return view('home.earn',compact('pools'));
    }
    public function refer(Request $request)
    {
        $code=$request->user()->invitation_code;
        $count=$code?InvitationCode::whereKey($code)->first()?->users()->count():0;
        return view('home.refer',compact('code','count'));
    }
    public function convert()
    {
        $coins=[['symbol'=>'BTC','name'=>'Bitcoin','price'=>94120.42],['symbol'=>'ETH','name'=>'Ethereum','price'=>3280.55],['symbol'=>'SOL','name'=>'Solana','price'=>198.12],['symbol'=>'USDT','name'=>'Tether','price'=>1],['symbol'=>'XRP','name'=>'XRP','price'=>2.34],['symbol'=>'BNB','name'=>'BNB','price'=>690.4]];
        return view('home.convert',compact('coins'));
    }
}
