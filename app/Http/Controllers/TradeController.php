<?php
namespace App\Http\Controllers;
use App\Models\Trade;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
class TradeController extends Controller
{
    private const COINS=['BTC','ETH','LTC','XRP','ADA','SOL','DOGE'];
    public function index(Request $request){ return view('home.trade',['trades'=>$request->user()->trades()->latest('started_at')->paginate(20),'coins'=>self::COINS]); }
    public function store(Request $request)
    {
        $data=$request->validate(['coin'=>'required|in:'.implode(',',self::COINS),'amount'=>'required|numeric|min:1|max:1000000000','side'=>'nullable|in:long,short','leverage'=>'nullable|integer|min:1|max:100','entry_price'=>'nullable|numeric|min:0.00000001']);
        $amount=round((float)$data['amount'],2);
        DB::transaction(function() use($request,$data,$amount) {
            $user=$request->user()->newQuery()->lockForUpdate()->findOrFail($request->user()->id);
            if((float)$user->balance<$amount) throw ValidationException::withMessages(['amount'=>'Insufficient balance.']);
            $user->decrement('balance',$amount);
            Trade::create(['user_id'=>$user->id,'coin'=>$data['coin'],'amount'=>$amount,'status'=>'ongoing','side'=>$data['side']??'long','leverage'=>$data['leverage']??1,'entry_price'=>$data['entry_price']??null,'started_at'=>now()]);
        });
        return redirect()->route('trade')->with('success','Trade opened.');
    }
}
