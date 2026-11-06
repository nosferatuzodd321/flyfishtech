<?php
namespace App\Http\Middleware;
use App\Models\AppSetting;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;
class EnsureSiteOpen
{
    public function handle(Request $request,Closure $next):Response
    {
        if($request->is('login')) return $next($request);
        if(AppSetting::whereKey('site_closed')->value('value')==='1'&&!$request->user()?->is_admin){
            return response()->view('pages.closed',['message'=>AppSetting::whereKey('site_closed_message')->value('value')?:'The site is temporarily unavailable.'],503);
        }
        return $next($request);
    }
}
