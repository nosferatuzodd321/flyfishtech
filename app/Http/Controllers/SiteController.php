<?php
namespace App\Http\Controllers;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
class SiteController extends Controller
{
    private const COINS=['BTC'=>'bitcoin','ETH'=>'ethereum','LTC'=>'litecoin','XRP'=>'ripple','ADA'=>'cardano','SOL'=>'solana','DOGE'=>'dogecoin'];
    public function home(){return view('pages.home',['prices'=>$this->prices()]);}
    public function markets(){return view('pages.markets',['prices'=>$this->prices()]);}
    private function prices():array
    {
        return Cache::remember('market-prices',now()->addMinute(),function(){
            $prices=['BTC'=>67500,'ETH'=>3450,'LTC'=>82,'XRP'=>0.53,'ADA'=>0.45,'SOL'=>145,'DOGE'=>0.16];
            try{
                $response=Http::timeout(4)->get('https://api.coingecko.com/api/v3/coins/markets',['vs_currency'=>'usd','ids'=>implode(',',array_values(self::COINS)),'price_change_percentage'=>'24h']);
                if($response->successful()){$map=collect($response->json())->keyBy('id');foreach(self::COINS as $symbol=>$id)if(isset($map[$id]['current_price']))$prices[$symbol]=(float)$map[$id]['current_price'];}
            }catch(\Throwable $e){}
            return $prices;
        });
    }
}
